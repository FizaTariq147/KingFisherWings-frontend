import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat88Code } from './hblDraftFormat88.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Pin rpm_ref_1026 bottom-left acceptance / Taken-in-charge / In Witness clause
 * (left of Number of original BL's @444). Pin glyphs ~7–8pt; Arimo is wider —
 * restamp wrapped so lines stay left of V 444.5 and above Cargo insurance @79.5.
 */
export const FORMAT_88_LEGAL_CLIP = {
  x: 62,
  topY: 161.5,
  /** Stay above Cargo insurance @79.5 / H 87.5. */
  bottomY: 90,
  maxWidth: 370,
  size: 5.25,
  leading: 7.2,
};

export const FORMAT_88_LEGAL_TEXT = [
  'The good and instructions are accepted and dealt with subject to the Standard Condition printed overleaf.',
  'Taken in charge in apparent good order and condition, unless otherwise noted herein, at the place of receipt for transport and delivery as mentioned above.',
  'One of these Bills of Lading must be surrendered duly endorsed in exchange for the goods. In Witness whereof the original Bills of Lading all of this tenor and date have been signed in the number stated below, one of which being accomplished the other(s) to be void.',
].join(' ');

export function isFormat88LegalGlyph(x: number, y: number, text: string): boolean {
  if (x < 50 || x > 430 || y < 88 || y > 170) return false;
  const t = String(text || '').trim();
  if (!t) return false;
  if (/^Number of original|^Place and date|^Stamp and Signature|^ZERO|^CHENNAI\s+28/i.test(t)) {
    return false;
  }
  if (/^Cargo insurance|^not covered|^Declaration of Interest|^in timely delivery/i.test(t)) {
    return false;
  }
  return /good and instructions|Taken in charge|surrendered|In Witness|accomplished|Standard Condition|place of receipt|tenor and date/i.test(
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

export function stampHblDraftFormat88LegalClause(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat88Code(face.code)) return;

  const clip = FORMAT_88_LEGAL_CLIP;
  const wipeH = clip.topY - clip.bottomY + clip.size + 2;
  wipe(page, clip.x - 1, clip.bottomY - 1, clip.maxWidth + 4, wipeH, frame);

  let size = clip.size;
  let leading = clip.leading;
  let lines = wrapToWidth(fonts.latin, FORMAT_88_LEGAL_TEXT, size, clip.maxWidth);
  const maxLines = Math.max(1, Math.floor((clip.topY - clip.bottomY) / leading) + 1);
  if (lines.length > maxLines) {
    size = 4.9;
    leading = 6.7;
    lines = wrapToWidth(fonts.latin, FORMAT_88_LEGAL_TEXT, size, clip.maxWidth);
  }
  if (lines.length > maxLines) {
    size = 4.5;
    leading = 6.2;
    lines = wrapToWidth(fonts.latin, FORMAT_88_LEGAL_TEXT, size, clip.maxWidth);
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
