import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import {
  createOwnerToken,
  extractBearerToken,
  hashPasscode,
  verifyHashedPasscode,
  verifyOwnerToken,
  verifyPlaintextPasscodeConstantTime,
  type StoredPasscodeHash,
} from './server/ownerAuth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

const OWNER_SESSION_SECRET: Buffer = process.env.OWNER_SESSION_SECRET?.trim()
  ? Buffer.from(process.env.OWNER_SESSION_SECRET.trim(), 'utf8')
  : crypto.randomBytes(32);

let claimedPasscode: StoredPasscodeHash | null = null;
const failedAttemptTracker = new Map<string, { count: number; resetAt: number }>();

function getConfiguredOwnerPasscode(): string | null {
  const value = process.env.OWNER_CONSOLE_PASSCODE?.trim();
  return value ? value : null;
}

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || 'unknown';
}

function isRateLimited(ip: string, now = Date.now()): boolean {
  const entry = failedAttemptTracker.get(ip);
  if (!entry) return false;
  if (entry.resetAt <= now) {
    failedAttemptTracker.delete(ip);
    return false;
  }
  return entry.count >= 10;
}

function recordFailedAttempt(ip: string, now = Date.now()): void {
  const entry = failedAttemptTracker.get(ip);
  if (!entry || entry.resetAt <= now) {
    failedAttemptTracker.set(ip, { count: 1, resetAt: now + 60_000 });
  } else {
    entry.count += 1;
  }
}

interface CertificateRequestBody {
  memberName?: unknown;
  memberNote?: unknown;
  charterTitle?: unknown;
  charterVersion?: unknown;
  receiptCode?: unknown;
  acceptedAt?: unknown;
}

function cleanString(value: unknown, min: number, max: number): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (trimmed.length < min || trimmed.length > max) return null;
  return trimmed;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/owner/auth-status', (_req: Request, res: Response) => {
    const envConfigured = Boolean(getConfiguredOwnerPasscode());
    const mode = envConfigured || claimedPasscode ? 'locked' : 'setup';
    res.json({ mode, envConfigured });
  });

  app.post('/api/owner/claim-passcode', (req: Request, res: Response) => {
    if (getConfiguredOwnerPasscode() || claimedPasscode) {
      res.status(409).json({
        error: 'An Owner Console password is already configured. Please enter it to unlock.',
      });
      return;
    }

    const passcode = (req.body as { passcode?: unknown } | undefined)?.passcode;
    if (typeof passcode !== 'string' || passcode.length < 8 || passcode.length > 128) {
      res.status(400).json({
        error: 'Password must be between 8 and 128 characters.',
      });
      return;
    }

    claimedPasscode = hashPasscode(passcode);
    failedAttemptTracker.delete(getClientIp(req));
    const token = createOwnerToken(OWNER_SESSION_SECRET);
    res.json({ token });
  });

  app.post('/api/owner/verify-passcode', (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (isRateLimited(ip)) {
      res.status(429).json({
        error: 'Too many incorrect password attempts. Please wait a minute before trying again.',
      });
      return;
    }

    const passcode = (req.body as { passcode?: unknown } | undefined)?.passcode;
    if (typeof passcode !== 'string' || passcode.length < 1 || passcode.length > 128) {
      res.status(400).json({ error: 'Please enter the Owner Console password.' });
      return;
    }

    const configured = getConfiguredOwnerPasscode();
    let valid = false;
    if (configured) {
      valid = verifyPlaintextPasscodeConstantTime(passcode, configured);
    } else if (claimedPasscode) {
      valid = verifyHashedPasscode(passcode, claimedPasscode);
    } else {
      res.status(409).json({
        error: 'Owner Console password has not been claimed yet.',
      });
      return;
    }

    if (!valid) {
      recordFailedAttempt(ip);
      res.status(401).json({ error: 'Incorrect Owner Console password.' });
      return;
    }

    failedAttemptTracker.delete(ip);
    const token = createOwnerToken(OWNER_SESSION_SECRET);
    res.json({ token });
  });

  app.get('/api/owner/session', (req: Request, res: Response) => {
    const token = extractBearerToken(req.headers.authorization);
    if (!token || !verifyOwnerToken(token, OWNER_SESSION_SECRET)) {
      res.status(401).json({ unlocked: false });
      return;
    }
    res.json({ unlocked: true });
  });

  app.post('/api/certificate', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as CertificateRequestBody;

    const memberName = cleanString(body.memberName, 2, 80);
    const memberNote = cleanString(body.memberNote, 10, 240);
    const charterTitle = cleanString(body.charterTitle, 3, 100);
    const charterVersion = cleanString(body.charterVersion, 1, 24);
    const receiptCode = cleanString(body.receiptCode, 6, 32);
    const acceptedAt = cleanString(body.acceptedAt, 4, 64) ?? new Date().toISOString();

    if (
      !memberName ||
      !memberNote ||
      !charterTitle ||
      !charterVersion ||
      !/^[a-zA-Z0-9._-]+$/.test(charterVersion) ||
      !receiptCode ||
      !/^[A-Z0-9-]+$/.test(receiptCode)
    ) {
      res.status(400).json({
        error: 'Valid member name, work introduction, charter details, and receipt code are required.',
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'AI certificate service is unavailable because GEMINI_API_KEY is not configured on the server.',
      });
      return;
    }

    const prompt = [
      `Draft an official parliamentary certificate of admission for a member who completed and irrevocably accepted the group charter.`,
      `Charter Title: ${charterTitle}`,
      `Charter Version: ${charterVersion}`,
      `Member Name: ${memberName}`,
      `Member Work Introduction: ${memberNote}`,
      `Receipt Code: ${receiptCode}`,
      `Accepted Timestamp: ${acceptedAt}`,
      `Keep every field dignified, formal, concise, and tailored specifically to the member's stated work introduction.`,
    ].join('\n');

    async function requestModel(model: string) {
      return ai!.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction:
            'You are the Clerk of the Assembly drafting official parliamentary admission certificates. Write dignified, concise, ceremonial prose. Never invent personal facts beyond the provided name and work introduction.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              certificateTitle: {
                type: Type.STRING,
                description:
                  'Formal certificate heading, e.g., Certificate of Parliamentary Admission (3 to 7 words).',
              },
              honorificTitle: {
                type: Type.STRING,
                description:
                  'Short parliamentary role designation tailored to the member work introduction (3 to 8 words).',
              },
              proclamation: {
                type: Type.STRING,
                description:
                  'A dignified 2-sentence official citation confirming the member read all standing orders, accepted the privacy covenant, and is admitted for their stated work (35 to 70 words).',
              },
              pledgeMotto: {
                type: Type.STRING,
                description:
                  'A concise 5 to 12 word ceremonial assembly motto suited to the member work.',
              },
            },
            required: ['certificateTitle', 'honorificTitle', 'proclamation', 'pledgeMotto'],
          },
        },
      });
    }

    async function callWithRetry() {
      const candidates: Array<{ model: string; delayMs: number }> = [
        { model: 'gemini-4-hydrogen', delayMs: 500 },
        { model: 'gemini-4-hydrogen', delayMs: 800 },
        { model: 'gemini-3.1-flash-lite', delayMs: 0 },
      ];
      let lastErr: unknown;
      for (const candidate of candidates) {
        try {
          return await requestModel(candidate.model);
        } catch (err) {
          lastErr = err;
          const status =
            typeof (err as { status?: unknown })?.status === 'number'
              ? (err as { status: number }).status
              : 0;
          const msg = err instanceof Error ? err.message.toUpperCase() : '';
          const isTransient =
            status === 0 ||
            status >= 500 ||
            status === 429 ||
            msg.includes('UNAVAILABLE') ||
            msg.includes('HIGH DEMAND');
          if (!isTransient) {
            throw err;
          }
          if (candidate.delayMs > 0) {
            await new Promise((resolve) => setTimeout(resolve, candidate.delayMs));
          }
        }
      }
      throw lastErr;
    }

    try {
      const response = await callWithRetry();

      const rawText = (response.text ?? '')
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();
      if (!rawText) {
        res.status(502).json({ error: 'The AI model returned an empty certificate response.' });
        return;
      }

      const parsed = JSON.parse(rawText) as Record<string, unknown>;
      const certificateTitle = cleanString(parsed.certificateTitle, 3, 120);
      const honorificTitle = cleanString(parsed.honorificTitle, 3, 120);
      const proclamation = cleanString(parsed.proclamation, 20, 800);
      const pledgeMotto = cleanString(parsed.pledgeMotto, 4, 180);

      if (!certificateTitle || !honorificTitle || !proclamation || !pledgeMotto) {
        res.status(502).json({ error: 'Received an incomplete certificate structure from AI.' });
        return;
      }

      res.json({
        certificateTitle,
        honorificTitle,
        proclamation,
        pledgeMotto,
        generatedAt: new Date().toISOString(),
      });
    } catch (error) {
      const errObj = error as { status?: unknown; message?: unknown };
      const status = typeof errObj?.status === 'number' ? errObj.status : 502;
      const rawMessage = typeof errObj?.message === 'string' ? errObj.message : '';
      console.error('Gemini certificate generation error:', status, rawMessage);

      let readableMessage = rawMessage;
      if (rawMessage.startsWith('{')) {
        try {
          const parsedErr = JSON.parse(rawMessage) as { error?: { message?: unknown } };
          if (typeof parsedErr?.error?.message === 'string') {
            readableMessage = parsedErr.error.message;
          }
        } catch {
          // Keep original rawMessage if not valid JSON
        }
      }

      const upper = readableMessage.toUpperCase();
      if (
        status === 403 ||
        upper.includes('PERMISSION_DENIED') ||
        upper.includes('API_KEY_INVALID') ||
        upper.includes('API KEY NOT VALID')
      ) {
        res.status(status === 403 ? 403 : 400).json({
          error:
            'Gemini API key permission error. Please check or select a valid API key in Settings > Secrets.',
        });
        return;
      }

      if (status === 429 || upper.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error: 'AI certificate quota was temporarily reached. Please try again in a moment.',
        });
        return;
      }

      if (status === 404 || upper.includes('NOT_FOUND')) {
        res.status(502).json({
          error: `Configured Gemini model is unavailable: ${readableMessage.slice(0, 140)}`,
        });
        return;
      }

      res.status(status === 503 ? 503 : 502).json({
        error: readableMessage
          ? readableMessage.slice(0, 180)
          : 'Unable to reach the AI certificate generator right now. Please try again.',
      });
    }
  });

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Application build not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
