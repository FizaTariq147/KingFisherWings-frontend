import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat87Code } from './hblDraftFormat87.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Pin rpm_ref_1025 mid-right "In witness whereof…" (above By: / Place and Date).
 * Pin glyphs ~7pt; Arimo is wider — restamp wrapped so lines stay left of ~575
 * and above H 104.5 / By label.
 */
export const FORMAT_87_LEGAL_CLIP = {
  x: 303,
  topY: 136.5,
  /** Stay above H 104.5 / By: @74.5. */
  bottomY: 106,
  maxWidth: 265,
  size: 5.25,
  leading: 7.2,
};

export const FORMAT_87_LEGAL_TEXT = [
  'In witness whereof one (1) Original B/L has been signed if not otherwise stated above',
  'the same being accomplished the other(s). If any to be void. If required by the Carrier',
  'one (1) original B/L must be surrendered duly endorsed in exchanged for the Goods or',
  'delivery order.',
].join(' ');

export function isFormat87LegalGlyph(x: number, y: number, text: string): boolean {
  if (x < 300 || y < 100 || y > 145) return false;
  const t = String(text || '').trim();
  if (!t) return false;
  if (/^By:?$/i.test(t)) return false;
  if (/^Place and Date|^No\.?\s*of Original/i.test(t)) return false;
  if (/^CHARGES$|^PREPAID$|^COLLECT$/i.test(t)) return false;
  return /witness|accomplished|surrendered|delivery order|Carrier|Original B\/L|void/i.test(
    t,
  );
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

function wrapToWidth(
  font: PDFFont,
  text: string,
  size: number,
  maxWidth: number,
): string[] {
  const words = String(text || '')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
  if (!words.length) return [];
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (current && font.widthOfTextAtSize(next, size) > maxWidth) {
      lines.push(current);
      current = word;
      continue;
    }
    current = next;
  }
  if (current) lines.push(current);
  return lines;
}

export function stampHblDraftFormat87LegalClause(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat87Code(face.code)) return;

  const clip = FORMAT_87_LEGAL_CLIP;
  const wipeH = clip.topY - clip.bottomY + clip.size + 2;
  wipe(page, clip.x - 1, clip.bottomY - 1, clip.maxWidth + 4, wipeH, frame);

  let size = clip.size;
  let leading = clip.leading;
  let lines = wrapToWidth(fonts.latin, FORMAT_87_LEGAL_TEXT, size, clip.maxWidth);
  const maxLines = Math.max(1, Math.floor((clip.topY - clip.bottomY) / leading) + 1);
  if (lines.length > maxLines) {
    size = 4.9;
    leading = 6.7;
    lines = wrapToWidth(fonts.latin, FORMAT_87_LEGAL_TEXT, size, clip.maxWidth);
  }
  if (lines.length > maxLines) {
    size = 4.5;
    leading = 6.2;
    lines = wrapToWidth(fonts.latin, FORMAT_87_LEGAL_TEXT, size, clip.maxWidth);
  }

  let y = clip.topY;
  for (const line of lines) {
    if (y < clip.bottomY) break;
    page.drawText(line, {
      x: clip.x,
      y,
      size,
      font: fonts.latin,
      color: INK,
    });
    y -= leading;
  }
}
