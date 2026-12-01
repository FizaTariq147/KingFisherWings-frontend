import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat61Code } from './hblDraftFormat61.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Pin rpm_ref_887 LAW AND JURISDICTION CLAUSE (left of V 298.5 / above H 20).
 * Pin glyphs @7pt; Arimo is wider — wrap inside clip (keep Place and Date intact).
 */
export const FORMAT_61_LAW_CLIP = {
  x: 23,
  topY: 88.5,
  bottomY: 28,
  maxWidth: 268,
  size: 6.2,
  leading: 8.2,
};

/** Pin wording (including pin typos) under the LAW header. */
export const FORMAT_61_LAW_TEXT =
  'The contract evidented by or contented in this bill of lading shall be governmented by the law of United Kingdom and any claim or dispose arising hereunder or in connection herewith shall (without prejudice to the carrier right commence proceeding in any other juridiction) the subject to the jurisdiction of the court of London.';

export function isFormat61LawGlyph(x: number, y: number, text: string): boolean {
  if (x < 20 || x > 300 || y < 25 || y > 95) return false;
  const t = String(text || '').trim();
  if (!t) return false;
  if (/^(LAW AND JURISDICTION|Place and Date|CHENNAI|\(TERMS CONTINUED)/i.test(t)) {
    return false;
  }
  return /evidented|contented|governmented|United Kingdom|juridiction|dispose|herewith|carrier right|court of London/i.test(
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

export function stampHblDraftFormat61LegalClause(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat61Code(face.code)) return;

  const clip = FORMAT_61_LAW_CLIP;
  // Keep LAW header @88.5; wipe body only below it.
  const bodyTop = 79.1;
  wipe(page, clip.x - 1, clip.bottomY - 1, clip.maxWidth + 4, bodyTop - clip.bottomY + 4, frame);

  let size = clip.size;
  let leading = clip.leading;
  let lines = wrapToWidth(fonts.latin, FORMAT_61_LAW_TEXT, size, clip.maxWidth);
  const maxLines = Math.max(1, Math.floor((bodyTop - clip.bottomY) / leading) + 1);
  if (lines.length > maxLines) {
    size = 5.6;
    leading = 7.4;
    lines = wrapToWidth(fonts.latin, FORMAT_61_LAW_TEXT, size, clip.maxWidth);
  }

  let y = bodyTop;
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
