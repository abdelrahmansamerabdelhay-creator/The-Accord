import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  deleteAcceptance,
  fetchAcceptances,
  saveCharter,
} from '../services/charterService';
import {
  checkOwnerSession,
  claimOwnerPasscode,
  fetchOwnerAuthStatus,
  verifyOwnerPasscode,
} from '../services/ownerAuthService';
import type {
  AcceptanceRecord,
  CharterData,
  CharterRule,
  CharterValidationErrors,
  RuleCategory,
} from '../types/charter';
import {
  ADMIN_EMAIL,
  CHARTER_LIMITS,
  RULE_CATEGORIES,
  formatDisplayDate,
  formatRuleNumber,
  validateCharterInput,
} from '../utils/contractLogic';

interface OwnerConsoleProps {
  charter: CharterData;
  user: User | null;
  authReady: boolean;
  ownerToken: string | null;
  onOwnerUnlocked: (token: string) => void;
  onOwnerLocked: () => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onCharterSaved: (updated: CharterData) => void;
}

export function OwnerConsole({
  charter,
  user,
  authReady,
  ownerToken,
  onOwnerUnlocked,
  onOwnerLocked,
  onSignIn,
  onSignOut,
  onCharterSaved,
}: OwnerConsoleProps) {
  const [authStatusMode, setAuthStatusMode] = useState<'loading' | 'setup' | 'locked'>('loading');
  const [passcodeInput, setPasscodeInput] = useState('');
  const [confirmPasscodeInput, setConfirmPasscodeInput] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [passcodeSubmitting, setPasscodeSubmitting] = useState(false);
  const [passcodeError, setPasscodeError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'ledger' | 'editor'>('ledger');
  const [draft, setDraft] = useState<CharterData>(charter);
  const [validationErrors, setValidationErrors] = useState<CharterValidationErrors>({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [acceptances, setAcceptances] = useState<AcceptanceRecord[]>([]);
  const [ledgerLoading, setLedgerLoading] = useState(false);
  const [ledgerError, setLedgerError] = useState<string | null>(null);
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [ledgerRefreshKey, setLedgerRefreshKey] = useState(0);
  const [confirmingClearAll, setConfirmingClearAll] = useState(false);
  const [isClearingAll, setIsClearingAll] = useState(false);

  const isVerifiedAdmin = Boolean(
    user && user.emailVerified && user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase(),
  );

  useEffect(() => {
    let active = true;
    async function syncLockState() {
      if (ownerToken) {
        const valid = await checkOwnerSession(ownerToken);
        if (!active) return;
        if (valid) {
          setAuthStatusMode('locked');
          return;
        }
        onOwnerLocked();
      }
      try {
        const status = await fetchOwnerAuthStatus();
        if (active) {
          setAuthStatusMode(status.mode);
        }
      } catch {
        if (active) {
          setAuthStatusMode('locked');
        }
      }
    }
    void syncLockState();
    return () => {
      active = false;
    };
  }, [ownerToken, onOwnerLocked]);

  useEffect(() => {
    setDraft(charter);
  }, [charter]);

  useEffect(() => {
    if (!ownerToken || !authReady || !isVerifiedAdmin || activeTab !== 'ledger') return;
    let active = true;
    setLedgerLoading(true);
    setLedgerError(null);

    fetchAcceptances(50)
      .then((records) => {
        if (active) {
          setAcceptances(records);
          setLedgerLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setLedgerError(err instanceof Error ? err.message : 'Unable to load acceptances.');
          setLedgerLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [ownerToken, authReady, isVerifiedAdmin, activeTab, ledgerRefreshKey]);

  async function handlePasscodeSubmit(event: FormEvent) {
    event.preventDefault();
    setPasscodeError(null);

    if (authStatusMode === 'setup') {
      if (passcodeInput.length < 8) {
        setPasscodeError('Password must be at least 8 characters long.');
        return;
      }
      if (passcodeInput !== confirmPasscodeInput) {
        setPasscodeError('Passwords do not match.');
        return;
      }
      setPasscodeSubmitting(true);
      try {
        const token = await claimOwnerPasscode(passcodeInput);
        setPasscodeInput('');
        setConfirmPasscodeInput('');
        setAuthStatusMode('locked');
        onOwnerUnlocked(token);
      } catch (err) {
        setPasscodeError(err instanceof Error ? err.message : 'Unable to set password.');
      } finally {
        setPasscodeSubmitting(false);
      }
      return;
    }

    if (!passcodeInput) {
      setPasscodeError('Please enter the Owner Console password.');
      return;
    }

    setPasscodeSubmitting(true);
    try {
      const token = await verifyOwnerPasscode(passcodeInput);
      setPasscodeInput('');
      onOwnerUnlocked(token);
    } catch (err) {
      setPasscodeError(err instanceof Error ? err.message : 'Incorrect Owner Console password.');
    } finally {
      setPasscodeSubmitting(false);
    }
  }

  function handleRuleChange(index: number, patch: Partial<CharterRule>) {
    setDraft((prev) => ({
      ...prev,
      rules: prev.rules.map((rule, idx) => (idx === index ? { ...rule, ...patch } : rule)),
    }));
  }

  function handleAddRule() {
    if (draft.rules.length >= CHARTER_LIMITS.rulesMax) return;
    const nextNum = formatRuleNumber(draft.rules.length);
    setDraft((prev) => ({
      ...prev,
      rules: [
        ...prev.rules,
        {
          id: `rule-${Date.now().toString(36)}`,
          title: `New Rule ${nextNum}`,
          category: 'Conduct' as RuleCategory,
          summary: 'Describe the expectation clearly for incoming members.',
        },
      ],
    }));
  }

  function handleRemoveRule(index: number) {
    if (draft.rules.length <= CHARTER_LIMITS.rulesMin) return;
    setDraft((prev) => ({
      ...prev,
      rules: prev.rules.filter((_, idx) => idx !== index),
    }));
  }

  function handleMoveRule(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= draft.rules.length) return;
    setDraft((prev) => {
      const next = [...prev.rules];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return { ...prev, rules: next };
    });
  }

  async function handlePublish(event: FormEvent) {
    event.preventDefault();
    if (!user) return;
    setSaveSuccess(false);
    setSaveError(null);

    const validation = validateCharterInput(draft);
    if (!validation.valid) {
      setValidationErrors(validation.errors);
      return;
    }

    setValidationErrors({});
    setIsSaving(true);
    try {
      const updated = await saveCharter(draft, user.uid);
      onCharterSaved(updated);
      setSaveSuccess(true);
      window.setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Unable to save charter changes.');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDeleteAcceptance(recordId: string) {
    try {
      await deleteAcceptance(recordId);
      setAcceptances((prev) => prev.filter((item) => item.id !== recordId));
    } catch (err) {
      setLedgerError(err instanceof Error ? err.message : 'Unable to remove acceptance record.');
    }
  }

  async function handleClearAllAcceptances() {
    if (acceptances.length === 0) return;
    setIsClearingAll(true);
    setLedgerError(null);
    try {
      await Promise.all(acceptances.map((record) => deleteAcceptance(record.id)));
      setAcceptances([]);
      setConfirmingClearAll(false);
    } catch (err) {
      setLedgerError(err instanceof Error ? err.message : 'Unable to clear acceptance records.');
    } finally {
      setIsClearingAll(false);
    }
  }

  function handleDownloadCsv() {
    const header = ['Member Name', 'Receipt Code', 'Version', 'Accepted At', 'Note'];
    const rows = acceptances.map((item) => [
      `"${item.memberName.replace(/"/g, '""')}"`,
      item.receiptCode,
      item.charterVersion,
      item.acceptedAt,
      `"${item.memberNote.replace(/"/g, '""')}"`,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `charter-acceptances-${charter.version}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  if (!ownerToken) {
    return (
      <section className="max-w-xl mx-auto px-6 py-16">
        <div className="bg-white/95 backdrop-blur-md border border-[#E2DBD0] rounded-2xl shadow-[0_14px_40px_-16px_rgba(28,25,23,0.18)] p-8 sm:p-10">
          <div className="w-10 h-10 rounded-full bg-[#EBE6DF] text-[#1C1917] flex items-center justify-center mb-5">
            <KeyRound className="w-5 h-5" aria-hidden="true" />
          </div>
          <p className="text-xs font-mono uppercase tracking-widest text-[#57534E] mb-2">
            Owner Access Gate
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1C1917] tracking-tight mb-3">
            {authStatusMode === 'setup' ? 'Set Owner Console Password' : 'Enter Owner Console Password'}
          </h1>

          {authStatusMode === 'loading' ? (
            <p className="text-sm text-[#57534E]">Checking Owner Console security...</p>
          ) : (
            <>
              <p className="text-[15px] text-[#44403C] leading-[1.7] mb-6">
                {authStatusMode === 'setup'
                  ? 'Set the Owner Console password on first visit to lock access. You can also configure OWNER_CONSOLE_PASSCODE in Settings > Secrets so it stays active permanently.'
                  : 'Enter the Owner Console password to proceed to Google owner verification.'}
              </p>

              <form onSubmit={(e) => void handlePasscodeSubmit(e)} className="space-y-4">
                <div>
                  <label
                    htmlFor="owner-passcode-input"
                    className="block text-sm font-medium text-[#1C1917] mb-1.5"
                  >
                    {authStatusMode === 'setup' ? 'New Owner Console Password' : 'Owner Console Password'}
                  </label>
                  <div className="relative">
                    <input
                      id="owner-passcode-input"
                      type={showPasscode ? 'text' : 'password'}
                      autoComplete={authStatusMode === 'setup' ? 'new-password' : 'current-password'}
                      value={passcodeInput}
                      onChange={(e) => setPasscodeInput(e.target.value)}
                      placeholder="Enter Owner Console password"
                      className="w-full pl-3.5 pr-11 py-2.5 text-sm bg-[#FBF9F5] border border-[#E2DBD0] rounded-lg focus:outline-none focus:border-[#14532D]"
                    />
                    <button
                      type="button"
                      aria-label={showPasscode ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPasscode((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#57534E] hover:text-[#1C1917] rounded cursor-pointer"
                    >
                      {showPasscode ? (
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {authStatusMode === 'setup' && (
                  <div>
                    <label
                      htmlFor="owner-passcode-confirm"
                      className="block text-sm font-medium text-[#1C1917] mb-1.5"
                    >
                      Confirm Password
                    </label>
                    <input
                      id="owner-passcode-confirm"
                      type={showPasscode ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPasscodeInput}
                      onChange={(e) => setConfirmPasscodeInput(e.target.value)}
                      placeholder="Re-enter Owner Console password"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#E2DBD0] rounded-lg focus:outline-none focus:border-[#14532D]"
                    />
                  </div>
                )}

                {passcodeError && (
                  <div
                    role="alert"
                    className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-xs text-[#991B1B] flex items-center gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{passcodeError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={passcodeSubmitting}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#14532D] hover:bg-[#0F3F22] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Lock className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {passcodeSubmitting
                      ? 'Verifying...'
                      : authStatusMode === 'setup'
                        ? 'Save Password & Continue'
                        : 'Unlock Owner Console'}
                  </span>
                </button>
              </form>
            </>
          )}
        </div>
      </section>
    );
  }

  if (!authReady) {
    return (
      <section className="max-w-4xl mx-auto px-6 py-16">
        <div className="bg-white/95 backdrop-blur-md border border-[#E2DBD0] rounded-2xl shadow-[0_14px_40px_-16px_rgba(28,25,23,0.18)] p-8 text-center text-sm text-[#57534E]">
          Verifying administrator session...
        </div>
      </section>
    );
  }

  if (!user) {
    return (
      <section className="max-w-3xl mx-auto px-6 py-16">
        <div className="bg-white/95 backdrop-blur-md border border-[#E2DBD0] rounded-2xl shadow-[0_14px_40px_-16px_rgba(28,25,23,0.18)] p-8 sm:p-10">
          <div className="w-10 h-10 rounded-full bg-[#EBE6DF] text-[#1C1917] flex items-center justify-center mb-5">
            <Lock className="w-5 h-5" aria-hidden="true" />
          </div>
          <p className="text-xs font-mono uppercase tracking-widest text-[#57534E] mb-2">
            Group Administration
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1C1917] tracking-tight mb-3">
            Owner Console
          </h1>
          <p className="text-[15px] text-[#44403C] leading-[1.7] max-w-xl mb-6">
            Sign in with the verified group owner Google account ({ADMIN_EMAIL}) to customize the group rules, update the welcome message, and review the ledger of members who accepted.
          </p>
          <button
            type="button"
            onClick={() => void onSignIn()}
            className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            Sign in with Google
          </button>
        </div>
      </section>
    );
  }

  if (!isVerifiedAdmin) {
    return (
      <section className="max-w-3xl mx-auto px-6 py-16">
        <div className="bg-white/95 backdrop-blur-md border border-[#E2DBD0] rounded-2xl shadow-[0_14px_40px_-16px_rgba(28,25,23,0.18)] p-8 sm:p-10">
          <div className="flex items-center gap-3 text-[#991B1B] mb-3">
            <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
            <h1 className="font-serif text-2xl font-semibold">Owner Gmail Required</h1>
          </div>
          <p className="text-sm text-[#44403C] leading-relaxed mb-6">
            You are signed in as <span className="font-medium text-[#1C1917]">{user.email}</span>. Only the designated group owner Gmail (<span className="font-mono text-xs">{ADMIN_EMAIL}</span>) can enter the Owner Console to see who signed the charter or edit rules.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void onSignIn()}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg transition-colors cursor-pointer"
            >
              Switch Google Account
            </button>
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#1C1917] bg-[#EBE6DF] hover:bg-[#DFD8CE] rounded-lg transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              Sign Out
            </button>
          </div>
        </div>
      </section>
    );
  }

  const filteredLedger = acceptances.filter((record) => {
    const q = ledgerSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      record.memberName.toLowerCase().includes(q) ||
      record.receiptCode.toLowerCase().includes(q) ||
      record.memberNote.toLowerCase().includes(q)
    );
  });

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <div className="bg-[#FBF9F5]/94 backdrop-blur-md border border-[#E2DBD0] rounded-2xl shadow-[0_14px_40px_-16px_rgba(28,25,23,0.18)] p-6 sm:p-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#E2DBD0]">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-[#57534E] mb-2">
            Signed in as {user.email}
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1C1917] tracking-tight">
            Owner Console
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="tablist"
            aria-label="Owner console sections"
            className="flex items-center gap-1 p-1 bg-[#EBE6DF] rounded-lg"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'ledger'}
              onClick={() => setActiveTab('ledger')}
              className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'ledger'
                  ? 'bg-white text-[#1C1917] shadow-xs'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              Signed Members
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'editor'}
              onClick={() => setActiveTab('editor')}
              className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'editor'
                  ? 'bg-white text-[#1C1917] shadow-xs'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              Edit Charter &amp; Rules
            </button>
          </div>

          <button
            type="button"
            onClick={onOwnerLocked}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#57534E] hover:text-[#1C1917] bg-white border border-[#E2DBD0] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            Lock Console
          </button>

          <button
            type="button"
            onClick={() => void onSignOut()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#57534E] hover:text-[#1C1917] bg-white border border-[#E2DBD0] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            Sign Out
          </button>
        </div>
      </div>

      {activeTab === 'editor' ? (
        <form onSubmit={handlePublish} className="pt-8 space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-4">
              <h2 className="font-serif text-2xl font-semibold text-[#1C1917] mb-2">
                Charter Details
              </h2>
              <p className="text-sm text-[#57534E] leading-relaxed">
                Update the group name, preamble, and post-acceptance welcome message shown after members click I Accepted.
              </p>
            </div>

            <div className="lg:col-span-8 bg-white border border-[#E2DBD0] rounded-xl p-6 sm:p-8 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div className="sm:col-span-2">
                  <label htmlFor="charter-title" className="block text-sm font-medium text-[#1C1917] mb-1.5">
                    Group / Charter Title
                  </label>
                  <input
                    id="charter-title"
                    type="text"
                    value={draft.title}
                    maxLength={CHARTER_LIMITS.titleMax}
                    onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#E2DBD0] rounded-lg focus:outline-none focus:border-[#14532D]"
                  />
                  {validationErrors.title && (
                    <p className="mt-1.5 text-xs text-[#991B1B]">{validationErrors.title}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="charter-version" className="block text-sm font-medium text-[#1C1917] mb-1.5">
                    Version
                  </label>
                  <input
                    id="charter-version"
                    type="text"
                    value={draft.version}
                    maxLength={CHARTER_LIMITS.versionMax}
                    onChange={(e) => setDraft({ ...draft, version: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#FBF9F5] border border-[#E2DBD0] rounded-lg focus:outline-none focus:border-[#14532D]"
                  />
                  {validationErrors.version && (
                    <p className="mt-1.5 text-xs text-[#991B1B]">{validationErrors.version}</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="charter-subtitle" className="block text-sm font-medium text-[#1C1917] mb-1.5">
                  Subtitle
                </label>
                <input
                  id="charter-subtitle"
                  type="text"
                  value={draft.subtitle}
                  maxLength={CHARTER_LIMITS.subtitleMax}
                  onChange={(e) => setDraft({ ...draft, subtitle: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#E2DBD0] rounded-lg focus:outline-none focus:border-[#14532D]"
                />
                {validationErrors.subtitle && (
                  <p className="mt-1.5 text-xs text-[#991B1B]">{validationErrors.subtitle}</p>
                )}
              </div>

              <div>
                <label htmlFor="charter-preamble" className="block text-sm font-medium text-[#1C1917] mb-1.5">
                  Preamble
                </label>
                <textarea
                  id="charter-preamble"
                  rows={3}
                  value={draft.preamble}
                  maxLength={CHARTER_LIMITS.preambleMax}
                  onChange={(e) => setDraft({ ...draft, preamble: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#E2DBD0] rounded-lg focus:outline-none focus:border-[#14532D]"
                />
                {validationErrors.preamble && (
                  <p className="mt-1.5 text-xs text-[#991B1B]">{validationErrors.preamble}</p>
                )}
              </div>

              <div>
                <label htmlFor="charter-privacy" className="block text-sm font-medium text-[#1C1917] mb-1.5">
                  Privacy &amp; Confidentiality Paragraph
                </label>
                <textarea
                  id="charter-privacy"
                  rows={3}
                  value={draft.privacyStatement}
                  maxLength={CHARTER_LIMITS.privacyMax}
                  onChange={(e) => setDraft({ ...draft, privacyStatement: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#E2DBD0] rounded-lg focus:outline-none focus:border-[#14532D]"
                />
                {validationErrors.privacyStatement && (
                  <p className="mt-1.5 text-xs text-[#991B1B]">{validationErrors.privacyStatement}</p>
                )}
              </div>

              <div>
                <label htmlFor="charter-welcome" className="block text-sm font-medium text-[#1C1917] mb-1.5">
                  Post-Acceptance Welcome Message
                </label>
                <textarea
                  id="charter-welcome"
                  rows={2}
                  value={draft.welcomeMessage}
                  maxLength={CHARTER_LIMITS.welcomeMax}
                  onChange={(e) => setDraft({ ...draft, welcomeMessage: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#E2DBD0] rounded-lg focus:outline-none focus:border-[#14532D]"
                />
                {validationErrors.welcomeMessage && (
                  <p className="mt-1.5 text-xs text-[#991B1B]">{validationErrors.welcomeMessage}</p>
                )}
              </div>

              <div>
                <label htmlFor="charter-invite-url" className="block text-sm font-medium text-[#1C1917] mb-1.5">
                  Group Invite Link <span className="text-[#78716C] font-normal">(Optional, revealed after acceptance)</span>
                </label>
                <input
                  id="charter-invite-url"
                  type="url"
                  value={draft.inviteUrl}
                  maxLength={CHARTER_LIMITS.inviteUrlMax}
                  placeholder="https://discord.gg/..."
                  onChange={(e) => setDraft({ ...draft, inviteUrl: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#E2DBD0] rounded-lg focus:outline-none focus:border-[#14532D]"
                />
                {validationErrors.inviteUrl && (
                  <p className="mt-1.5 text-xs text-[#991B1B]">{validationErrors.inviteUrl}</p>
                )}
              </div>
            </div>
          </div>

          <div className="pt-8 border-t border-[#E2DBD0] grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-4">
              <h2 className="font-serif text-2xl font-semibold text-[#1C1917] mb-2">
                Group Rules ({draft.rules.length}/{CHARTER_LIMITS.rulesMax})
              </h2>
              <p className="text-sm text-[#57534E] leading-relaxed mb-4">
                Add, reorder, or refine the rules visitors must read before clicking I Accepted.
              </p>
              <button
                type="button"
                onClick={handleAddRule}
                disabled={draft.rules.length >= CHARTER_LIMITS.rulesMax}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#1C1917] bg-[#EBE6DF] hover:bg-[#DFD8CE] disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                Add Rule
              </button>
              {validationErrors.rules && (
                <p className="mt-3 text-xs text-[#991B1B]">{validationErrors.rules}</p>
              )}
            </div>

            <div className="lg:col-span-8 space-y-4">
              {draft.rules.map((rule, index) => (
                <div
                  key={rule.id}
                  className="bg-white border border-[#E2DBD0] rounded-xl p-5 space-y-4"
                >
                  <div className="flex items-center justify-between gap-4 pb-3 border-b border-[#E2DBD0]">
                    <span className="font-mono text-xs font-medium text-[#14532D] tabular-nums">
                      Article {formatRuleNumber(index)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label={`Move article ${formatRuleNumber(index)} up`}
                        disabled={index === 0}
                        onClick={() => handleMoveRule(index, -1)}
                        className="p-1.5 text-[#57534E] hover:text-[#1C1917] disabled:opacity-30 rounded cursor-pointer"
                      >
                        <ArrowUp className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Move article ${formatRuleNumber(index)} down`}
                        disabled={index === draft.rules.length - 1}
                        onClick={() => handleMoveRule(index, 1)}
                        className="p-1.5 text-[#57534E] hover:text-[#1C1917] disabled:opacity-30 rounded cursor-pointer"
                      >
                        <ArrowDown className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove article ${formatRuleNumber(index)}`}
                        disabled={draft.rules.length <= CHARTER_LIMITS.rulesMin}
                        onClick={() => handleRemoveRule(index)}
                        className="p-1.5 text-[#991B1B] hover:bg-[#FEF2F2] disabled:opacity-30 rounded cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor={`rule-title-${rule.id}`}
                        className="block text-xs font-medium text-[#57534E] mb-1"
                      >
                        Rule Title
                      </label>
                      <input
                        id={`rule-title-${rule.id}`}
                        type="text"
                        value={rule.title}
                        maxLength={120}
                        onChange={(e) => handleRuleChange(index, { title: e.target.value })}
                        className="w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E2DBD0] rounded-lg focus:outline-none focus:border-[#14532D]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`rule-cat-${rule.id}`}
                        className="block text-xs font-medium text-[#57534E] mb-1"
                      >
                        Category
                      </label>
                      <select
                        id={`rule-cat-${rule.id}`}
                        value={rule.category}
                        onChange={(e) =>
                          handleRuleChange(index, { category: e.target.value as RuleCategory })
                        }
                        className="w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E2DBD0] rounded-lg focus:outline-none focus:border-[#14532D]"
                      >
                        {RULE_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor={`rule-summary-${rule.id}`}
                      className="block text-xs font-medium text-[#57534E] mb-1"
                    >
                      Rule Description
                    </label>
                    <textarea
                      id={`rule-summary-${rule.id}`}
                      rows={2}
                      value={rule.summary}
                      maxLength={500}
                      onChange={(e) => handleRuleChange(index, { summary: e.target.value })}
                      className="w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E2DBD0] rounded-lg focus:outline-none focus:border-[#14532D]"
                    />
                  </div>
                </div>
              ))}

              {saveError && (
                <div
                  role="alert"
                  className="p-3.5 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-xs text-[#991B1B]"
                >
                  {saveError}
                </div>
              )}

              <div className="flex items-center justify-end gap-4 pt-2">
                {saveSuccess && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#14532D]">
                    <Check className="w-4 h-4" aria-hidden="true" />
                    Charter saved and live
                  </span>
                )}
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-3 text-sm font-medium text-white bg-[#14532D] hover:bg-[#0F3F22] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  {isSaving ? 'Publishing...' : 'Publish Charter Changes'}
                </button>
              </div>
            </div>
          </div>
        </form>
      ) : (
        <div className="pt-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="relative w-full sm:w-80">
              <label htmlFor="ledger-search" className="sr-only">
                Search signed members
              </label>
              <Search
                className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="ledger-search"
                type="search"
                value={ledgerSearch}
                onChange={(e) => setLedgerSearch(e.target.value)}
                placeholder="Filter by member or receipt code..."
                className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-[#E2DBD0] rounded-lg focus:outline-none focus:border-[#14532D]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-mono text-[#57534E] tabular-nums">
                {filteredLedger.length} signed
              </span>
              <button
                type="button"
                onClick={() => setLedgerRefreshKey((k) => k + 1)}
                disabled={ledgerLoading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#1C1917] bg-white border border-[#E2DBD0] hover:bg-[#EBE6DF] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                Refresh
              </button>
              <button
                type="button"
                onClick={handleDownloadCsv}
                disabled={acceptances.length === 0}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#1C1917] bg-[#EBE6DF] hover:bg-[#DFD8CE] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Download CSV
              </button>
              {acceptances.length > 0 && !confirmingClearAll && (
                <button
                  type="button"
                  onClick={() => setConfirmingClearAll(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] hover:bg-[#FEE2E2] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Clear All
                </button>
              )}
              {acceptances.length > 0 && confirmingClearAll && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isClearingAll}
                    onClick={() => void handleClearAllAcceptances()}
                    className="px-3.5 py-2 text-xs font-medium text-white bg-[#991B1B] hover:bg-[#7F1D1D] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {isClearingAll ? 'Clearing...' : 'Confirm Clear All'}
                  </button>
                  <button
                    type="button"
                    disabled={isClearingAll}
                    onClick={() => setConfirmingClearAll(false)}
                    className="px-3 py-2 text-xs font-medium text-[#57534E] hover:text-[#1C1917] bg-white border border-[#E2DBD0] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>

          {ledgerError && (
            <div
              role="alert"
              className="p-4 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-xs text-[#991B1B]"
            >
              {ledgerError}
            </div>
          )}

          {ledgerLoading ? (
            <div className="bg-white border border-[#E2DBD0] rounded-xl p-10 text-center text-sm text-[#57534E]">
              Loading signed members...
            </div>
          ) : filteredLedger.length === 0 ? (
            <div className="bg-white border border-[#E2DBD0] rounded-xl p-10 text-center">
              <p className="font-serif text-xl text-[#1C1917] mb-1">No signed members yet</p>
              <p className="text-sm text-[#57534E]">
                Whenever someone marks every rule read, enters their name and work introduction, and clicks I Accepted, their mark appears here.
              </p>
            </div>
          ) : (
            <div className="bg-white border border-[#E2DBD0] rounded-xl overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#E2DBD0] text-xs font-mono uppercase tracking-wider text-[#57534E]">
                    <th className="py-3.5 px-5 font-medium">Member</th>
                    <th className="py-3.5 px-5 font-medium">Mark</th>
                    <th className="py-3.5 px-5 font-medium">Receipt</th>
                    <th className="py-3.5 px-5 font-medium">Version</th>
                    <th className="py-3.5 px-5 font-medium">Accepted At</th>
                    <th className="py-3.5 px-5 font-medium">Work Introduction</th>
                    <th className="py-3.5 px-5 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2DBD0]">
                  {filteredLedger.map((record) => (
                    <tr key={record.id} className="hover:bg-[#FBF9F5] align-top">
                      <td className="py-3.5 px-5 font-medium text-[#1C1917] whitespace-nowrap">
                        {record.memberName}
                      </td>
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#14532D]">
                          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>
                            {record.acknowledgedAll ? 'All Rules Marked & Accepted' : 'Accepted'}
                          </span>
                        </span>
                      </td>
                      <td className="py-3.5 px-5 font-mono text-xs text-[#14532D] tabular-nums whitespace-nowrap">
                        {record.receiptCode}
                      </td>
                      <td className="py-3.5 px-5 font-mono text-xs text-[#57534E] tabular-nums whitespace-nowrap">
                        {record.charterVersion}
                      </td>
                      <td className="py-3.5 px-5 font-mono text-xs text-[#57534E] tabular-nums whitespace-nowrap">
                        {formatDisplayDate(record.acceptedAt)}
                      </td>
                      <td className="py-3.5 px-5 text-[#44403C] min-w-[220px] max-w-sm">
                        {record.memberNote || '—'}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          aria-label={`Remove record for ${record.memberName}`}
                          onClick={() => void handleDeleteAcceptance(record.id)}
                          className="p-1.5 text-[#991B1B] hover:bg-[#FEF2F2] rounded cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      </div>
    </section>
  );
}
