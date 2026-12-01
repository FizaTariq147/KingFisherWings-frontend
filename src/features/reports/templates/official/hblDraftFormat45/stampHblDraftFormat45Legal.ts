import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat45Code } from './hblDraftFormat45.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Pin rpm_ref_776 RECEIVED clause (left of V 230.5, between H 93.5 and bottom).
 * Pin glyphs are 7pt; Arimo is wider than Arial so long measured runs bleed past
 * V 230.5 into the middle signature columns — restamp wrapped inside the cell.
 */
export const FORMAT_45_LEGAL_CLIP = {
  x: 21,
  /** First baseline (pin "RECEIVED by the Carrier…"). */
  topY: 83.5,
  /** Keep baselines above outer bottom content (~20.5). */
  bottomY: 22,
  /** Right edge inset from party|signature V 230.5 (keep end ≤ ~228). */
  maxWidth: 206,
  /** Slightly under pin 7pt so Arimo metrics fit the same cell. */
  size: 6.0,
  leading: 8.2,
};

/** Pin RECEIVED block (joined / cleaned measured lines @ size 7). */
export const FORMAT_45_LEGAL_TEXT = [
  'RECEIVED by the Carrier, Goods as specified above in apparent good order and',
  'condition unless otherwise stated, to be transported to such place as agreed,',
  'authorized or permitted herein and subject to all terms and conditions appearing',
  'on the reverse of this Bill of Lading, to which the Merchant agrees by',
  'accepting and/or surrendering this Bill of Lading, not withstanding to any local',
  'privileges & customs.',
].join(' ');

/**
 * Bottom-left RECEIVED cell left of V 230.5 / below H 93.5.
 * Skip every glyph there (word-split + long runs) so Arimo cannot bleed right.
 */
export function isFormat45LegalGlyph(x: number, y: number, text: string): boolean {
  if (x >= 228 || y < 20 || y > 90) return false;
  return Boolean(String(text || '').trim());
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

/**
 * Wipe pin RECEIVED runs and redraw wrapped inside FORMAT_45_LEGAL_CLIP.
 * Runs unbound so catalogue preview also stays inside the cell.
 */
export function stampHblDraftFormat45LegalClause(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat45Code(face.code)) return;

  const clip = FORMAT_45_LEGAL_CLIP;
  const wipeH = clip.topY - clip.bottomY + clip.size + 2;
  wipe(page, clip.x - 1, clip.bottomY - 1, clip.maxWidth + 4, wipeH, frame);

  let size = clip.size;
  let leading = clip.leading;
  let lines = wrapToWidth(fonts.latin, FORMAT_45_LEGAL_TEXT, size, clip.maxWidth);
  const maxLines = Math.floor((clip.topY - clip.bottomY) / leading) + 1;
  if (lines.length > maxLines) {
    size = 5.5;
    leading = 7.2;
    lines = wrapToWidth(fonts.latin, FORMAT_45_LEGAL_TEXT, size, clip.maxWidth);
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
      maxWidth: clip.maxWidth,
    });
    y -= leading;
  }
}
