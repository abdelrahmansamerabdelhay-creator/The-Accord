import { ArrowDown, CheckCircle2, Search } from 'lucide-react';
import type { CharterRule, RuleCategory } from '../types/charter';
import { filterRules, formatRuleNumber } from '../utils/contractLogic';

interface RulesSectionProps {
  rules: CharterRule[];
  checkedRuleIds: string[];
  selectedCategory: 'All' | RuleCategory;
  searchQuery: string;
  onSelectCategory: (category: 'All' | RuleCategory) => void;
  onSearchChange: (query: string) => void;
  onToggleRuleRead: (ruleId: string) => void;
  onProceedToSignature: () => void;
}

export function RulesSection({
  rules,
  checkedRuleIds,
  searchQuery,
  onSelectCategory,
  onSearchChange,
  onToggleRuleRead,
  onProceedToSignature,
}: RulesSectionProps) {
  const filteredRules = filterRules(rules, 'All', searchQuery);
  const readCount = checkedRuleIds.filter((id) => rules.some((rule) => rule.id === id)).length;
  const allRead = rules.length > 0 && readCount === rules.length;
  const remaining = Math.max(0, rules.length - readCount);

  return (
    <section id="rules" className="max-w-6xl mx-auto px-4 sm:px-6 py-6 print:hidden">
      <div className="bg-[#FBF9F5]/94 backdrop-blur-md border border-[#E2DBD0] rounded-2xl shadow-[0_14px_40px_-16px_rgba(28,25,23,0.18)] p-6 sm:p-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-[#57534E] mb-2">
            Section II · Standing Orders
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1C1917] tracking-tight text-balance">
            Parliamentary Rules of the Chamber
          </h2>
          <p className="text-sm text-[#57534E] mt-2 max-w-2xl">
            Read each standing rule carefully and mark it as read. Marking every rule unlocks the name and work introduction signature block below.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {allRead && <CheckCircle2 className="w-4 h-4 text-[#14532D]" aria-hidden="true" />}
          <span
            data-testid="rules-read-counter"
            className="text-sm font-medium text-[#1C1917] font-mono tabular-nums"
          >
            {readCount} of {rules.length} marked read
          </span>
        </div>
      </div>

      {/* Unified All Rules & Search Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-8 border-b border-[#E2DBD0]">
        <div className="flex items-center gap-1 p-1 bg-[#EBE6DF] rounded-lg w-fit">
          <button
            type="button"
            onClick={() => {
              onSelectCategory('All');
              onSearchChange('');
            }}
            className="px-3.5 py-1.5 text-xs font-medium rounded-md bg-white text-[#1C1917] shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
          >
            All Rules
          </button>
        </div>

        <div className="relative w-full lg:w-72">
          <label htmlFor="rules-search" className="sr-only">
            Search charter rules
          </label>
          <Search
            className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="rules-search"
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search standing rules..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-[#E2DBD0] rounded-lg text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:ring-2 focus:ring-[#14532D]/30 focus:border-[#14532D]"
          />
        </div>
      </div>

      {/* Rules Editorial List */}
      {filteredRules.length === 0 ? (
        <div className="py-14 text-center">
          <p className="font-serif text-2xl text-[#1C1917] mb-2">No matching rules found</p>
          <p className="text-sm text-[#57534E] mb-6">
            Try clearing your keyword search to view all standing rules.
          </p>
          <button
            type="button"
            onClick={() => {
              onSelectCategory('All');
              onSearchChange('');
            }}
            className="px-5 py-2.5 text-sm font-medium text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg transition-colors cursor-pointer"
          >
            Show All Rules
          </button>
        </div>
      ) : (
        <ol className="divide-y divide-[#E2DBD0]">
          {filteredRules.map((rule) => {
            const originalIndex = rules.findIndex((r) => r.id === rule.id);
            const articleNum = formatRuleNumber(originalIndex >= 0 ? originalIndex : 0);
            const isChecked = checkedRuleIds.includes(rule.id);

            return (
              <li
                key={rule.id}
                className="py-7 grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8 items-start"
              >
                <div className="md:col-span-3 flex items-baseline gap-3">
                  <span className="font-mono text-sm font-medium text-[#14532D] tabular-nums">
                    {articleNum}.
                  </span>
                  <span className="text-xs font-mono uppercase tracking-wider text-[#57534E]">
                    {rule.category}
                  </span>
                </div>

                <div className="md:col-span-6">
                  <h3 className="font-serif text-2xl font-semibold text-[#1C1917] mb-2 leading-snug">
                    {rule.title}
                  </h3>
                  <p className="text-[15px] text-[#44403C] leading-[1.7] max-w-2xl">
                    {rule.summary}
                  </p>
                </div>

                <div className="md:col-span-3 flex md:justify-end pt-1">
                  <label
                    htmlFor={`rule-check-${rule.id}`}
                    className={`inline-flex items-center gap-2.5 px-3.5 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer select-none ${
                      isChecked
                        ? 'bg-[#14532D]/10 border-[#14532D]/35 text-[#14532D]'
                        : 'bg-white border-[#E2DBD0] text-[#57534E] hover:text-[#1C1917] hover:border-[#C9BFAF]'
                    }`}
                  >
                    <input
                      id={`rule-check-${rule.id}`}
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => onToggleRuleRead(rule.id)}
                      className="w-4 h-4 accent-[#14532D] rounded cursor-pointer"
                    />
                    <span>{isChecked ? `Rule ${articleNum} Read` : `Mark Rule ${articleNum} Read`}</span>
                  </label>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {/* Completion Transition Bar */}
      <div className="mt-8 pt-6 border-t border-[#E2DBD0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {allRead ? (
          <>
            <div className="flex items-center gap-2.5 text-sm font-medium text-[#14532D]">
              <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>
                All {rules.length} standing rules marked read. You may now enter your name and work introduction.
              </span>
            </div>
            <button
              type="button"
              onClick={onProceedToSignature}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Enter Name &amp; Work Introduction</span>
              <ArrowDown className="w-4 h-4" aria-hidden="true" />
            </button>
          </>
        ) : (
          <p className="text-sm text-[#57534E]">
            <span className="font-mono font-medium text-[#1C1917] tabular-nums">{remaining}</span>{' '}
            {remaining === 1 ? 'rule' : 'rules'} remaining to mark read before signing.
          </p>
        )}
      </div>
      </div>
    </section>
  );
}
