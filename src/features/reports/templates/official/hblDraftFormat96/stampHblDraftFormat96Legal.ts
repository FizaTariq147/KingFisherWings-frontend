import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat96Code } from './hblDraftFormat96.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Pin rpm_ref_1077 left Dispute Resolution Clause (x≥23, below H 190.5 /
 * above Excess Value @108.5 / H 92.5). Pin glyphs ~6pt; Arimo is wider —
 * restamp wrapped strictly left of V 214.5 (do not spill into Exchange Rate).
 */
export const FORMAT_96_LEGAL_CLIP = {
  x: 23,
  topY: 169.6,
  /** Stay above Excess Value box top H 116.5 (pad so clause cannot crowd cell). */
  bottomY: 118,
  /** V 214.5 − 23 − 2 — keep every restamp glyph inside Dispute cell. */
  maxWidth: 188,
  size: 6,
  leading: 7.1,
};

/** Empty Exchange Rate value cell (label @222.7,180.4 kept). */
const EXCHANGE_RATE_WIPE = {
  x: 215,
  y: 118,
  width: 70,
  height: 58,
};

export const FORMAT_96_LEGAL_TEXT = [
  'This Bill of Lading Contract shall be governed by and construed in',
  'accordance with Sri Lankan law and any dispute arising out of or in',
  'connection with this Contract shall be referred to arbitration in',
  'Colombo in accordance with The Arbitration Act No. 11 of 1995 or any',
  'statutory modification or re enactment thereof save to the extent',
  'necessary to give effect to the provisions of this Clause. The',
  'procedure to be followed for arbitration is listed in Cl.22 overleaf',
].join(' ');

/**
 * Left Dispute body + pin Arial spillover into empty Exchange Rate, plus pin
 * Excess Value lines (restamped fitted left of V 214.5). Keep Dispute /
 * Exchange Rate labels only.
 */
export function isFormat96LegalGlyph(x: number, y: number, text: string): boolean {
  const t = String(text || '').trim();
  if (!t) return false;
  if (/^Dispute Resolution Clause$/i.test(t)) return false;
  if (/^Exchange Rate$/i.test(t)) return false;
  // Pin Excess Value (+ spill past V 214) — restamped inside the cell.
  if (/Excess Value|on reverse side/i.test(t) && y >= 90 && y <= 116) return true;
  // Dispute body (left of divider).
  if (x < 214 && y >= 110 && y <= 175) return true;
  // Pin spill into empty Exchange Rate cell (in / extent / The …).
  if (x >= 214 && x < 286 && y >= 118 && y <= 175) return true;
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

export function stampHblDraftFormat96LegalClause(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat96Code(face.code)) return;

  const clip = FORMAT_96_LEGAL_CLIP;
  const wipeH = clip.topY - clip.bottomY + clip.size + 2;
  wipe(page, clip.x - 1, clip.bottomY - 1, clip.maxWidth + 4, wipeH, frame);
  // Clear pin spillover that sat in the empty Exchange Rate value cell.
  wipe(
    page,
    EXCHANGE_RATE_WIPE.x,
    EXCHANGE_RATE_WIPE.y,
    EXCHANGE_RATE_WIPE.width,
    EXCHANGE_RATE_WIPE.height,
    frame,
  );

  const avail = clip.topY - clip.bottomY;
  let size = clip.size;
  let leading = clip.leading;
  let lines = wrapToWidth(fonts.latin, FORMAT_96_LEGAL_TEXT, size, clip.maxWidth);

  // Prefer pin-like 6pt; shrink only until the block fits above Excess Value.
  while (size > 5 && (lines.length - 1) * leading > avail) {
    size -= 0.25;
    leading = Math.max(size + 1.05, 6.1);
    lines = wrapToWidth(fonts.latin, FORMAT_96_LEGAL_TEXT, size, clip.maxWidth);
  }
  if ((lines.length - 1) * leading > avail) {
    size = 5;
    leading = 6.05;
    lines = wrapToWidth(fonts.latin, FORMAT_96_LEGAL_TEXT, size, clip.maxWidth);
  }

  let y = clip.topY;
  for (const line of lines) {
    if (y < clip.bottomY) break;
    // Hard clamp: never paint past V 214.5 into Exchange Rate.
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
