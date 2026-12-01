import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat42Code } from './hblDraftFormat42.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Pin rpm_ref_745 legal cell (right of V 299.5, below H 182.5, above bottom).
 * Pin glyphs are 8pt; Arimo is wider than Arial, so restamp wrapped inside the
 * cell so nothing bleeds past content right (~575) into neighbouring cells.
 */
export const FORMAT_42_LEGAL_CLIP = {
  x: 302,
  /** First baseline (pin "Received by the carrier…"). */
  topY: 173.4,
  /** Keep baselines above bottom content (~63). */
  bottomY: 60,
  /** Right edge inset from content right 575. */
  maxWidth: 268,
  /** Slightly under pin 8pt so Arimo metrics fit the same cell. */
  size: 7,
  leading: 9.2,
};

/** Pin legal block (joined measured lines @ size 8). */
export const FORMAT_42_LEGAL_TEXT = [
  'Received by the carrier the goods as specified above in apparent good order and condition unless otherwise stated, to be transported to such place as agreed, authorized or permitted here in and subject to all the terms and conditions appearing on the front and reverse of this Bill of Lading to which the Merchant agrees by accepting this Bill of Lading, any local privileges and customs notwithstanding.',
  'The particulars given above as stated by the Shipper and the weight, measure, quantity, condition, contents and value of the Goods are unknown to the Carrier.',
  'In Witness whereof one (1) original Bill of Lading has be unsigned if not otherwise stated above, the same being accomplished the other(s), if any, to be void. If required by the Carrier one (1) original Bill of Lading must be surrendered duly endorsed in exchange for the Goods or Delivery Order.',
].join(' ');

/** Pin legal cell is right of V 299.5 — skip every glyph there (word-split runs). */
export function isFormat42LegalGlyph(x: number, y: number, text: string): boolean {
  if (x < 300 || y < 58 || y > 180) return false;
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
 * Wipe pin legal runs and redraw wrapped inside FORMAT_42_LEGAL_CLIP.
 * Runs unbound so catalogue preview also stays inside the cell.
 */
export function stampHblDraftFormat42LegalClause(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat42Code(face.code)) return;

  const clip = FORMAT_42_LEGAL_CLIP;
  const wipeH = clip.topY - clip.bottomY + clip.size + 2;
  wipe(page, clip.x - 1, clip.bottomY - 1, clip.maxWidth + 4, wipeH, frame);

  let size = clip.size;
  let leading = clip.leading;
  let lines = wrapToWidth(fonts.latin, FORMAT_42_LEGAL_TEXT, size, clip.maxWidth);
  const maxLines = Math.floor((clip.topY - clip.bottomY) / leading) + 1;
  if (lines.length > maxLines) {
    size = 6.2;
    leading = 8.2;
    lines = wrapToWidth(fonts.latin, FORMAT_42_LEGAL_TEXT, size, clip.maxWidth);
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
