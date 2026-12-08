export type RuleCategory = 'Conduct' | 'Privacy' | 'Participation' | 'Enforcement';

export interface CharterRule {
  id: string;
  title: string;
  category: RuleCategory;
  summary: string;
}

export interface CharterData {
  title: string;
  subtitle: string;
  preamble: string;
  privacyStatement: string;
  version: string;
  welcomeMessage: string;
  inviteUrl: string;
  rules: CharterRule[];
  updatedAt?: string;
  updatedBy?: string;
}

export interface AiCertificateData {
  certificateTitle: string;
  honorificTitle: string;
  proclamation: string;
  pledgeMotto: string;
  generatedAt: string;
}

export interface AcceptanceRecord {
  id: string;
  memberName: string;
  memberNote: string;
  charterVersion: string;
  acknowledgedAll: boolean;
  receiptCode: string;
  signerUid: string;
  acceptedAt: string;
  aiCertificate?: AiCertificateData;
}

export interface AcceptanceFormInput {
  memberName: string;
  memberNote: string;
  acknowledgedAll: boolean;
  allRulesRead: boolean;
}

export interface AcceptanceValidationErrors {
  memberName?: string;
  memberNote?: string;
  acknowledgedAll?: string;
  allRulesRead?: string;
}

export interface CharterValidationErrors {
  title?: string;
  subtitle?: string;
  preamble?: string;
  privacyStatement?: string;
  version?: string;
  welcomeMessage?: string;
  inviteUrl?: string;
  rules?: string;
}
