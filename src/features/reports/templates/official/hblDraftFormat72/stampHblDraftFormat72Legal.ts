import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat72Code } from './hblDraftFormat72.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Pin rpm_ref_943 right RECEIVED FOR SHIPMENT (x≥305, below H 159.5 / above BY @53.5).
 * Pin glyphs ~6.5pt with ~8.7pt leading — Arimo is wider; restamp wrapped.
 */
export const FORMAT_72_LEGAL_CLIP = {
  x: 305,
  topY: 152.1,
  /** Stay above BY @53.5 / H 49. */
  bottomY: 56,
  maxWidth: 262,
  size: 5.5,
  leading: 8,
};

export const FORMAT_72_LEGAL_TEXT = [
  'RECEIVED FOR SHIPMENT from the MERCHANT in apparent good order and condition',
  'unless otherwise stated herein, the GOODS mentioned above to be transported as provided',
  'herein, by any mode of transport for all or any part of the Carriage, SUBJECT TO ALL THE',
  "TERMS AND CONDITIONS appearing on the face and back hereof and in the CARRIER'S",
  'applicable Tariff, to which the Merchant agrees by accepting this BILL OF LADING.',
  'Where applicable law requires and not otherwise, one original Bill OF LADING must be',
  'surrendered, duly endorsed, in exchange for the GOODS or CONTAINER(S) or other',
  "PACKAGE(S), the others to stand void. If a 'Non-Negotiable' BILL OF LADING is issued,",
  'neither an original nor a copy need be surrendered in exchange for delivery unless',
].join(' ');

/** Right RECEIVED band — skip pin glyphs before restamp. */
export function isFormat72LegalGlyph(x: number, y: number, text: string): boolean {
  if (x < 300 || y < 55 || y > 160) return false;
  const t = String(text || '').trim();
  if (!t) return false;
  if (/^BY$|^AS CARRIER|^DATE$/i.test(t)) return false;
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

export function stampHblDraftFormat72LegalClause(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat72Code(face.code)) return;
  const clip = FORMAT_72_LEGAL_CLIP;
  wipe(page, clip.x - 1, clip.bottomY, clip.maxWidth + 4, clip.topY - clip.bottomY + 4, frame);

  let size = clip.size;
  let lines = wrapToWidth(fonts.latin, FORMAT_72_LEGAL_TEXT, size, clip.maxWidth);
  let leading = clip.leading;
  while (size > 4.5 && lines.length * leading > clip.topY - clip.bottomY + 2) {
    size -= 0.25;
    leading = Math.max(size + 1.75, leading - 0.25);
    lines = wrapToWidth(fonts.latin, FORMAT_72_LEGAL_TEXT, size, clip.maxWidth);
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
