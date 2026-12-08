import crypto from 'crypto';

export interface StoredPasscodeHash {
  salt: string;
  hash: string;
}

const DEFAULT_TOKEN_TTL_MS = 1000 * 60 * 60 * 4; // 4 hours

export function hashPasscode(passcode: string): StoredPasscodeHash {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return { salt, hash };
}

export function verifyHashedPasscode(passcode: string, stored: StoredPasscodeHash): boolean {
  try {
    const derived = crypto.scryptSync(passcode, stored.salt, 64);
    const expected = Buffer.from(stored.hash, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function verifyPlaintextPasscodeConstantTime(candidate: string, expected: string): boolean {
  const candidateDigest = crypto.createHash('sha256').update(candidate, 'utf8').digest();
  const expectedDigest = crypto.createHash('sha256').update(expected, 'utf8').digest();
  return crypto.timingSafeEqual(candidateDigest, expectedDigest);
}

export function createOwnerToken(secret: Buffer, ttlMs = DEFAULT_TOKEN_TTL_MS, nowMs = Date.now()): string {
  const payload = {
    role: 'owner',
    iat: nowMs,
    exp: nowMs + ttlMs,
    nonce: crypto.randomBytes(12).toString('hex'),
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', secret)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

export function verifyOwnerToken(token: string, secret: Buffer, nowMs = Date.now()): boolean {
  if (typeof token !== 'string' || !token.includes('.')) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;

  const [encodedPayload, signature] = parts;
  if (!encodedPayload || !signature) return false;

  try {
    const expectedSig = crypto
      .createHmac('sha256', secret)
      .update(encodedPayload)
      .digest('base64url');
    const sigBuf = Buffer.from(signature, 'utf8');
    const expectedBuf = Buffer.from(expectedSig, 'utf8');
    if (sigBuf.length !== expectedBuf.length) return false;
    if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return false;

    const parsed = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as {
      role?: unknown;
      exp?: unknown;
    };
    if (parsed.role !== 'owner') return false;
    if (typeof parsed.exp !== 'number' || parsed.exp <= nowMs) return false;
    return true;
  } catch {
    return false;
  }
}

export function extractBearerToken(authHeader: unknown): string | null {
  if (typeof authHeader !== 'string') return null;
  const match = /^Bearer\s+([A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+)$/.exec(authHeader.trim());
  return match ? match[1] : null;
}
