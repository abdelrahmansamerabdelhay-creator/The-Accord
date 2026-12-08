import { useEffect, useState } from 'react';
import { ENTRY_SPLASH_DURATION_MS } from '../utils/contractLogic';

interface EntrySplashProps {
  visible: boolean;
  charterTitle: string;
}

const SPLASH_IMAGE_SRC = '/assets/aistudio/Gemini_Generated_Image_4kbzzj4kbzzj4kbz_78ac6a1c.jpeg';

export function EntrySplash({ visible, charterTitle }: EntrySplashProps) {
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    if (!visible) {
      setFadingOut(false);
      return;
    }
    const fadeDelay = Math.max(0, ENTRY_SPLASH_DURATION_MS - 350);
    const fadeTimer = window.setTimeout(() => {
      setFadingOut(true);
    }, fadeDelay);
    return () => window.clearTimeout(fadeTimer);
  }, [visible]);

  if (!visible) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading group charter"
      data-testid="entry-splash"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center px-6 bg-[#0B1424] text-[#F8FAFC] transition-opacity duration-350 ease-out ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center text-center max-w-sm w-full animate-[entrySplashIn_450ms_ease-out_forwards]">
        <div className="w-64 h-64 sm:w-72 sm:h-72 rounded-3xl overflow-hidden shadow-2xl ring-1 ring-white/10 bg-[#0E182B]">
          <img
            src={SPLASH_IMAGE_SRC}
            alt="STEM Fair Group emblem"
            className="w-full h-full object-contain"
          />
        </div>

        <p className="mt-7 font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-white">
          {charterTitle}
        </p>
        <p className="mt-2 text-xs font-mono uppercase tracking-[0.2em] text-[#94A3B8]">
          Entering Assembly Chamber
        </p>

        <div className="mt-6 w-56 h-1 rounded-full bg-white/15 overflow-hidden">
          <div
            className="h-full w-full origin-left bg-[#38BDF8] animate-[entrySplashProgress_4s_linear_forwards]"
          />
        </div>
      </div>
    </div>
  );
}
