import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { FG_HBL_FORMAT_1_CODE } from './fgHblFormat1.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

function printable(text: string): string {
  return String(text || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function wrapTextToWidth(
  font: PDFFont,
  text: string,
  size: number,
  maxWidth: number,
  maxLines: number,
): string[] {
  const cleaned = printable(text);
  if (!cleaned) return [];
  if (maxLines < 2 || font.widthOfTextAtSize(cleaned, size) <= maxWidth) {
    return [cleaned];
  }
  const words = cleaned.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  let i = 0;
  while (i < words.length) {
    const word = words[i]!;
    const next = current ? `${current} ${word}` : word;
    if (current && font.widthOfTextAtSize(next, size) > maxWidth) {
      lines.push(current);
      current = '';
      if (lines.length >= maxLines - 1) {
        lines.push(words.slice(i).join(' '));
        return lines.slice(0, maxLines);
      }
      continue;
    }
    current = next;
    i += 1;
  }
  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}

function wipe(
  page: PDFPage,
  x: number,
  y: number,
  width: number,
  height: number,
  frame?: PageFrame | null,
): void {
  let wx = Math.max(0, x);
  let wy = Math.max(0, y);
  let ww = Math.max(1, width);
  let wh = Math.max(1, height);
  if (frame) {
    wx = Math.max(frame.left, wx);
    wy = Math.max(frame.bottom, wy);
    const right = Math.min(frame.right, wx + ww);
    const top = Math.min(frame.top, wy + wh);
    ww = Math.max(1, right - wx);
    wh = Math.max(1, top - wy);
  }
  page.drawRectangle({
    x: wx,
    y: wy,
    width: ww,
    height: wh,
    color: rgb(1, 1, 1),
    borderWidth: 0,
  });
}

function officialCompanyName(name: string | undefined): string {
  return printable(String(name || '')).slice(0, 48);
}

/**
 * FG_HBL_FORMAT_1 House Air Waybill: replace pin routing + cargo sample values
 * with live air fields. Signature issuer always follows org when branded;
 * cargo/party swaps require entityBound. Guarded to FORMAT_1 only.
 */
export function stampFgHblFormat1BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  facePage: OfficialMeasuredFace['pages'][number],
  face: Pick<OfficialMeasuredFace, 'code'>,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!/^FG_HBL_FORMAT_1$/i.test(face.code)) return;
  void FG_HBL_FORMAT_1_CODE;

  const replaceAt = (
    sampleRe: RegExp,
    live: string | undefined,
    opts?: {
      width?: number;
      lines?: string[];
      wipeH?: number;
      yMin?: number;
      yMax?: number;
      xMax?: number;
    },
  ) => {
    const run = facePage.texts.find((t) => {
      if (!sampleRe.test(String(t[0] || ''))) return false;
      const y = t[2] || 0;
      const x = t[1] || 0;
      if (opts?.yMin != null && y < opts.yMin) return false;
      if (opts?.yMax != null && y > opts.yMax) return false;
      if (opts?.xMax != null && x > opts.xMax) return false;
      return true;
    });
    if (!run) return;
    const x = run[1] || 0;
    const y = run[2] || 0;
    const size = run[3] || 8;
    const lines = (opts?.lines || [live || ''])
      .map((l) => String(l || '').trim())
      .filter(Boolean);
    const width = opts?.width ?? Math.max(60, String(run[0] || '').length * size * 0.55 + 12);
    const wipeH = opts?.wipeH ?? size + 2 + Math.max(0, lines.length - 1) * (size + 2);
    wipe(page, Math.max(0, x - 1), y - Math.max(0, wipeH - size - 1), width, wipeH, frame);
    lines.slice(0, 4).forEach((line, index) => {
      const text = printable(line).slice(0, 90);
      if (!text) return;
      page.drawText(text, {
        x,
        y: y - index * (size + 2),
        size: Math.max(4, Math.min(size, 18)),
        font: fonts.latin,
        color: INK,
      });
    });
  };

  const wipeSample = (
    sampleRe: RegExp,
    padW = 8,
    padH = 2,
    opts?: { yMin?: number; yMax?: number; xMax?: number },
  ) => {
    for (const run of facePage.texts) {
      if (!sampleRe.test(String(run[0] || ''))) continue;
      const y = run[2] || 0;
      const x = run[1] || 0;
      if (opts?.yMin != null && y < opts.yMin) continue;
      if (opts?.yMax != null && y > opts.yMax) continue;
      if (opts?.xMax != null && x > opts.xMax) continue;
      const size = run[3] || 8;
      const width = Math.max(40, String(run[0] || '').length * size * 0.55 + padW);
      wipe(
        page,
        Math.max(0, x - 1),
        y - 1,
        width,
        size + padH,
        frame,
      );
    }
  };

  // Org-branded output: replace pin signature issuer (allowed chrome difference).
  const issuer = officialCompanyName(data.companyName);
  if (issuer) {
    replaceAt(/CHENNAI FREIGHT FORWARDING/i, issuer.slice(0, 40), {
      width: 200,
      yMin: 100,
      yMax: 140,
    });
    replaceAt(/^SHANMUGAM$/i, issuer.slice(0, 28), {
      width: 120,
      yMin: 55,
      yMax: 80,
    });
  }

  if (!data.entityBound) return;

  // Clear pin demo cargo / charge tokens when live job is bound.
  wipeSample(/AS ARRANGED/i, 10, 3);
  wipeSample(/^N\.V\.D\.?$/i);
  wipeSample(/^AS PER INV$/i);
  wipeSample(/^NIL$/i);
  wipeSample(/^INR$/i);
  wipeSample(/^NIL MARKS$/i);
  wipeSample(/ALL DESTINATION CHARGES/i, 12, 3);
  wipeSample(/^FREIGHT PREPAID$/i, 10, 3);
  wipeSample(/STC:\s*VALVE|VALVE MATERIALS/i, 12, 3);
  wipeSample(/CHENNAI\s*\(EX MADRAS\)/i, 12, 3);
  wipeSample(/JEBEL ALI/i, 12, 3);
  wipeSample(/EVERGREEN MARINE/i, 12, 3);
  // Routing "by first Carrier" only — keep title-band "Issued by CMA CGM".
  wipeSample(/^CMA CGM$/i, 10, 3, { yMin: 500, yMax: 540, xMax: 120 });
  wipeSample(/TOTAL\s*:\s*\(\s*125\s*\)/i, 12, 3);
  wipeSample(/^125$/i);
  wipeSample(/^18,?000\.00$/i);
  wipeSample(/^24\.00$/i);
  wipeSample(/MBL\|INMAA|MBL-COPY|COPY87667888|MBLCOPY/i, 10, 3);

  const docNo = values.hawbNo || values.hblNo || '';
  const safeDoc =
    docNo && !/^JB/i.test(docNo) && !/\bJOB\b/i.test(docNo) ? docNo.slice(0, 28) : '';
  if (safeDoc) {
    replaceAt(/MBL-COPY|COPY87667888|MBLCOPY/i, safeDoc, { width: 160, yMin: 800 });
    replaceAt(/MBL\|INMAA/i, safeDoc, { width: 180, yMin: 800 });
  }
  if (values.departure) {
    replaceAt(/CHENNAI\s*\(EX MADRAS\)/i, values.departure, {
      width: 220,
      yMin: 520,
      yMax: 560,
    });
  }
  if (values.destination) {
    replaceAt(/JEBEL ALI/i, values.destination, { width: 220, yMin: 480, yMax: 520 });
  }
  if (values.byCarrier || values.carrier) {
    replaceAt(/^CMA CGM$/i, (values.byCarrier || values.carrier).slice(0, 24), {
      width: 120,
      yMin: 500,
      yMax: 540,
      xMax: 120,
    });
  }
  if (values.flightDate) {
    replaceAt(/EVERGREEN MARINE/i, values.flightDate.slice(0, 32), {
      width: 160,
      yMin: 480,
      yMax: 520,
    });
  }
  if (values.pieces) {
    replaceAt(/^125$/i, values.pieces, { width: 40, yMin: 390, yMax: 420, xMax: 60 });
  }
  if (values.grossWeight) {
    replaceAt(/^18,?000\.00$/i, values.grossWeight, {
      width: 70,
      yMin: 390,
      yMax: 420,
    });
  }
  if (values.chargeableWeight) {
    replaceAt(/^24\.00$/i, values.chargeableWeight, {
      width: 50,
      yMin: 390,
      yMax: 420,
    });
  }
  if (values.packagesLine || values.pieces) {
    replaceAt(
      /TOTAL\s*:\s*\(\s*125\s*\)/i,
      values.packagesLine || `TOTAL : (${values.pieces}) PACKAGES ONLY`,
      { width: 200, yMin: 430, yMax: 470 },
    );
  }
  if (values.currency) {
    replaceAt(/^INR$/i, values.currency.slice(0, 6), {
      width: 36,
      yMin: 500,
      yMax: 540,
    });
  }
  if (values.declaredCarriage) {
    replaceAt(/^N\.V\.D\.?$/i, values.declaredCarriage.slice(0, 16), { width: 50 });
  }
  if (values.declaredCustoms) {
    replaceAt(/^AS PER INV$/i, values.declaredCustoms.slice(0, 16), { width: 60 });
  }
  if (values.insurance) {
    replaceAt(/^NIL$/i, values.insurance.slice(0, 12), {
      width: 40,
      yMin: 480,
      yMax: 520,
    });
  }
  if (values.prepaidMark) {
    replaceAt(/^FREIGHT PREPAID$/i, values.prepaidMark.slice(0, 24), {
      width: 120,
      yMin: 530,
      yMax: 570,
    });
  }
  if (values.nature) {
    const natureLines = wrapTextToWidth(
      fonts.latin,
      values.nature.replace(/\s+/g, ' ').trim(),
      7,
      200,
      3,
    );
    replaceAt(/STC:\s*VALVE|VALVE MATERIALS|ALL DESTINATION CHARGES/i, natureLines[0], {
      lines: natureLines,
      width: 210,
      wipeH: 7 + 2 + Math.max(0, natureLines.length - 1) * 9 + 4,
      yMin: 360,
      yMax: 430,
    });
  }
}
