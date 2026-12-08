import type {
  AcceptanceFormInput,
  AcceptanceRecord,
  AcceptanceValidationErrors,
  AiCertificateData,
  CharterData,
  CharterRule,
  CharterValidationErrors,
  RuleCategory,
} from '../types/charter';

export const CHARTER_LIMITS = {
  titleMin: 3,
  titleMax: 100,
  subtitleMin: 3,
  subtitleMax: 180,
  preambleMin: 10,
  preambleMax: 1500,
  privacyMin: 10,
  privacyMax: 1500,
  versionMin: 1,
  versionMax: 24,
  versionPattern: /^[a-zA-Z0-9._-]+$/,
  welcomeMin: 5,
  welcomeMax: 600,
  inviteUrlMax: 300,
  rulesMin: 1,
  rulesMax: 15,
  memberNameMin: 2,
  memberNameMax: 80,
  memberNoteMin: 10,
  memberNoteMax: 240,
  receiptCodePattern: /^[A-Z0-9-]+$/,
} as const;

export const ADMIN_EMAIL = 'abdelrahmansamerabdelhay@gmail.com';
export const ENTRY_SPLASH_DURATION_MS = 4000;

export const RULE_CATEGORIES: readonly RuleCategory[] = [
  'Conduct',
  'Privacy',
  'Participation',
  'Enforcement',
];

export const DEFAULT_CHARTER: CharterData = {
  title: 'The Commons Parliamentary Charter',
  subtitle: 'Standing orders, chamber decorum, privacy protections, and binding membership rules',
  preamble:
    'Every member enters this assembly on equal standing under shared parliamentary procedure. Before taking the floor, proposing motions, or participating in working sessions, you must read all 15 standing articles and mark each one as read. Once every article is marked, enter your name, provide a short introduction describing what you will do in your work, and click "I Accepted" to bind your membership.',
  privacyStatement:
    'Privacy & Confidentiality Notice: Your membership record stores only your chosen name or handle, your short work introduction, the charter version, and the exact timestamp of your acceptance. All chamber deliberations, working drafts, member introductions, and internal votes are treated as confidential assembly records and are never sold, published publicly, or shared with outside parties without explicit consent.',
  version: '2026.2',
  welcomeMessage:
    'Your irrevocable acceptance has been entered into the assembly ledger. Use the group link below to enter the Telegram chamber.',
  inviteUrl: 'https://t.me/+smhhB-YMBcZjNmJk',
  rules: [
    {
      id: 'rule-01',
      title: 'Address Debate Through the Chair',
      category: 'Conduct',
      summary:
        'All formal remarks and counterarguments must be directed to the assembly through the presiding chair rather than as personal confrontations between members.',
    },
    {
      id: 'rule-02',
      title: 'Maintain Parliamentary Decorum and Civility',
      category: 'Conduct',
      summary:
        'Members shall use measured, respectful language at all times. Personal insults, heckling, defamation, or questioning another member’s motives are strictly out of order.',
    },
    {
      id: 'rule-03',
      title: 'Seek Recognition Before Taking the Floor',
      category: 'Participation',
      summary:
        'Speak only after being recognized in turn, yield the floor promptly when your allotted time concludes, and never interrupt another speaker except on a valid point of order.',
    },
    {
      id: 'rule-04',
      title: 'Submit Clear Motions With a Second',
      category: 'Participation',
      summary:
        'Any substantive proposal placed before the group must be framed as a clear, actionable motion and seconded by another member before formal debate or voting opens.',
    },
    {
      id: 'rule-05',
      title: 'Keep Remarks Germane to the Order of the Day',
      category: 'Participation',
      summary:
        'Contributions must stay focused on the active agenda item or pending motion. Off-topic promotions, spam, or unscheduled solicitations will be ruled out of order.',
    },
    {
      id: 'rule-06',
      title: 'No Procedural Obstruction or Filibustering',
      category: 'Enforcement',
      summary:
        'Members may not abuse points of order, repetitive motions, or dilatory tactics to stall assembly business or prevent a fair vote from reaching conclusion.',
    },
    {
      id: 'rule-07',
      title: 'Respect Quorum and Voting Integrity',
      category: 'Enforcement',
      summary:
        'Binding decisions require a verified quorum. Each member casts one honest vote on the merits, and proxy manipulation or duplicate voting is grounds for expulsion.',
    },
    {
      id: 'rule-08',
      title: 'Honor Majority Resolutions While Recording Dissent',
      category: 'Conduct',
      summary:
        'Once a motion passes by valid majority, members shall respect the collective decision in execution while retaining the right to have formal dissent entered into the minutes.',
    },
    {
      id: 'rule-09',
      title: 'Declare Conflicts of Interest Prior to Deliberation',
      category: 'Conduct',
      summary:
        'Any member with a personal, financial, or external obligation connected to a pending proposal must disclose it on the record before speaking or voting on the matter.',
    },
    {
      id: 'rule-10',
      title: 'Uphold Confidentiality of Executive Sessions',
      category: 'Privacy',
      summary:
        'Discussions designated as closed or executive session, including sensitive personnel or strategic matters, shall remain strictly confidential within the chamber.',
    },
    {
      id: 'rule-11',
      title: 'Protect Member Identities and Private Records',
      category: 'Privacy',
      summary:
        'Never disclose another member’s real-world identity, contact information, or private work introductions outside the group without their explicit written consent.',
    },
    {
      id: 'rule-12',
      title: 'Prohibit Unauthorized Recording or External Leaks',
      category: 'Privacy',
      summary:
        'Recording audio, capturing transcripts, or circulating unpublished committee drafts externally without assembly authorization violates chamber privilege.',
    },
    {
      id: 'rule-13',
      title: 'Credit Original Authors of Motions and Drafts',
      category: 'Participation',
      summary:
        'Every committee report, research brief, or amendment must accurately attribute its original authors and contributors rather than presenting shared work as one’s own.',
    },
    {
      id: 'rule-14',
      title: 'Equal Standing and Non-Discrimination',
      category: 'Conduct',
      summary:
        'Every admitted member holds equal voice and dignity regardless of background or seniority. Discriminatory conduct of any kind results in immediate removal.',
    },
    {
      id: 'rule-15',
      title: 'Irrevocable Commitment and Disciplinary Authority',
      category: 'Enforcement',
      summary:
        'By clicking "I Accepted", your pledge to abide by these 15 standing orders is final and binding. Violations are subject to censure, suspension, or permanent revocation of membership.',
    },
  ],
};

export function filterRules(
  rules: CharterRule[],
  category: 'All' | RuleCategory,
  searchQuery: string,
): CharterRule[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();
  return rules.filter((rule) => {
    const matchesCategory = category === 'All' || rule.category === category;
    if (!matchesCategory) return false;
    if (!normalizedQuery) return true;
    return (
      rule.title.toLowerCase().includes(normalizedQuery) ||
      rule.summary.toLowerCase().includes(normalizedQuery) ||
      rule.category.toLowerCase().includes(normalizedQuery)
    );
  });
}

export function validateAcceptanceInput(input: AcceptanceFormInput): {
  valid: boolean;
  errors: AcceptanceValidationErrors;
} {
  const errors: AcceptanceValidationErrors = {};
  const trimmedName = input.memberName.trim();
  const trimmedNote = input.memberNote.trim();

  if (!input.allRulesRead) {
    errors.allRulesRead = 'You must read and mark every rule as read before signing this contract.';
  }

  if (trimmedName.length < CHARTER_LIMITS.memberNameMin) {
    errors.memberName = `Please enter your name or handle (at least ${CHARTER_LIMITS.memberNameMin} characters).`;
  } else if (trimmedName.length > CHARTER_LIMITS.memberNameMax) {
    errors.memberName = `Name must be ${CHARTER_LIMITS.memberNameMax} characters or fewer.`;
  }

  if (trimmedNote.length < CHARTER_LIMITS.memberNoteMin) {
    errors.memberNote = `Please write a short introduction about what you will do in your work (at least ${CHARTER_LIMITS.memberNoteMin} characters).`;
  } else if (trimmedNote.length > CHARTER_LIMITS.memberNoteMax) {
    errors.memberNote = `Work introduction must be ${CHARTER_LIMITS.memberNoteMax} characters or fewer.`;
  }

  if (!input.acknowledgedAll) {
    errors.acknowledgedAll = 'Please confirm that you have read and agree to abide by all group rules.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateCharterInput(data: CharterData): {
  valid: boolean;
  errors: CharterValidationErrors;
} {
  const errors: CharterValidationErrors = {};
  const title = data.title.trim();
  const subtitle = data.subtitle.trim();
  const preamble = data.preamble.trim();
  const privacyStatement = data.privacyStatement.trim();
  const version = data.version.trim();
  const welcomeMessage = data.welcomeMessage.trim();
  const inviteUrl = data.inviteUrl.trim();

  if (title.length < CHARTER_LIMITS.titleMin || title.length > CHARTER_LIMITS.titleMax) {
    errors.title = `Title must be between ${CHARTER_LIMITS.titleMin} and ${CHARTER_LIMITS.titleMax} characters.`;
  }
  if (subtitle.length < CHARTER_LIMITS.subtitleMin || subtitle.length > CHARTER_LIMITS.subtitleMax) {
    errors.subtitle = `Subtitle must be between ${CHARTER_LIMITS.subtitleMin} and ${CHARTER_LIMITS.subtitleMax} characters.`;
  }
  if (preamble.length < CHARTER_LIMITS.preambleMin || preamble.length > CHARTER_LIMITS.preambleMax) {
    errors.preamble = `Preamble must be between ${CHARTER_LIMITS.preambleMin} and ${CHARTER_LIMITS.preambleMax} characters.`;
  }
  if (
    privacyStatement.length < CHARTER_LIMITS.privacyMin ||
    privacyStatement.length > CHARTER_LIMITS.privacyMax
  ) {
    errors.privacyStatement = `Privacy notice must be between ${CHARTER_LIMITS.privacyMin} and ${CHARTER_LIMITS.privacyMax} characters.`;
  }
  if (
    version.length < CHARTER_LIMITS.versionMin ||
    version.length > CHARTER_LIMITS.versionMax ||
    !CHARTER_LIMITS.versionPattern.test(version)
  ) {
    errors.version = 'Version must be 1–24 characters using letters, numbers, dots, underscores, or hyphens.';
  }
  if (
    welcomeMessage.length < CHARTER_LIMITS.welcomeMin ||
    welcomeMessage.length > CHARTER_LIMITS.welcomeMax
  ) {
    errors.welcomeMessage = `Welcome message must be between ${CHARTER_LIMITS.welcomeMin} and ${CHARTER_LIMITS.welcomeMax} characters.`;
  }
  if (inviteUrl.length > CHARTER_LIMITS.inviteUrlMax) {
    errors.inviteUrl = `Invite URL must be ${CHARTER_LIMITS.inviteUrlMax} characters or fewer.`;
  } else if (inviteUrl.length > 0 && !/^https?:\/\/\S+$/i.test(inviteUrl)) {
    errors.inviteUrl = 'Invite URL must start with http:// or https:// (or leave blank).';
  }

  if (data.rules.length < CHARTER_LIMITS.rulesMin || data.rules.length > CHARTER_LIMITS.rulesMax) {
    errors.rules = `Charter must include between ${CHARTER_LIMITS.rulesMin} and ${CHARTER_LIMITS.rulesMax} rules.`;
  } else {
    const hasInvalidRule = data.rules.some(
      (rule) => rule.title.trim().length < 2 || rule.summary.trim().length < 5,
    );
    if (hasInvalidRule) {
      errors.rules = 'Each rule must have a title (2+ chars) and description (5+ chars).';
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function generateReceiptCode(now = new Date()): string {
  const year = now.getFullYear();
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `ACC-${year}-${suffix}`;
}

export function buildAcceptancePayload(
  input: AcceptanceFormInput,
  charterVersion: string,
  signerUid: string,
  receiptCode: string,
) {
  const safeVersion = CHARTER_LIMITS.versionPattern.test(charterVersion.trim())
    ? charterVersion.trim().slice(0, CHARTER_LIMITS.versionMax)
    : '2026.2';
  const safeCode = CHARTER_LIMITS.receiptCodePattern.test(receiptCode)
    ? receiptCode.slice(0, 32)
    : 'ACC-2026-MEMBER';

  return {
    memberName: input.memberName.trim().slice(0, CHARTER_LIMITS.memberNameMax),
    memberNote: input.memberNote.trim().slice(0, CHARTER_LIMITS.memberNoteMax),
    charterVersion: safeVersion,
    acknowledgedAll: true as const,
    receiptCode: safeCode,
    signerUid: signerUid.trim().slice(0, 128) || 'visitor',
  };
}

export function sanitizeCharterForSave(data: CharterData, adminUid: string) {
  return {
    title: data.title.trim().slice(0, CHARTER_LIMITS.titleMax),
    subtitle: data.subtitle.trim().slice(0, CHARTER_LIMITS.subtitleMax),
    preamble: data.preamble.trim().slice(0, CHARTER_LIMITS.preambleMax),
    privacyStatement: data.privacyStatement.trim().slice(0, CHARTER_LIMITS.privacyMax),
    version: data.version.trim().slice(0, CHARTER_LIMITS.versionMax),
    welcomeMessage: data.welcomeMessage.trim().slice(0, CHARTER_LIMITS.welcomeMax),
    inviteUrl: data.inviteUrl.trim().slice(0, CHARTER_LIMITS.inviteUrlMax),
    rules: data.rules.slice(0, CHARTER_LIMITS.rulesMax).map((rule, index) => ({
      id: rule.id.trim() || `rule-${String(index + 1).padStart(2, '0')}`,
      title: rule.title.trim().slice(0, 120),
      category: RULE_CATEGORIES.includes(rule.category) ? rule.category : 'Conduct',
      summary: rule.summary.trim().slice(0, 500),
    })),
    updatedBy: adminUid.trim().slice(0, 128),
  };
}

export function computeReadingProgress(checkedRuleIds: string[], totalRules: number): number {
  if (totalRules <= 0) return 0;
  const uniqueChecked = new Set(checkedRuleIds);
  const clamped = Math.min(uniqueChecked.size, totalRules);
  return Math.round((clamped / totalRules) * 100);
}

export function formatRuleNumber(index: number): string {
  return String(index + 1).padStart(2, '0');
}

export function formatDisplayDate(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(date.getTime())) return 'Pending timestamp';
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatReceiptSummary(
  charter: Pick<CharterData, 'title' | 'inviteUrl'>,
  acceptance: Pick<
    AcceptanceRecord,
    'memberName' | 'memberNote' | 'receiptCode' | 'charterVersion' | 'acceptedAt'
  >,
): string {
  const lines = [
    `${charter.title} — Official Acceptance Receipt`,
    `Receipt Code: ${acceptance.receiptCode}`,
    `Signed Member: ${acceptance.memberName}`,
    `Work Introduction: ${acceptance.memberNote}`,
    `Charter Version: ${acceptance.charterVersion}`,
    `Accepted At: ${formatDisplayDate(acceptance.acceptedAt)}`,
    'Status: Accepted & Permanently Bound',
  ];
  if (charter.inviteUrl) {
    lines.push(`Group Link: ${charter.inviteUrl}`);
  }
  return lines.join('\n');
}

export function formatCertificateCopyText(
  charter: Pick<CharterData, 'title'>,
  acceptance: Pick<
    AcceptanceRecord,
    'memberName' | 'memberNote' | 'receiptCode' | 'charterVersion' | 'acceptedAt'
  >,
  aiCertificate?: AiCertificateData | null,
): string {
  const title = aiCertificate?.certificateTitle || 'Certificate of Charter Acceptance';
  const lines = [
    `=== ${title.toUpperCase()} ===`,
    `Assembly: ${charter.title}`,
    `Awarded To: ${acceptance.memberName}`,
  ];
  if (aiCertificate?.honorificTitle) {
    lines.push(`Designation: ${aiCertificate.honorificTitle}`);
  }
  if (aiCertificate?.proclamation) {
    lines.push('', aiCertificate.proclamation);
  }
  lines.push(
    '',
    `Committed Work Focus: ${acceptance.memberNote}`,
    `Charter Version: ${acceptance.charterVersion}`,
    `Receipt Code: ${acceptance.receiptCode}`,
    `Accepted At: ${formatDisplayDate(acceptance.acceptedAt)}`,
    'Status: Accepted & Permanently Bound',
  );
  if (aiCertificate?.pledgeMotto) {
    lines.push(`Motto: "${aiCertificate.pledgeMotto}"`);
  }
  return lines.join('\n');
}


