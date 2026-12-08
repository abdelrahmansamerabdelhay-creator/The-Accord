import { useState, type FormEvent } from 'react';
import { AlertCircle, AlertTriangle, Check, Lock } from 'lucide-react';
import type { AcceptanceFormInput, AcceptanceValidationErrors } from '../types/charter';
import { CHARTER_LIMITS, validateAcceptanceInput } from '../utils/contractLogic';

interface AcceptanceFormProps {
  charterTitle: string;
  charterVersion: string;
  readCount: number;
  totalRules: number;
  isSubmitting: boolean;
  submitError: string | null;
  onReturnToRules: () => void;
  onAcceptSubmit: (input: AcceptanceFormInput) => Promise<void>;
}

export function AcceptanceForm({
  charterTitle,
  charterVersion,
  readCount,
  totalRules,
  isSubmitting,
  submitError,
  onReturnToRules,
  onAcceptSubmit,
}: AcceptanceFormProps) {
  const [memberName, setMemberName] = useState('');
  const [memberNote, setMemberNote] = useState('');
  const [acknowledgedAll, setAcknowledgedAll] = useState(false);
  const [errors, setErrors] = useState<AcceptanceValidationErrors>({});

  const allRulesRead = totalRules > 0 && readCount >= totalRules;
  const remaining = Math.max(0, totalRules - readCount);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const result = validateAcceptanceInput({
      memberName,
      memberNote,
      acknowledgedAll,
      allRulesRead,
    });

    if (!result.valid) {
      setErrors(result.errors);
      return;
    }

    setErrors({});
    await onAcceptSubmit({
      memberName: memberName.trim(),
      memberNote: memberNote.trim(),
      acknowledgedAll,
      allRulesRead,
    });
  }

  return (
    <section id="sign-charter" className="max-w-6xl mx-auto px-4 sm:px-6 py-6 pb-10">
      <div className="bg-[#FBF9F5]/94 backdrop-blur-md border border-[#E2DBD0] rounded-2xl shadow-[0_14px_40px_-16px_rgba(28,25,23,0.18)] p-6 sm:p-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        <div className="lg:col-span-5">
          <p className="text-xs font-mono uppercase tracking-widest text-[#57534E] mb-2">
            Section III · Execution
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1C1917] tracking-tight text-balance mb-4">
            Confirm &amp; Sign Charter
          </h2>
          <p className="text-[15px] text-[#44403C] leading-[1.7] mb-6">
            After marking every standing rule as read, enter your name and write a short introduction about what you will do in your work, then click{' '}
            <strong className="font-semibold text-[#1C1917]">I Accepted</strong> to bind your membership to{' '}
            <span className="font-medium text-[#1C1917]">{charterTitle}</span>.
          </p>

          <dl className="border-t border-[#E2DBD0] divide-y divide-[#E2DBD0] text-sm">
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-[#57534E]">Charter Version</dt>
              <dd className="font-mono text-[#1C1917] tabular-nums">{charterVersion}</dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-[#57534E]">Rules Marked Read</dt>
              <dd
                className={`font-mono tabular-nums font-medium ${
                  allRulesRead ? 'text-[#14532D]' : 'text-[#1C1917]'
                }`}
              >
                {readCount} / {totalRules}
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-[#57534E]">Signature Gate</dt>
              <dd className={allRulesRead ? 'text-[#14532D] font-medium' : 'text-[#57534E]'}>
                {allRulesRead ? 'Unlocked — Ready to sign' : `Locked (${remaining} unread)`}
              </dd>
            </div>
          </dl>
        </div>

        <div className="lg:col-span-7">
          <form
            onSubmit={handleSubmit}
            noValidate
            className="bg-white border border-[#E2DBD0] rounded-xl p-6 sm:p-8 space-y-6"
          >
            {!allRulesRead && (
              <div
                role="status"
                className="p-4 bg-[#F3EFE7] border border-[#E2DBD0] rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-2.5 text-sm text-[#1C1917]">
                  <Lock className="w-4 h-4 text-[#57534E] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    Mark all {totalRules} standing rules as read above ({readCount} of {totalRules} completed) to unlock this form.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onReturnToRules}
                  className="px-3.5 py-2 text-xs font-medium text-[#1C1917] bg-white border border-[#E2DBD0] hover:bg-[#EBE6DF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Review Rules
                </button>
              </div>
            )}

            <div>
              <label
                htmlFor="member-name"
                className="block text-sm font-medium text-[#1C1917] mb-1.5"
              >
                Your Name or Group Handle <span className="text-[#991B1B]">*</span>
              </label>
              <input
                id="member-name"
                name="memberName"
                type="text"
                required
                disabled={!allRulesRead}
                maxLength={CHARTER_LIMITS.memberNameMax}
                value={memberName}
                onChange={(e) => {
                  setMemberName(e.target.value);
                  if (errors.memberName) setErrors((prev) => ({ ...prev, memberName: undefined }));
                }}
                placeholder="Enter your name or group handle"
                aria-invalid={Boolean(errors.memberName)}
                aria-describedby={errors.memberName ? 'member-name-error' : undefined}
                className={`w-full px-4 py-3 text-sm bg-[#FBF9F5] border rounded-lg text-[#1C1917] placeholder:text-[#78716C] disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-[#14532D]/30 ${
                  errors.memberName
                    ? 'border-[#991B1B] focus:border-[#991B1B]'
                    : 'border-[#E2DBD0] focus:border-[#14532D]'
                }`}
              />
              {errors.memberName && (
                <p
                  id="member-name-error"
                  role="alert"
                  className="mt-2 flex items-center gap-1.5 text-xs text-[#991B1B]"
                >
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{errors.memberName}</span>
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="member-note" className="block text-sm font-medium text-[#1C1917]">
                  Short Introduction — What You Will Do in Your Work{' '}
                  <span className="text-[#991B1B]">*</span>
                </label>
                <span className="text-xs font-mono text-[#78716C] tabular-nums">
                  {memberNote.length}/{CHARTER_LIMITS.memberNoteMax}
                </span>
              </div>
              <textarea
                id="member-note"
                name="memberNote"
                rows={3}
                required
                disabled={!allRulesRead}
                maxLength={CHARTER_LIMITS.memberNoteMax}
                value={memberNote}
                onChange={(e) => {
                  setMemberNote(e.target.value);
                  if (errors.memberNote) setErrors((prev) => ({ ...prev, memberNote: undefined }));
                }}
                placeholder="Describe your role, focus areas, and what you plan to work on in this group (at least 10 characters)..."
                aria-invalid={Boolean(errors.memberNote)}
                aria-describedby={errors.memberNote ? 'member-note-error' : undefined}
                className={`w-full px-4 py-3 text-sm bg-[#FBF9F5] border rounded-lg text-[#1C1917] placeholder:text-[#78716C] disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-[#14532D]/30 resize-y ${
                  errors.memberNote
                    ? 'border-[#991B1B] focus:border-[#991B1B]'
                    : 'border-[#E2DBD0] focus:border-[#14532D]'
                }`}
              />
              {errors.memberNote && (
                <p
                  id="member-note-error"
                  role="alert"
                  className="mt-2 flex items-center gap-1.5 text-xs text-[#991B1B]"
                >
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{errors.memberNote}</span>
                </p>
              )}
            </div>

            <div className="pt-2 border-t border-[#E2DBD0]">
              <label
                htmlFor="acknowledge-all"
                className={`flex items-start gap-3 select-none ${
                  allRulesRead ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'
                }`}
              >
                <input
                  id="acknowledge-all"
                  name="acknowledgedAll"
                  type="checkbox"
                  disabled={!allRulesRead}
                  checked={acknowledgedAll}
                  onChange={(e) => {
                    setAcknowledgedAll(e.target.checked);
                    if (errors.acknowledgedAll) {
                      setErrors((prev) => ({ ...prev, acknowledgedAll: undefined }));
                    }
                  }}
                  aria-invalid={Boolean(errors.acknowledgedAll)}
                  className="mt-1 w-4 h-4 accent-[#14532D] rounded cursor-pointer disabled:cursor-not-allowed shrink-0"
                />
                <span className="text-sm text-[#292524] leading-relaxed">
                  I have read all {totalRules} standing rules and the privacy notice in this charter, and I agree to uphold them as a member of the chamber.
                </span>
              </label>
              {errors.acknowledgedAll && (
                <p role="alert" className="mt-2 flex items-center gap-1.5 text-xs text-[#991B1B]">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{errors.acknowledgedAll}</span>
                </p>
              )}
              {errors.allRulesRead && (
                <p role="alert" className="mt-2 flex items-center gap-1.5 text-xs text-[#991B1B]">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{errors.allRulesRead}</span>
                </p>
              )}
            </div>

            {submitError && (
              <div
                role="alert"
                className="p-3.5 bg-[#FEF2F2] border border-[#FECACA] rounded-lg flex items-start gap-2.5 text-xs text-[#991B1B]"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{submitError}</span>
              </div>
            )}

            <div className="pt-2 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-xs text-[#57534E]">
                  Records your name, work introduction, charter version, and timestamp.
                </p>
                <button
                  type="submit"
                  disabled={!allRulesRead || isSubmitting}
                  className="inline-flex items-center justify-center gap-2 px-8 py-3.5 text-sm font-semibold text-white bg-[#14532D] hover:bg-[#0F3F22] disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Check className="w-4 h-4" aria-hidden="true" />
                  {isSubmitting ? 'Recording Acceptance...' : 'I Accepted'}
                </button>
              </div>

              {/* Mandatory Irreversible Warning directly under the I Accepted button */}
              <div
                role="note"
                data-testid="irreversible-warning"
                className="p-3.5 bg-[#FEF2F2] border border-[#FECACA] rounded-lg flex items-start gap-2.5 text-xs text-[#991B1B] leading-relaxed"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong>Permanent Warning:</strong> If you press <strong>I Accepted</strong>, your agreement is final and permanently recorded—you cannot retreat or withdraw this acceptance afterward.
                </span>
              </div>
            </div>
          </form>
        </div>
      </div>
      </div>
    </section>
  );
}
