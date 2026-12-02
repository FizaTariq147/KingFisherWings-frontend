import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat85Code } from './hblDraftFormat85.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Pin rpm_ref_1020 RECEIVED legal (right of freight, above DECLARED CARGO H 119.5).
 * Pin glyphs ~5pt; Arimo is wider — restamp wrapped so lines do not bleed past
 * V ~572 into the Original B/L chip.
 */
export const FORMAT_85_LEGAL_CLIP = {
  x: 326,
  topY: 203.7,
  bottomY: 150,
  maxWidth: 240,
  size: 4.75,
  leading: 6.7,
};

export const FORMAT_85_LEGAL_TEXT = [
  'RECEIVED by the Carrier in external apparent good order and condition unless otherwise herein stated the',
  'number or quantity of containers, packages or other customary freight units to be transported from and to such',
  'place as agreed, authorized or permitted herein and subject to all the terms and conditions appearing on the',
  'front and reverse of this Bill of Lading either written, printed or stamped or otherwise incorporated by which the',
  'Merchant agrees to be bound in accepting this Bill of Lading. The particulars given above as stated by the',
  'Merchant and the weight, measure, quantity, marks, condition, contents and value of the Goods considered',
  'unknown by the Carrier. In witness whereof the number of original Bills of Lading stated on this side have been',
  'signed and wherever one original Bill of Lading has been surrendered any others shall be void.',
].join(' ');

export function isFormat85LegalGlyph(x: number, y: number, text: string): boolean {
  if (x < 320 || y < 145 || y > 210) return false;
  const t = String(text || '').trim();
  if (!t) return false;
  if (/^\(24\)|\(25\)|\(26\)|\(27\)/i.test(t)) return false;
  if (/^DECLARED CARGO|^NUMBER OF ORIGINAL|^PLACE AND DATE|^SIGNED AND ISSUED/i.test(t)) {
    return false;
  }
  if (/^1\(ONE\)$/i.test(t)) return false;
  if (/^CHENNAI\s+\d/i.test(t)) return false;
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

export function stampHblDraftFormat85LegalClause(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat85Code(face.code)) return;

  const clip = FORMAT_85_LEGAL_CLIP;
  const wipeH = clip.topY - clip.bottomY + clip.size + 2;
  wipe(page, clip.x - 1, clip.bottomY - 1, clip.maxWidth + 4, wipeH, frame);

  let size = clip.size;
  let leading = clip.leading;
  let lines = wrapToWidth(fonts.latin, FORMAT_85_LEGAL_TEXT, size, clip.maxWidth);
  const maxLines = Math.max(1, Math.floor((clip.topY - clip.bottomY) / leading) + 1);
  if (lines.length > maxLines) {
    size = 4.4;
    leading = 6.2;
    lines = wrapToWidth(fonts.latin, FORMAT_85_LEGAL_TEXT, size, clip.maxWidth);
  }
  if (lines.length > maxLines) {
    size = 4.1;
    leading = 5.8;
    lines = wrapToWidth(fonts.latin, FORMAT_85_LEGAL_TEXT, size, clip.maxWidth);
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
