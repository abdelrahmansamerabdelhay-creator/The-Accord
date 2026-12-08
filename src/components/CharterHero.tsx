import { useState } from 'react';
import { ArrowDown, BookOpen, ShieldCheck } from 'lucide-react';
import type { CharterData } from '../types/charter';

interface CharterHeroProps {
  charter: CharterData;
  hasAccepted: boolean;
  onJumpToRules: () => void;
  onJumpToAction: () => void;
}

const BANNER_SRC = '/assets/aistudio/411b6edf-9105-4fff-b6a8-1e4ff3a673a7_36d3a926.webp';

export function CharterHero({
  charter,
  hasAccepted,
  onJumpToRules,
  onJumpToAction,
}: CharterHeroProps) {
  const [imageError, setImageError] = useState(false);

  return (
    <section
      id="preamble"
      className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-6 print:hidden"
    >
      <div className="bg-[#FBF9F5]/92 backdrop-blur-md border border-[#E2DBD0] rounded-2xl shadow-[0_14px_40px_-16px_rgba(28,25,23,0.18)] p-6 sm:p-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
        {/* Left editorial column */}
        <div className="lg:col-span-7 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E] font-mono tabular-nums mb-4">
              <span>Version {charter.version}</span>
              <span aria-hidden="true">·</span>
              <span>{charter.rules.length} Standing Rules</span>
              <span aria-hidden="true">·</span>
              <span>Parliamentary Group Charter</span>
            </div>

            <h1 className="font-serif text-4xl sm:text-5xl font-semibold tracking-tight text-[#1C1917] leading-[1.1] text-balance mb-4">
              {charter.title}
            </h1>

            <p className="text-base sm:text-lg text-[#57534E] leading-relaxed max-w-2xl mb-6">
              {charter.subtitle}
            </p>

            <p className="text-base text-[#292524] leading-[1.75] max-w-2xl first-letter:text-5xl first-letter:font-serif first-letter:font-semibold first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:leading-none first-letter:text-[#14532D]">
              {charter.preamble}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 mt-8 pt-6 border-t border-[#E2DBD0]">
            <button
              type="button"
              onClick={onJumpToRules}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Read All {charter.rules.length} Rules
              <ArrowDown className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onJumpToAction}
              className="px-5 py-3 text-sm font-medium text-[#1C1917] hover:text-[#14532D] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {hasAccepted ? 'View My Certificate' : 'Proceed to Signature'}
            </button>
          </div>
        </div>

        {/* Right visual plate column */}
        <figure className="lg:col-span-5 flex flex-col">
          <div className="flex-1 min-h-[240px] lg:min-h-[340px] rounded-xl overflow-hidden border border-[#E2DBD0] bg-[#EBE6DF]">
            {!imageError ? (
              <img
                src={BANNER_SRC}
                alt="STEM Fair exhibition hall with project displays and participants"
                referrerPolicy="no-referrer"
                onError={() => setImageError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full min-h-[260px] flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#F3EFE7] to-[#E5DEC9]">
                <BookOpen className="w-10 h-10 text-[#14532D] mb-3" aria-hidden="true" />
                <p className="font-serif text-xl font-medium text-[#1C1917]">{charter.title}</p>
              </div>
            )}
          </div>
          <figcaption className="text-xs font-serif italic text-[#57534E] mt-2.5">
            Fig. 1 — STEM Fair assembly &amp; exhibition floor.
          </figcaption>
        </figure>
      </div>

      {/* Dedicated Privacy Paragraph */}
      <div className="mt-12 pt-10 border-t border-[#E2DBD0] grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-[#14532D] shrink-0" aria-hidden="true" />
          <div>
            <p className="text-xs font-mono uppercase tracking-widest text-[#57534E]">
              Section I · Privacy
            </p>
            <h2 className="font-serif text-2xl font-semibold text-[#1C1917]">
              Privacy &amp; Confidentiality
            </h2>
          </div>
        </div>
        <div className="lg:col-span-8">
          <p className="text-[15px] text-[#292524] leading-[1.75] max-w-2xl">
            {charter.privacyStatement}
          </p>
        </div>
      </div>
      </div>
    </section>
  );
}
