import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADMIN_EMAIL,
  CHARTER_LIMITS,
  DEFAULT_CHARTER,
  ENTRY_SPLASH_DURATION_MS,
  buildAcceptancePayload,
  computeReadingProgress,
  filterRules,
  formatCertificateCopyText,
  formatDisplayDate,
  formatReceiptSummary,
  formatRuleNumber,
  generateReceiptCode,
  validateAcceptanceInput,
  validateCharterInput,
} from './contractLogic';

test('DEFAULT_CHARTER contains 15 parliamentary rules, privacy statement, telegram invite link, and owner Gmail', () => {
  assert.equal(ADMIN_EMAIL, 'abdelrahmansamerabdelhay@gmail.com');
  assert.equal(ENTRY_SPLASH_DURATION_MS, 4000);
  assert.equal(CHARTER_LIMITS.rulesMax, 15);
  assert.equal(DEFAULT_CHARTER.rules.length, 15);
  assert.equal(DEFAULT_CHARTER.inviteUrl, 'https://t.me/+smhhB-YMBcZjNmJk');
  assert.ok(DEFAULT_CHARTER.privacyStatement.length >= 40);
});

test('validateAcceptanceInput rejects unread rules, empty name, short work intro, and unchecked acknowledgment', () => {
  const result = validateAcceptanceInput({
    memberName: ' ',
    memberNote: 'hi',
    acknowledgedAll: false,
    allRulesRead: false,
  });
  assert.equal(result.valid, false);
  assert.ok(result.errors.allRulesRead);
  assert.ok(result.errors.memberName);
  assert.ok(result.errors.memberNote);
  assert.ok(result.errors.acknowledgedAll);
});

test('validateAcceptanceInput rejects overly long memberNote (> 240 chars)', () => {
  const result = validateAcceptanceInput({
    memberName: 'Member One',
    memberNote: 'a'.repeat(241),
    acknowledgedAll: true,
    allRulesRead: true,
  });
  assert.equal(result.valid, false);
  assert.ok(result.errors.memberNote);
});

test('validateAcceptanceInput accepts valid member submission when all rules are read and work intro is provided', () => {
  const result = validateAcceptanceInput({
    memberName: 'Member One',
    memberNote: 'I will draft policy briefs and review committee proposals.',
    acknowledgedAll: true,
    allRulesRead: true,
  });
  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, {});
});

test('validateCharterInput validates DEFAULT_CHARTER and rejects more than 15 rules or invalid inviteUrl', () => {
  assert.equal(validateCharterInput(DEFAULT_CHARTER).valid, true);

  const tooManyRules = validateCharterInput({
    ...DEFAULT_CHARTER,
    rules: [...DEFAULT_CHARTER.rules, { ...DEFAULT_CHARTER.rules[0], id: 'rule-16' }],
  });
  assert.equal(tooManyRules.valid, false);
  assert.ok(tooManyRules.errors.rules);

  const badUrlResult = validateCharterInput({
    ...DEFAULT_CHARTER,
    inviteUrl: 'not-a-valid-url',
  });
  assert.equal(badUrlResult.valid, false);
  assert.ok(badUrlResult.errors.inviteUrl);
});

test('filterRules filters by category and search query', () => {
  const privacyRules = filterRules(DEFAULT_CHARTER.rules, 'Privacy', '');
  assert.equal(privacyRules.length, 3);

  const queryRules = filterRules(DEFAULT_CHARTER.rules, 'All', 'filibustering');
  assert.equal(queryRules.length, 1);
  assert.equal(queryRules[0].id, 'rule-06');
});

test('generateReceiptCode produces schema-compliant uppercase alphanumeric code', () => {
  const code = generateReceiptCode(new Date('2026-12-08T10:00:00Z'));
  assert.match(code, /^ACC-2026-[A-Z0-9]{6}$/);
});

test('buildAcceptancePayload trims whitespace and enforces schema bounds', () => {
  const payload = buildAcceptancePayload(
    {
      memberName: '  Member Two  ',
      memberNote: '  I will coordinate research sessions and maintain documentation.  ',
      acknowledgedAll: true,
      allRulesRead: true,
    },
    '2026.2',
    'visitor',
    'ACC-2026-ABC123',
  );
  assert.equal(payload.memberName, 'Member Two');
  assert.equal(
    payload.memberNote,
    'I will coordinate research sessions and maintain documentation.',
  );
  assert.equal(payload.acknowledgedAll, true);
  assert.equal(payload.signerUid, 'visitor');
});

test('computeReadingProgress and formatRuleNumber compute accurate values', () => {
  assert.equal(computeReadingProgress(['rule-01', 'rule-02', 'rule-01'], 4), 50);
  assert.equal(computeReadingProgress(['a', 'b'], 0), 0);
  assert.equal(formatRuleNumber(0), '01');
  assert.equal(formatRuleNumber(14), '15');
});

test('formatReceiptSummary builds complete printable receipt text', () => {
  const text = formatReceiptSummary(DEFAULT_CHARTER, {
    memberName: 'Member One',
    memberNote: 'Researching energy efficiency systems.',
    receiptCode: 'ACC-2026-XYZ789',
    charterVersion: '2026.2',
    acceptedAt: '2026-12-08T14:00:00Z',
  });
  assert.match(text, /ACC-2026-XYZ789/);
  assert.match(text, /Member One/);
  assert.match(text, /Researching energy efficiency systems\./);
  assert.match(text, /https:\/\/t\.me\/\+smhhB-YMBcZjNmJk/);
});

test('formatCertificateCopyText builds full shareable AI certificate output', () => {
  const certText = formatCertificateCopyText(
    DEFAULT_CHARTER,
    {
      memberName: 'Member One',
      memberNote: 'Building solar efficiency prototypes.',
      receiptCode: 'ACC-2026-CERT01',
      charterVersion: '2026.2',
      acceptedAt: '2026-12-08T14:00:00Z',
    },
    {
      certificateTitle: 'Certificate of Parliamentary Admission',
      honorificTitle: 'Fellow of Applied Solar Engineering',
      proclamation: 'Awarded to Member One in recognition of binding adherence to all standing orders.',
      pledgeMotto: 'Shared inquiry bound by common order.',
      generatedAt: '2026-12-08T14:00:05Z',
    },
  );
  assert.match(certText, /CERTIFICATE OF PARLIAMENTARY ADMISSION/);
  assert.match(certText, /Fellow of Applied Solar Engineering/);
  assert.match(certText, /ACC-2026-CERT01/);
  assert.match(certText, /Shared inquiry bound by common order/);
});


