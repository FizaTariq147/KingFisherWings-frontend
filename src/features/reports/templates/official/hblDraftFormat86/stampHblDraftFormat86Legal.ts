import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat86Code } from './hblDraftFormat86.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Pin rpm_ref_1022 mid-right Received legal (above Party-to-contact H 594.5).
 * Pin glyphs ~5pt with OCR/spacing damage; Arimo is wider — restamp wrapped so
 * lines do not bleed past V ~575 into the right margin.
 */
export const FORMAT_86_LEGAL_CLIP = {
  x: 331,
  topY: 671.7,
  /** Stay above Party-to-contact divider H 594.5. */
  bottomY: 598,
  maxWidth: 240,
  size: 4.75,
  leading: 6.5,
};

export const FORMAT_86_LEGAL_TEXT = [
  'Received by the Carrier from the Shipper in apparent good order and condition unless otherwise',
  'indicated herein, the Goods, or the Container(s), or package(s) said to contain the cargo herein',
  'mentioned, to be carried subject to all the terms and conditions appearing on the face and back of this',
  "Bill of Lading by the vessel named herein or any substitute at the Carrier's option and/or other means",
  'of transport, from the Place of Receipt or the Port of Loading to the Port of Discharge or the Place of',
  'Delivery shown here and there to be delivered unto order or assigns. This Bill of Lading duly endorsed',
  'must be surrendered in exchange for the Goods or delivery order. In accepting this Bill of Lading the',
  'Merchant agrees to be bound by all the stipulations, exceptions terms and conditions on the face and',
  "back hereof and of the Carrier's applicable tariff, whether written, typed, stamped or printed, as fully",
  'as if signed by the Merchant, any local custom or privilege to the contrary notwithstanding.',
].join(' ');

export function isFormat86LegalGlyph(x: number, y: number, text: string): boolean {
  if (x < 320 || y < 595 || y > 680) return false;
  const t = String(text || '').trim();
  if (!t) return false;
  if (/^Party to contact/i.test(t)) return false;
  if (/^DUBAI UAE$/i.test(t)) return false;
  if (/^TEL:/i.test(t)) return false;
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

export function stampHblDraftFormat86LegalClause(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat86Code(face.code)) return;

  const clip = FORMAT_86_LEGAL_CLIP;
  const wipeH = clip.topY - clip.bottomY + clip.size + 2;
  wipe(page, clip.x - 1, clip.bottomY - 1, clip.maxWidth + 4, wipeH, frame);

  let size = clip.size;
  let leading = clip.leading;
  let lines = wrapToWidth(fonts.latin, FORMAT_86_LEGAL_TEXT, size, clip.maxWidth);
  const maxLines = Math.max(1, Math.floor((clip.topY - clip.bottomY) / leading) + 1);
  if (lines.length > maxLines) {
    size = 4.4;
    leading = 6.1;
    lines = wrapToWidth(fonts.latin, FORMAT_86_LEGAL_TEXT, size, clip.maxWidth);
  }
  if (lines.length > maxLines) {
    size = 4.1;
    leading = 5.7;
    lines = wrapToWidth(fonts.latin, FORMAT_86_LEGAL_TEXT, size, clip.maxWidth);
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
