interface TopBarProps {
  activeView: 'charter' | 'owner';
  hasAccepted: boolean;
  onToggleView: (view: 'charter' | 'owner') => void;
  onNavigateSection: (sectionId: string) => void;
  readingProgress: number;
}

export function TopBar({
  activeView,
  hasAccepted,
  onToggleView,
  onNavigateSection,
  readingProgress,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#FBF9F5]/90 backdrop-blur-md border-b border-[#E2DBD0]/90 print:hidden">
      <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between gap-8">
        {/* Zone 1: Brand mark + wordmark */}
        <button
          type="button"
          onClick={() => {
            onToggleView('charter');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="inline-flex items-center gap-2.5 font-['Cormorant_Garamond',Georgia,serif] text-xl font-semibold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0 hover:text-[#14532D] transition-colors cursor-pointer"
        >
          <img
            src="/assets/aistudio/Gemini_Generated_Image_4kbzzj4kbzzj4kbz_78ac6a1c.jpeg"
            alt="STEM Fair Group icon"
            className="w-8 h-8 rounded-lg object-cover ring-1 ring-[#E2DBD0] shrink-0"
          />
          <span>The Accord</span>
        </button>

        {/* Zone 2: Concise single-line text navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-[#57534E]"
        >
          <a
            href="#preamble"
            onClick={(e) => {
              e.preventDefault();
              onToggleView('charter');
              onNavigateSection('preamble');
            }}
            className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Preamble
          </a>
          <a
            href="#rules"
            onClick={(e) => {
              e.preventDefault();
              onToggleView('charter');
              onNavigateSection('rules');
            }}
            className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Rules
          </a>
          <a
            href={hasAccepted ? '#certificate' : '#sign-charter'}
            onClick={(e) => {
              e.preventDefault();
              onToggleView('charter');
              onNavigateSection(hasAccepted ? 'certificate' : 'sign-charter');
            }}
            className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            {hasAccepted ? 'Certificate' : 'Sign Charter'}
          </a>
        </nav>

        {/* Zone 3: Single primary action button */}
        <div className="flex items-center shrink-0">
          {activeView === 'charter' ? (
            <button
              type="button"
              onClick={() => onToggleView('owner')}
              className="px-4 py-2 text-xs font-medium text-[#1C1917] bg-[#EBE6DF] hover:bg-[#DFD8CE] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Owner Console
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onToggleView('charter')}
              className="px-4 py-2 text-xs font-medium text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Back to Charter
            </button>
          )}
        </div>
      </div>

      {/* Subtle reading progress hairline when viewing the charter */}
      {activeView === 'charter' && (
        <div
          className="h-0.5 bg-[#EBE6DF] w-full overflow-hidden"
          role="progressbar"
          aria-label="Charter reading progress"
          aria-valuenow={readingProgress}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full bg-[#14532D] transition-transform duration-300 origin-left"
            style={{ transform: `scaleX(${readingProgress / 100})` }}
          />
        </div>
      )}
    </header>
  );
}
