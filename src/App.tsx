import { useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { AcceptanceCertificate } from './components/AcceptanceCertificate';
import { AcceptanceForm } from './components/AcceptanceForm';
import { CharterHero } from './components/CharterHero';
import { EntrySplash } from './components/EntrySplash';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OwnerConsole } from './components/OwnerConsole';
import { RulesSection } from './components/RulesSection';
import { TopBar } from './components/TopBar';
import { auth, googleProvider } from './firebase';
import { fetchActiveCharter, submitAcceptance } from './services/charterService';
import type {
  AcceptanceFormInput,
  AcceptanceRecord,
  AiCertificateData,
  CharterData,
  RuleCategory,
} from './types/charter';
import {
  DEFAULT_CHARTER,
  ENTRY_SPLASH_DURATION_MS,
  computeReadingProgress,
} from './utils/contractLogic';

const LOCAL_ACCEPTANCE_KEY = 'accord_group_acceptance_v1';
const LOCAL_READ_RULES_KEY = 'accord_group_read_rules_v1';
const BACKGROUND_IMAGE_SRC =
  '/assets/aistudio/411b6edf-9105-4fff-b6a8-1e4ff3a673a7_36d3a926.webp';

function loadSavedAcceptance(): AcceptanceRecord | null {
  try {
    const raw = window.localStorage.getItem(LOCAL_ACCEPTANCE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AcceptanceRecord;
    if (parsed && typeof parsed.memberName === 'string' && typeof parsed.receiptCode === 'string') {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function loadSavedReadRules(): string[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_READ_RULES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function AppContent() {
  const [charter, setCharter] = useState<CharterData>(DEFAULT_CHARTER);
  const [activeView, setActiveView] = useState<'charter' | 'owner'>('charter');

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [ownerToken, setOwnerToken] = useState<string | null>(null);

  const [checkedRuleIds, setCheckedRuleIds] = useState<string[]>(() => loadSavedReadRules());
  const [selectedCategory, setSelectedCategory] = useState<'All' | RuleCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [acceptedRecord, setAcceptedRecord] = useState<AcceptanceRecord | null>(() =>
    loadSavedAcceptance(),
  );
  const [showRulesEvenWhenAccepted, setShowRulesEvenWhenAccepted] = useState(
    () => !loadSavedAcceptance(),
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showEntrySplash, setShowEntrySplash] = useState(() => {
    try {
      return !new URLSearchParams(window.location.search).has('autostart');
    } catch {
      return true;
    }
  });

  useEffect(() => {
    if (!showEntrySplash) return;
    const timer = window.setTimeout(() => {
      setShowEntrySplash(false);
    }, ENTRY_SPLASH_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [showEntrySplash]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    let active = true;
    fetchActiveCharter()
      .then(({ charter: loaded, isCustom }) => {
        if (active && isCustom) {
          setCharter(loaded);
        }
      })
      .catch(() => {
        // Keep default charter if custom fetch fails
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(LOCAL_READ_RULES_KEY, JSON.stringify(checkedRuleIds));
    } catch {
      // Ignore storage quota issues
    }
  }, [checkedRuleIds]);

  function handleNavigateSection(sectionId: string) {
    if (sectionId === 'preamble' || sectionId === 'rules') {
      setShowRulesEvenWhenAccepted(true);
    }
    window.setTimeout(() => {
      const target = document.getElementById(sectionId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 60);
  }

  function handleToggleRuleRead(ruleId: string) {
    setCheckedRuleIds((prev) =>
      prev.includes(ruleId) ? prev.filter((id) => id !== ruleId) : [...prev, ruleId],
    );
  }

  async function handleAcceptSubmit(input: AcceptanceFormInput) {
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const signerUid = user?.uid ?? 'visitor';
      const record = await submitAcceptance(input, charter.version, signerUid);
      setAcceptedRecord(record);
      setCheckedRuleIds(charter.rules.map((r) => r.id));
      setShowRulesEvenWhenAccepted(false);
      try {
        window.localStorage.setItem(LOCAL_ACCEPTANCE_KEY, JSON.stringify(record));
      } catch {
        // Ignore storage error
      }
      handleNavigateSection('certificate');
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? 'Could not record your acceptance right now. Please try again.'
          : 'Could not record your acceptance.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleAiCertificateReady(aiCertificate: AiCertificateData) {
    setAcceptedRecord((prev) => {
      if (!prev) return prev;
      const updated: AcceptanceRecord = { ...prev, aiCertificate };
      try {
        window.localStorage.setItem(LOCAL_ACCEPTANCE_KEY, JSON.stringify(updated));
      } catch {
        // Ignore storage error
      }
      return updated;
    });
  }

  async function handleSignIn() {
    await signInWithPopup(auth, googleProvider);
  }

  async function handleSignOut() {
    setOwnerToken(null);
    await signOut(auth);
  }

  const effectiveAccepted =
    acceptedRecord && acceptedRecord.charterVersion === charter.version ? acceptedRecord : null;

  const readCount = checkedRuleIds.filter((id) => charter.rules.some((r) => r.id === id)).length;

  const readingProgress = effectiveAccepted
    ? 100
    : computeReadingProgress(checkedRuleIds, charter.rules.length);

  return (
    <div className="relative min-h-screen flex flex-col bg-[#FBF9F5] text-[#1C1917]">
      {/* Fixed full-viewport atmospheric STEM Fair background */}
      <div
        className="fixed inset-0 z-0 pointer-events-none overflow-hidden print:hidden"
        aria-hidden="true"
      >
        <img
          src={BACKGROUND_IMAGE_SRC}
          alt=""
          className="w-full h-full object-cover object-center scale-[1.03] blur-[2px] saturate-[0.95]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0F172A]/25 via-[#FBF9F5]/55 to-[#FBF9F5]/78" />
      </div>

      <EntrySplash visible={showEntrySplash} charterTitle={charter.title} />

      <div className="relative z-10 min-h-screen flex flex-col">
        <TopBar
        activeView={activeView}
        hasAccepted={Boolean(effectiveAccepted)}
        onToggleView={setActiveView}
        onNavigateSection={handleNavigateSection}
        readingProgress={readingProgress}
      />

      <main className="flex-1">
        {activeView === 'owner' ? (
          <OwnerConsole
            charter={charter}
            user={user}
            authReady={authReady}
            ownerToken={ownerToken}
            onOwnerUnlocked={setOwnerToken}
            onOwnerLocked={() => setOwnerToken(null)}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onCharterSaved={(updated) => setCharter(updated)}
          />
        ) : (
          <>
            {effectiveAccepted && !showRulesEvenWhenAccepted ? (
              <AcceptanceCertificate
                charter={charter}
                acceptance={effectiveAccepted}
                onAiCertificateReady={handleAiCertificateReady}
                onReviewRules={() => {
                  setShowRulesEvenWhenAccepted(true);
                  handleNavigateSection('rules');
                }}
              />
            ) : (
              <>
                <CharterHero
                  charter={charter}
                  hasAccepted={Boolean(effectiveAccepted)}
                  onJumpToRules={() => handleNavigateSection('rules')}
                  onJumpToAction={() =>
                    handleNavigateSection(effectiveAccepted ? 'certificate' : 'sign-charter')
                  }
                />

                <RulesSection
                  rules={charter.rules}
                  checkedRuleIds={checkedRuleIds}
                  selectedCategory={selectedCategory}
                  searchQuery={searchQuery}
                  onSelectCategory={setSelectedCategory}
                  onSearchChange={setSearchQuery}
                  onToggleRuleRead={handleToggleRuleRead}
                  onProceedToSignature={() => handleNavigateSection('sign-charter')}
                />

                {effectiveAccepted ? (
                  <AcceptanceCertificate
                    charter={charter}
                    acceptance={effectiveAccepted}
                    onAiCertificateReady={handleAiCertificateReady}
                    onReviewRules={() => handleNavigateSection('rules')}
                  />
                ) : (
                  <AcceptanceForm
                    charterTitle={charter.title}
                    charterVersion={charter.version}
                    readCount={readCount}
                    totalRules={charter.rules.length}
                    isSubmitting={isSubmitting}
                    submitError={submitError}
                    onReturnToRules={() => handleNavigateSection('rules')}
                    onAcceptSubmit={handleAcceptSubmit}
                  />
                )}
              </>
            )}
          </>
        )}
      </main>

        <footer className="mt-8 border-t border-[#E2DBD0]/90 bg-[#FBF9F5]/90 backdrop-blur-md print:hidden">
          <div className="max-w-6xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#57534E]">
            <span>
              {charter.title} · Version {charter.version}
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
