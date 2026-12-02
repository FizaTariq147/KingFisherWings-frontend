import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat92Code } from './hblDraftFormat92.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Pin rpm_ref_1039 right RECEIVED / In WITNESS clause (x≥278, below freight
 * header @184.5 / above Place of Issue @78.5). Pin glyphs ~7pt; Arimo is wider —
 * restamp wrapped so lines stay left of content right (~570) and above BY @49.5.
 */
export const FORMAT_92_LEGAL_CLIP = {
  x: 278,
  topY: 184.5,
  /** Stay above signature org @71.3 / Place of Issue @78.5. */
  bottomY: 88,
  maxWidth: 290,
  size: 5.25,
  leading: 7.2,
};

export const FORMAT_92_LEGAL_TEXT = [
  'RECEIVED by the Carrier the Goods as specified above in apparent good order and condition',
  'unless otherwise stated, to be transported to such place as agreed, authorized or permitted',
  'herein and subject to all the terms and conditions appearing on the front and reverse of this Bill',
  'of Lading to which the Merchant agrees by accepting this Bill of Lading, and local privileges',
  'and customers notwithstanding The particulars given above as stated by the shipper and the',
  'weight. measure, quantity, condition, contents and value of the Goods are unknown to the',
  'Carrier.',
  'In WITNESS whereof one (1) original bill of Lading has been signed if not otherwise stated',
  'above the same being accomplished bill the other(s), if any, to be void. If required by the',
  'Carrier one (1) Original Bill of Lading must be surrendered duly endorsed in exchange for the',
  'Goods or delivery order',
].join(' ');

/** Right RECEIVED band — skip every pin glyph there before restamp. */
export function isFormat92LegalGlyph(x: number, y: number, text: string): boolean {
  if (x < 270 || y < 88 || y > 190) return false;
  const t = String(text || '').trim();
  if (!t) return false;
  if (/^FREIGHT CHARGES|^TO BE|^PREPAID$|^COLLECT$|^TOTAL CHARGES|^PLACE OF ISSUE|^DATE$|^BY$/i.test(t)) {
    return false;
  }
  if (/^\d{1,2}-[A-Z]{3}-\d{2}$/i.test(t)) return false;
  return true;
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
 * Restamp RECEIVED / In WITNESS into the right legal cell (above signature org / BY).
 */
export function stampHblDraftFormat92LegalClause(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat92Code(face.code)) return;

  const clip = FORMAT_92_LEGAL_CLIP;
  const wipeH = clip.topY - clip.bottomY + clip.size + 2;
  wipe(page, clip.x - 1, clip.bottomY - 1, clip.maxWidth + 4, wipeH, frame);

  let size = clip.size;
  let leading = clip.leading;
  let lines = wrapToWidth(fonts.latin, FORMAT_92_LEGAL_TEXT, size, clip.maxWidth);
  const maxLines = Math.max(1, Math.floor((clip.topY - clip.bottomY) / leading) + 1);
  if (lines.length > maxLines) {
    size = Math.max(4.5, size - 0.5);
    leading = Math.max(5.8, leading - 0.8);
    lines = wrapToWidth(fonts.latin, FORMAT_92_LEGAL_TEXT, size, clip.maxWidth);
  }
  if (lines.length > maxLines) {
    size = 4.5;
    leading = 5.8;
    lines = wrapToWidth(fonts.latin, FORMAT_92_LEGAL_TEXT, size, clip.maxWidth);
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
