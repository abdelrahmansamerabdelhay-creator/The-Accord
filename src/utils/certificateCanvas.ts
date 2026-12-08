import type { AcceptanceRecord, AiCertificateData, CharterData } from '../types/charter';
import { formatDisplayDate } from './contractLogic';

export function wrapTextByWidth(
  text: string,
  maxWidth: number,
  measureWidth: (candidate: string) => number,
): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  if (maxWidth <= 0) return [cleaned];

  const words = cleaned.split(' ');
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    const candidate = currentLine ? `${currentLine} ${word}` : word;
    if (measureWidth(candidate) <= maxWidth) {
      currentLine = candidate;
    } else {
      if (currentLine) {
        lines.push(currentLine);
      }
      if (measureWidth(word) <= maxWidth) {
        currentLine = word;
      } else {
        // Split extra-long single token safely
        let chunk = '';
        for (const ch of word) {
          const next = chunk + ch;
          if (measureWidth(next) <= maxWidth || !chunk) {
            chunk = next;
          } else {
            lines.push(chunk);
            chunk = ch;
          }
        }
        currentLine = chunk;
      }
    }
  }

  if (currentLine) {
    lines.push(currentLine);
  }

  return lines;
}

function loadSameOriginImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export interface RenderCertificatePngOptions {
  charter: CharterData;
  acceptance: AcceptanceRecord;
  aiCert: AiCertificateData | null;
  sealImageSrc: string;
}

export interface RenderedCertificatePng {
  blob: Blob;
  dataUrl: string;
}

export async function renderCertificateToPng({
  charter,
  acceptance,
  aiCert,
  sealImageSrc,
}: RenderCertificatePngOptions): Promise<RenderedCertificatePng> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback system fonts if font readiness fails
    }
  }

  const sealImage = await loadSameOriginImage(sealImageSrc);

  const width = 1600;
  const outerPad = 56;
  const innerPad = 48;
  const contentWidth = width - (outerPad + innerPad) * 2 - 96;

  // Measure layout height first using a temporary measurement context
  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d');
  if (!mCtx) {
    throw new Error('Canvas 2D context is not available in this browser.');
  }

  const serifFamily = '"Cormorant Garamond", Georgia, Cambria, "Times New Roman", serif';
  const sansFamily = '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  const monoFamily = '"IBM Plex Mono", ui-monospace, SFMono-Regular, monospace';

  const charterTitleText = charter.title.toUpperCase();
  const certTitleText = aiCert?.certificateTitle || 'Certificate of Parliamentary Admission';
  const honorificText = aiCert?.honorificTitle ? aiCert.honorificTitle.toUpperCase() : '';
  const proclamationText = aiCert?.proclamation || '';
  const memberNoteText = acceptance.memberNote ? `“${acceptance.memberNote}”` : '';
  const pledgeMottoText = aiCert?.pledgeMotto ? `“${aiCert.pledgeMotto}”` : '';

  mCtx.font = `600 20px ${monoFamily}`;
  const charterTitleLines = wrapTextByWidth(charterTitleText, contentWidth, (s) => mCtx.measureText(s).width);

  mCtx.font = `600 54px ${serifFamily}`;
  const certTitleLines = wrapTextByWidth(certTitleText, contentWidth, (s) => mCtx.measureText(s).width);

  mCtx.font = `500 20px ${monoFamily}`;
  const honorificLines = honorificText
    ? wrapTextByWidth(honorificText, contentWidth, (s) => mCtx.measureText(s).width)
    : [];

  mCtx.font = `600 66px ${serifFamily}`;
  const memberNameLines = wrapTextByWidth(acceptance.memberName, contentWidth, (s) => mCtx.measureText(s).width);

  mCtx.font = `400 28px ${sansFamily}`;
  const proclamationLines = proclamationText
    ? wrapTextByWidth(proclamationText, contentWidth - 40, (s) => mCtx.measureText(s).width)
    : [];

  mCtx.font = `italic 500 27px ${serifFamily}`;
  const memberNoteLines = memberNoteText
    ? wrapTextByWidth(memberNoteText, contentWidth - 40, (s) => mCtx.measureText(s).width)
    : [];

  mCtx.font = `italic 500 26px ${serifFamily}`;
  const mottoLines = pledgeMottoText
    ? wrapTextByWidth(pledgeMottoText, contentWidth - 40, (s) => mCtx.measureText(s).width)
    : [];

  // Calculate exact height dynamically so text never overflows or crowds
  let yCursor = outerPad + innerPad + 64;
  yCursor += 120 + 28; // Seal + gap
  yCursor += charterTitleLines.length * 28 + 14;
  yCursor += certTitleLines.length * 64 + 14;
  if (honorificLines.length > 0) {
    yCursor += honorificLines.length * 28 + 12;
  }
  yCursor += 36; // Divider padding
  yCursor += 48; // "THIS CERTIFIES THAT" + spacing
  yCursor += memberNameLines.length * 74 + 20;
  if (proclamationLines.length > 0) {
    yCursor += proclamationLines.length * 42 + 28;
  }
  if (memberNoteLines.length > 0) {
    yCursor += 34 + memberNoteLines.length * 36 + 24;
  }
  yCursor += 44; // Divider before metadata
  yCursor += 96; // 3-column metadata row
  if (mottoLines.length > 0) {
    yCursor += 38 + mottoLines.length * 34 + 16;
  }
  const height = Math.max(1060, yCursor + outerPad + innerPad + 40);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is not available.');
  }

  // Outer parchment surface
  ctx.fillStyle = '#FBF9F5';
  ctx.fillRect(0, 0, width, height);

  // Outer gold-bronze double frame
  drawRoundedRectPath(ctx, outerPad, outerPad, width - outerPad * 2, height - outerPad * 2, 24);
  ctx.fillStyle = '#FBF9F5';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#C8B89A';
  ctx.stroke();

  // Inner white certificate sheet
  const sheetX = outerPad + innerPad;
  const sheetY = outerPad + innerPad;
  const sheetW = width - (outerPad + innerPad) * 2;
  const sheetH = height - (outerPad + innerPad) * 2;
  drawRoundedRectPath(ctx, sheetX, sheetY, sheetW, sheetH, 16);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#E2DBD0';
  ctx.stroke();

  const centerX = width / 2;
  let y = sheetY + 64;

  // Draw emblem seal centered
  const sealSize = 120;
  const sealX = centerX - sealSize / 2;
  const sealY = y;
  ctx.save();
  drawRoundedRectPath(ctx, sealX, sealY, sealSize, sealSize, 22);
  ctx.clip();
  if (sealImage) {
    ctx.drawImage(sealImage, sealX, sealY, sealSize, sealSize);
  } else {
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(sealX, sealY, sealSize, sealSize);
  }
  ctx.restore();
  drawRoundedRectPath(ctx, sealX, sealY, sealSize, sealSize, 22);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#C8B89A';
  ctx.stroke();

  y += sealSize + 40;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';

  // Charter Title
  ctx.font = `600 20px ${monoFamily}`;
  ctx.fillStyle = '#14532D';
  for (const line of charterTitleLines) {
    ctx.fillText(line, centerX, y);
    y += 28;
  }
  y += 10;

  // Certificate Title
  ctx.font = `600 54px ${serifFamily}`;
  ctx.fillStyle = '#1C1917';
  for (const line of certTitleLines) {
    ctx.fillText(line, centerX, y);
    y += 64;
  }

  // Honorific Designation
  if (honorificLines.length > 0) {
    y += 8;
    ctx.font = `500 20px ${monoFamily}`;
    ctx.fillStyle = '#854D0E';
    for (const line of honorificLines) {
      ctx.fillText(line, centerX, y);
      y += 28;
    }
  }

  // Divider 1
  y += 26;
  ctx.beginPath();
  ctx.moveTo(sheetX + 64, y);
  ctx.lineTo(sheetX + sheetW - 64, y);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#E2DBD0';
  ctx.stroke();
  y += 38;

  // "THIS CERTIFIES THAT"
  ctx.font = `500 18px ${monoFamily}`;
  ctx.fillStyle = '#78716C';
  ctx.fillText('THIS CERTIFIES THAT', centerX, y);
  y += 34;

  // Member Name
  ctx.font = `600 66px ${serifFamily}`;
  ctx.fillStyle = '#14532D';
  for (const line of memberNameLines) {
    ctx.fillText(line, centerX, y);
    y += 74;
  }

  // Proclamation
  if (proclamationLines.length > 0) {
    y += 18;
    ctx.font = `400 28px ${sansFamily}`;
    ctx.fillStyle = '#292524';
    for (const line of proclamationLines) {
      ctx.fillText(line, centerX, y);
      y += 42;
    }
  }

  // Declared Work Contribution
  if (memberNoteLines.length > 0) {
    y += 26;
    ctx.font = `500 17px ${monoFamily}`;
    ctx.fillStyle = '#78716C';
    ctx.fillText('DECLARED WORK CONTRIBUTION', centerX, y);
    y += 28;
    ctx.font = `italic 500 27px ${serifFamily}`;
    ctx.fillStyle = '#44403C';
    for (const line of memberNoteLines) {
      ctx.fillText(line, centerX, y);
      y += 36;
    }
  }

  // Divider 2
  y += 32;
  ctx.beginPath();
  ctx.moveTo(sheetX + 64, y);
  ctx.lineTo(sheetX + sheetW - 64, y);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#E2DBD0';
  ctx.stroke();
  y += 34;

  // 3-column Metadata Row
  const colWidth = (sheetW - 128) / 3;
  const metaStartX = sheetX + 64;
  const cols = [
    { label: 'RECEIPT CODE', value: acceptance.receiptCode },
    { label: 'CHARTER VERSION', value: acceptance.charterVersion },
    { label: 'ACCEPTED DATE', value: formatDisplayDate(acceptance.acceptedAt) },
  ];

  ctx.textAlign = 'left';
  cols.forEach((col, index) => {
    const colX = metaStartX + index * colWidth;
    ctx.font = `500 17px ${monoFamily}`;
    ctx.fillStyle = '#78716C';
    ctx.fillText(col.label, colX, y);
    ctx.font = `600 22px ${monoFamily}`;
    ctx.fillStyle = '#1C1917';
    ctx.fillText(col.value, colX, y + 28);
  });

  y += 82;

  // Pledge Motto
  if (mottoLines.length > 0) {
    ctx.beginPath();
    ctx.moveTo(sheetX + 64, y);
    ctx.lineTo(sheetX + sheetW - 64, y);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#E2DBD0';
    ctx.stroke();
    y += 28;

    ctx.textAlign = 'center';
    ctx.font = `italic 500 26px ${serifFamily}`;
    ctx.fillStyle = '#57534E';
    for (const line of mottoLines) {
      ctx.fillText(line, centerX, y);
      y += 34;
    }
  }

  const dataUrl = canvas.toDataURL('image/png');
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) {
        resolve(result);
      } else {
        reject(new Error('Failed to encode certificate PNG image.'));
      }
    }, 'image/png');
  });

  return { blob, dataUrl };
}
