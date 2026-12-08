import type { AcceptanceRecord, AiCertificateData, CharterData } from '../types/charter';

export async function generateAiCertificate(
  charter: Pick<CharterData, 'title' | 'version'>,
  acceptance: Pick<
    AcceptanceRecord,
    'memberName' | 'memberNote' | 'receiptCode' | 'charterVersion' | 'acceptedAt'
  >,
): Promise<AiCertificateData> {
  const response = await fetch('/api/certificate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      memberName: acceptance.memberName,
      memberNote: acceptance.memberNote,
      charterTitle: charter.title,
      charterVersion: acceptance.charterVersion || charter.version,
      receiptCode: acceptance.receiptCode,
      acceptedAt: acceptance.acceptedAt,
    }),
  });

  const payload = (await response.json().catch(() => ({}))) as Partial<AiCertificateData> & {
    error?: string;
  };

  if (!response.ok) {
    throw new Error(payload.error || 'Unable to generate AI certificate.');
  }

  if (
    typeof payload.certificateTitle !== 'string' ||
    typeof payload.honorificTitle !== 'string' ||
    typeof payload.proclamation !== 'string' ||
    typeof payload.pledgeMotto !== 'string'
  ) {
    throw new Error('AI certificate response was incomplete.');
  }

  return {
    certificateTitle: payload.certificateTitle,
    honorificTitle: payload.honorificTitle,
    proclamation: payload.proclamation,
    pledgeMotto: payload.pledgeMotto,
    generatedAt:
      typeof payload.generatedAt === 'string' ? payload.generatedAt : new Date().toISOString(),
  };
}
