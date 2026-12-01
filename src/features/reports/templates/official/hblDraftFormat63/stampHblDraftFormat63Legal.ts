import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat63Code } from './hblDraftFormat63.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Pin rpm_ref_895 NAFL legal (right of V 310.5 / above Place and Date H 96.5).
 * Pin runs are fragmented; Arimo overflows — restamp wrapped.
 */
export const FORMAT_63_LEGAL_CLIP = {
  x: 313,
  topY: 150.6,
  bottomY: 100,
  maxWidth: 255,
  size: 5.5,
  leading: 7.5,
};

export const FORMAT_63_LEGAL_TEXT =
  "'The goods and instructions are accepted and carried out subject to the NAFL Standard Conditions Printed overleaf. Taken in charge in apparent good order and condition, Unless otherwise noted herein, at the place of receipt for transport and delivery as mentioned above. One of these _____ Bills of Lading must be surrendered duly endorsed in exchange for the goods, in Witness whereof the original Multimodal Transport Bills of Lading and all of this tenor and date have been signed. in the number stated below, one which being accomplished the other(s) to be void'";

export function isFormat63LegalGlyph(x: number, y: number, text: string): boolean {
  if (x < 300 || y < 98 || y > 155) return false;
  const t = String(text || '').trim();
  if (!t) return false;
  if (/^(PLACE AND DATE|As Agents|CMA CGM|DRAFT|NON-NEGOTIABLE|PREPAID|COLLECT|CHARGES)/i.test(t)) {
    return false;
  }
  return /NAFL|Taken in charge|surrendered|Witness|void|goods and instructions|Conditions Printed/i.test(
    t,
  ) || (x >= 310 && y >= 100 && y <= 152);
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

export function stampHblDraftFormat63LegalClause(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat63Code(face.code)) return;

  const clip = FORMAT_63_LEGAL_CLIP;
  wipe(page, clip.x - 1, clip.bottomY - 1, clip.maxWidth + 4, clip.topY - clip.bottomY + 6, frame);

  let size = clip.size;
  let leading = clip.leading;
  let lines = wrapToWidth(fonts.latin, FORMAT_63_LEGAL_TEXT, size, clip.maxWidth);
  const maxLines = Math.max(1, Math.floor((clip.topY - clip.bottomY) / leading) + 1);
  if (lines.length > maxLines) {
    size = 5;
    leading = 6.8;
    lines = wrapToWidth(fonts.latin, FORMAT_63_LEGAL_TEXT, size, clip.maxWidth);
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
