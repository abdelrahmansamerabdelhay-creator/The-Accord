import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Award,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  Lock,
  Printer,
  RefreshCw,
} from 'lucide-react';
import { generateAiCertificate } from '../services/certificateService';
import type { AcceptanceRecord, AiCertificateData, CharterData } from '../types/charter';
import { renderCertificateToPng } from '../utils/certificateCanvas';
import { formatDisplayDate, formatReceiptSummary } from '../utils/contractLogic';

interface AcceptanceCertificateProps {
  charter: CharterData;
  acceptance: AcceptanceRecord;
  onAiCertificateReady: (certificate: AiCertificateData) => void;
  onReviewRules: () => void;
}

const SEAL_IMAGE_SRC = '/assets/aistudio/Gemini_Generated_Image_4kbzzj4kbzzj4kbz_78ac6a1c.jpeg';

function copyTextFallback(text: string): boolean {
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '0';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function AcceptanceCertificate({
  charter,
  acceptance,
  onAiCertificateReady,
  onReviewRules,
}: AcceptanceCertificateProps) {
  const [aiCert, setAiCert] = useState<AiCertificateData | null>(
    acceptance.aiCertificate ?? null,
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const [copiedMode, setCopiedMode] = useState<'certificate' | 'receipt' | null>(null);
  const [isCopyingImage, setIsCopyingImage] = useState(false);
  const [fallbackImageUrl, setFallbackImageUrl] = useState<string | null>(null);
  const [manualCopyText, setManualCopyText] = useState<string | null>(null);
  const [printStatus, setPrintStatus] = useState<string | null>(null);
  const manualCopyRef = useRef<HTMLTextAreaElement | null>(null);

  const onAiReadyRef = useRef(onAiCertificateReady);
  onAiReadyRef.current = onAiCertificateReady;

  const requestedForReceiptRef = useRef<string | null>(null);

  useEffect(() => {
    setAiCert(acceptance.aiCertificate ?? null);
  }, [acceptance.aiCertificate]);

  async function runGeneration(force = false) {
    if (!force && requestedForReceiptRef.current === acceptance.receiptCode) {
      return;
    }
    requestedForReceiptRef.current = acceptance.receiptCode;
    setIsGenerating(true);
    setAiError(null);
    try {
      const generated = await generateAiCertificate(charter, acceptance);
      setAiCert(generated);
      onAiReadyRef.current(generated);
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : 'Unable to draft the AI certificate right now.',
      );
    } finally {
      setIsGenerating(false);
    }
  }

  useEffect(() => {
    if (acceptance.aiCertificate) return;
    void runGeneration(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [acceptance.receiptCode]);

  const receiptSummary = formatReceiptSummary(charter, acceptance);

  async function handleCopyCertificateImage() {
    setManualCopyText(null);
    setFallbackImageUrl(null);
    setIsCopyingImage(true);
    try {
      const { blob, dataUrl } = await renderCertificateToPng({
        charter,
        acceptance,
        aiCert,
        sealImageSrc: SEAL_IMAGE_SRC,
      });

      let copied = false;
      if (
        typeof ClipboardItem !== 'undefined' &&
        navigator.clipboard &&
        typeof navigator.clipboard.write === 'function'
      ) {
        try {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
          copied = true;
        } catch {
          copied = false;
        }
      }

      if (copied) {
        setCopiedMode('certificate');
        window.setTimeout(() => {
          setCopiedMode((curr) => (curr === 'certificate' ? null : curr));
        }, 2500);
      } else {
        setCopiedMode(null);
        setFallbackImageUrl(dataUrl);
      }
    } catch {
      setPrintStatus('Unable to render certificate image right now. Try Save Certificate.');
    } finally {
      setIsCopyingImage(false);
    }
  }

  async function handleCopyReceiptText() {
    setFallbackImageUrl(null);
    setManualCopyText(null);
    let success = false;

    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(receiptSummary);
        success = true;
      } catch {
        success = copyTextFallback(receiptSummary);
      }
    } else {
      success = copyTextFallback(receiptSummary);
    }

    if (success) {
      setCopiedMode('receipt');
      window.setTimeout(() => {
        setCopiedMode((curr) => (curr === 'receipt' ? null : curr));
      }, 2500);
    } else {
      setCopiedMode(null);
      setManualCopyText(receiptSummary);
      window.setTimeout(() => {
        manualCopyRef.current?.focus();
        manualCopyRef.current?.select();
      }, 40);
    }
  }

  async function handleDownloadCertificateImage() {
    try {
      const { blob } = await renderCertificateToPng({
        charter,
        acceptance,
        aiCert,
        sealImageSrc: SEAL_IMAGE_SRC,
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `certificate-${acceptance.receiptCode}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch {
      setPrintStatus('Unable to export certificate PNG right now.');
    }
  }

  function handlePrint() {
    setPrintStatus(null);
    try {
      window.print();
    } catch {
      setPrintStatus('Print dialog was blocked in this frame. Use Save Certificate instead.');
    }
  }

  return (
    <section
      id="certificate"
      className="max-w-6xl mx-auto px-4 sm:px-6 py-10 print:p-0 print:max-w-none"
    >
      <div className="max-w-3xl mx-auto bg-white/95 backdrop-blur-md border border-[#E2DBD0] rounded-2xl shadow-[0_14px_40px_-16px_rgba(28,25,23,0.18)] p-6 sm:p-10 print:bg-white print:shadow-none print:border-none print:rounded-none print:p-0">
        {/* Top confirmation banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E2DBD0] print:hidden">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#14532D]/10 text-[#14532D] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-mono uppercase tracking-widest text-[#14532D]">
                Irrevocable Membership Record
              </p>
              <h2 className="font-serif text-3xl font-semibold text-[#1C1917] tracking-tight">
                Charter Accepted
              </h2>
            </div>
          </div>

          <span className="font-mono text-xs text-[#57534E] tabular-nums">
            Receipt {acceptance.receiptCode}
          </span>
        </div>

        <p className="text-[15px] text-[#292524] leading-[1.7] py-5 print:hidden">
          {charter.welcomeMessage}
        </p>

        {/* Framed AI-Generated Printable Certificate */}
        <div
          data-testid="ai-certificate-card"
          className="relative rounded-xl border-2 border-[#C8B89A] bg-[#FBF9F5] p-6 sm:p-10 shadow-xs print:border-[#948263] print:bg-white print:shadow-none print:p-10"
        >
          <div className="border border-[#E2DBD0] rounded-lg p-6 sm:p-8 bg-white/80 print:bg-white">
            {/* Seal & Header */}
            <div className="flex flex-col items-center text-center pb-6 border-b border-[#E2DBD0]">
              <img
                src={SEAL_IMAGE_SRC}
                alt="Assembly Seal"
                className="w-16 h-16 rounded-xl object-cover ring-1 ring-[#C8B89A] mb-4"
              />
              <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-[#14532D] mb-1.5">
                {charter.title}
              </p>
              <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917] tracking-tight">
                {aiCert?.certificateTitle || 'Certificate of Parliamentary Admission'}
              </h3>
              {aiCert?.honorificTitle && (
                <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[#854D0E]">
                  <Award className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{aiCert.honorificTitle}</span>
                </p>
              )}
            </div>

            {/* Recipient */}
            <div className="py-6 text-center space-y-3 border-b border-[#E2DBD0]">
              <p className="text-xs font-mono uppercase tracking-widest text-[#78716C]">
                This certifies that
              </p>
              <p className="font-serif text-3xl sm:text-4xl font-semibold text-[#14532D] tracking-tight">
                {acceptance.memberName}
              </p>

              {isGenerating ? (
                <div
                  role="status"
                  className="pt-2 inline-flex items-center gap-2 text-xs text-[#57534E]"
                >
                  <Loader2 className="w-4 h-4 animate-spin text-[#14532D]" aria-hidden="true" />
                  <span>Drafting personalized admission citation...</span>
                </div>
              ) : aiError ? (
                <div
                  role="alert"
                  className="mt-3 p-3.5 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-xs text-[#991B1B] text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3 print:hidden"
                >
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{aiError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void runGeneration(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 font-medium text-[#991B1B] bg-white border border-[#FECACA] hover:bg-[#FEE2E2] rounded-md whitespace-nowrap cursor-pointer shrink-0"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    Retry AI Certificate
                  </button>
                </div>
              ) : (
                aiCert?.proclamation && (
                  <p className="text-sm sm:text-[15px] text-[#292524] leading-[1.8] max-w-xl mx-auto pt-1">
                    {aiCert.proclamation}
                  </p>
                )
              )}

              {acceptance.memberNote && (
                <div className="pt-3 max-w-xl mx-auto">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-[#78716C] mb-1">
                    Declared Work Contribution
                  </p>
                  <p className="text-sm italic font-serif text-[#44403C]">
                    “{acceptance.memberNote}”
                  </p>
                </div>
              )}
            </div>

            {/* Metadata Footer inside Certificate */}
            <div className="pt-5 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <p className="font-mono uppercase tracking-wider text-[#78716C] mb-0.5">
                  Receipt Code
                </p>
                <p className="font-mono font-medium text-[#1C1917] tabular-nums">
                  {acceptance.receiptCode}
                </p>
              </div>
              <div>
                <p className="font-mono uppercase tracking-wider text-[#78716C] mb-0.5">
                  Charter Version
                </p>
                <p className="font-mono font-medium text-[#1C1917] tabular-nums">
                  {acceptance.charterVersion}
                </p>
              </div>
              <div>
                <p className="font-mono uppercase tracking-wider text-[#78716C] mb-0.5">
                  Accepted Date
                </p>
                <p className="font-mono font-medium text-[#1C1917] tabular-nums">
                  {formatDisplayDate(acceptance.acceptedAt)}
                </p>
              </div>
            </div>

            {aiCert?.pledgeMotto && (
              <p className="mt-5 pt-4 border-t border-[#E2DBD0] text-center font-serif italic text-sm text-[#57534E]">
                “{aiCert.pledgeMotto}”
              </p>
            )}
          </div>
        </div>

        {/* Irrevocable Lock Note */}
        <div className="mt-5 p-3.5 bg-[#F3EFE7] border border-[#E2DBD0] rounded-lg flex items-center gap-2.5 text-xs text-[#44403C] print:hidden">
          <Lock className="w-4 h-4 text-[#57534E] shrink-0" aria-hidden="true" />
          <span>
            This charter acceptance is final and permanently bound to your session record.
          </span>
        </div>

        {/* Group Admission CTA */}
        {charter.inviteUrl && (
          <div className="mt-5 p-5 bg-[#14532D]/5 border border-[#14532D]/25 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
            <div>
              <p className="text-xs font-mono uppercase tracking-wider text-[#14532D] mb-1">
                Group Admission Unlocked
              </p>
              <p className="text-sm font-medium text-[#1C1917]">
                Enter the Telegram group now to join the assembly.
              </p>
            </div>
            <a
              href={charter.inviteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <span>Enter Group</span>
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>
        )}

        {/* Print, Copy Certificate Image, Copy Receipt & Save Controls */}
        <div className="pt-6 mt-6 border-t border-[#E2DBD0] space-y-4 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={isGenerating || isCopyingImage}
                onClick={() => void handleCopyCertificateImage()}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#14532D] hover:bg-[#0F3F22] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                {isCopyingImage ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : copiedMode === 'certificate' ? (
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>
                  {isCopyingImage
                    ? 'Preparing Image...'
                    : copiedMode === 'certificate'
                      ? 'Copied Certificate Image'
                      : 'Copy Certificate Image'}
                </span>
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-[#1C1917] bg-[#EBE6DF] hover:bg-[#DFD8CE] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Print Certificate</span>
              </button>

              <button
                type="button"
                onClick={() => void handleCopyReceiptText()}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-[#1C1917] bg-[#EBE6DF] hover:bg-[#DFD8CE] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                {copiedMode === 'receipt' ? (
                  <Check className="w-3.5 h-3.5 text-[#14532D]" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{copiedMode === 'receipt' ? 'Copied Receipt' : 'Copy Receipt'}</span>
              </button>

              <button
                type="button"
                disabled={isGenerating}
                onClick={() => void handleDownloadCertificateImage()}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-[#1C1917] bg-[#EBE6DF] hover:bg-[#DFD8CE] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Save Certificate</span>
              </button>

              <span className="text-xs font-medium text-[#57534E] px-2 py-2.5 whitespace-nowrap">
                Made by Abdel Rahman Samer
              </span>
            </div>

            <button
              type="button"
              onClick={onReviewRules}
              className="text-xs font-medium text-[#57534E] hover:text-[#1C1917] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
            >
              Review Rules
            </button>
          </div>

          {printStatus && (
            <p role="status" className="text-xs text-[#991B1B]">
              {printStatus}
            </p>
          )}

          {fallbackImageUrl && (
            <div className="p-4 bg-[#F3EFE7] border border-[#E2DBD0] rounded-lg space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium text-[#1C1917]">
                  Direct image clipboard access is restricted in this frame. Right-click (or long-press) the certificate image below and select Copy Image, or save the PNG:
                </p>
                <button
                  type="button"
                  onClick={() => void handleDownloadCertificateImage()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-md whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Download PNG</span>
                </button>
              </div>
              <img
                src={fallbackImageUrl}
                alt={`Rendered admission certificate for ${acceptance.memberName}`}
                className="w-full max-w-lg mx-auto rounded-lg border border-[#C8B89A] shadow-xs"
              />
            </div>
          )}

          {manualCopyText && (
            <div className="p-4 bg-[#F3EFE7] border border-[#E2DBD0] rounded-lg space-y-2">
              <p className="text-xs font-medium text-[#1C1917]">
                Clipboard access is restricted in this browser frame. Select the receipt text below and press Ctrl+C (or Cmd+C) to copy:
              </p>
              <textarea
                ref={manualCopyRef}
                readOnly
                rows={6}
                aria-label="Selectable receipt text"
                value={manualCopyText}
                onClick={(e) => e.currentTarget.select()}
                className="w-full p-3 text-xs font-mono bg-white border border-[#E2DBD0] rounded-md text-[#1C1917] focus:outline-none focus:border-[#14532D]"
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
