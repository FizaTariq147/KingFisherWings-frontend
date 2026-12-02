import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat99Code } from './hblDraftFormat99.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Left Jurisdiction and Law Clause body (x≥24, below label @98.5 / above H 20).
 * Pin Arial can spill past V 298.5 — wipe + restamp left of divider.
 */
export const FORMAT_99_LAW_CLIP = {
  x: 24,
  topY: 85.5,
  /** Stay above outer floor; leave room under last pin line @66.8. */
  bottomY: 28,
  /** V 298.5 − 24 − 4. */
  maxWidth: 268,
  size: 5.5,
  leading: 8.5,
};

/** Pin rpm_ref_1081 wording (incl. pin typo "contact" for contract). */
export const FORMAT_99_LAW_TEXT = [
  'The contact by contained in this Bill of Lading is governed by Singapore Laws and any',
  'claim or dispute arising hereunder or in connection herewith shall be determined by the',
  'courts in Singapore and no other courts.',
].join(' ');

/**
 * Skip pin Jurisdiction body (left of V 298.5). Keep label / Freight / For / Authorised.
 */
export function isFormat99LegalGlyph(x: number, y: number, text: string): boolean {
  const t = String(text || '').trim();
  if (!t) return false;
  if (/^Jurisdiction and Law Clause$/i.test(t)) return false;
  if (/^Freight|^Exchange|^Number of Original|^Place and Date|^FREIGHT PREPAID$/i.test(t)) {
    return false;
  }
  if (/^For\s+/i.test(t) && x >= 300) return false;
  if (/^Authorised Signatory$/i.test(t)) return false;
  // Jurisdiction body (left of divider).
  if (x < 298 && y >= 28 && y <= 92) return true;
  // Pin LAW spill past V 298.5 into right band — skip orphans only; do NOT
  // white-wipe the For / Authorised band (Format-97 Place/Signed bug).
  if (
    x >= 298 &&
    x < 420 &&
    y >= 28 &&
    y <= 92 &&
    !/^(For\s+|Authorised Signatory)/i.test(t) &&
    !/^\d{1,2}-[A-Z]{3}-\d{2}$/i.test(t)
  ) {
    return true;
  }
  return false;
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

function stampClip(
  page: PDFPage,
  fonts: FaceFonts,
  frame: PageFrame | null | undefined,
  clip: {
    x: number;
    topY: number;
    bottomY: number;
    maxWidth: number;
    size: number;
    leading: number;
  },
  text: string,
): void {
  const wipeH = clip.topY - clip.bottomY + clip.size + 2;
  wipe(page, clip.x - 1, clip.bottomY - 1, clip.maxWidth + 4, wipeH, frame);

  const avail = clip.topY - clip.bottomY;
  let size = clip.size;
  let leading = clip.leading;
  let lines = wrapToWidth(fonts.latin, text, size, clip.maxWidth);

  while (size > 4.5 && (lines.length - 1) * leading > avail) {
    size -= 0.25;
    leading = Math.max(size + 1.05, 5.5);
    lines = wrapToWidth(fonts.latin, text, size, clip.maxWidth);
  }
  if ((lines.length - 1) * leading > avail) {
    size = 4.5;
    leading = 5.5;
    lines = wrapToWidth(fonts.latin, text, size, clip.maxWidth);
  }

  let y = clip.topY;
  for (const line of lines) {
    if (y < clip.bottomY) break;
    let printable = line;
    while (
      printable.length > 1 &&
      fonts.latin.widthOfTextAtSize(printable, size) > clip.maxWidth
    ) {
      printable = printable.slice(0, -1);
    }
    page.drawText(printable, {
      x: clip.x,
      y,
      size,
      font: fonts.latin,
      color: INK,
    });
    y -= leading;
  }
}

/** Pin Jurisdiction label + For / Authorised — restamp after legal so nothing nicks them. */
const LAW_LABEL = { x: 107.2, y: 98.5, size: 8, maxW: 180 };
const AUTHORISED = { x: 466.4, y: 22.4, size: 8, maxW: 120 };

function putLabel(
  page: PDFPage,
  fonts: FaceFonts,
  frame: PageFrame | null | undefined,
  slot: { x: number; y: number; size: number; maxW: number },
  text: string,
): void {
  const cleaned = String(text || '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return;
  wipe(page, slot.x - 1, slot.y - 1, slot.maxW + 2, slot.size + 3, frame);
  let size = slot.size;
  let draw = cleaned.slice(0, 64);
  while (size > 6 && fonts.latin.widthOfTextAtSize(draw, size) > slot.maxW) {
    size -= 0.25;
  }
  while (draw.length > 1 && fonts.latin.widthOfTextAtSize(draw, size) > slot.maxW) {
    draw = draw.slice(0, -1);
  }
  page.drawText(draw, {
    x: slot.x,
    y: slot.y,
    size,
    font: fonts.latin,
    color: INK,
  });
}

/**
 * Restamp Jurisdiction label + Authorised after legal wrap (For org is branding
 * signatureBy — do not invent pin "For NAUKA…").
 */
export function stampHblDraftFormat99IssueFooter(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat99Code(face.code)) return;
  putLabel(page, fonts, frame, LAW_LABEL, 'Jurisdiction and Law Clause');
  putLabel(page, fonts, frame, AUTHORISED, 'Authorised Signatory');
}

export function stampHblDraftFormat99LegalClause(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat99Code(face.code)) return;

  // Do NOT white-wipe x≥298 y 20–100 — that would cut For / Authorised.
  // Pin LAW spill glyphs are skipped via isFormat99LegalGlyph instead.
  stampClip(page, fonts, frame, FORMAT_99_LAW_CLIP, FORMAT_99_LAW_TEXT);
  stampHblDraftFormat99IssueFooter(page, fonts, face, frame);
}
