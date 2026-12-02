import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat75Code } from './hblDraftFormat75.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Pin rpm_ref_962 full-width RECEIVED band (below H 158.5 / above DISBURSEMENTS @94.5).
 * Pin glyphs ~6pt with ~8pt leading — Arimo is wider; restamp wrapped.
 */
export const FORMAT_75_LEGAL_CLIP = {
  x: 23,
  topY: 149.6,
  /** Stay above DISBURSEMENTS @94.5 / H 103.5. */
  bottomY: 106,
  maxWidth: 545,
  size: 5.25,
  leading: 7.5,
};

export const FORMAT_75_LEGAL_TEXT = [
  'RECEIVED by the Carrier from the Shipper in apparent good order and condition the Containers or other packages or units, weight, measure, marks, numbers, quality, quantity, contents and value unknown,',
  'for Carriage subject to all the terms and conditions hereof (INCLUDING THE TERMS AND CONDITIONS ON THE REVERSE HEREOF AND THE TERMS AND CONDITIONS OF THE CARRIERS',
  'APPLICABLE TARIFF) from the Place of Receipt or the Port of Loading, whichever is applicable, to the Port of Discharge or the Place of Delivery, whichever is applicable. If required by the Carrier, this Bill of',
  'Lading duly endorsed must be surrendered in exchange for the Goods or delivery order. In accepting this Bill of Lading the Merchant expressly accepts and agrees to all its terms and conditions,',
  'whether printed, stamped or written, or otherwise incorporated, notwithstanding the non-signing of the Bill of Lading by the Merchant. IN WITNESS WHEREOF the number of original Bills of Lading stated',
  'above all of this tenor and date have been signed, one of which being accomplished the others to stand void.',
].join(' ');

/** Full-width RECEIVED band — skip pin glyphs before restamp. */
export function isFormat75LegalGlyph(x: number, y: number, text: string): boolean {
  if (x < 20 || y < 105 || y > 155) return false;
  const t = String(text || '').trim();
  if (!t) return false;
  if (/^DISBURSEMENTS|^PLACE AND DATE|^For\b/i.test(t)) return false;
  return /RECEIVED by the Carrier|for Carriage subject|APPLICABLE TARIFF|duly endorsed|whether\s*printed|above all of|IN WITNESS|surrendered|Merchant expressly/i.test(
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

export function stampHblDraftFormat75LegalClause(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat75Code(face.code)) return;
  const clip = FORMAT_75_LEGAL_CLIP;
  wipe(page, clip.x - 1, clip.bottomY, clip.maxWidth + 4, clip.topY - clip.bottomY + 4, frame);

  let size = clip.size;
  let lines = wrapToWidth(fonts.latin, FORMAT_75_LEGAL_TEXT, size, clip.maxWidth);
  let leading = clip.leading;
  while (size > 4.25 && lines.length * leading > clip.topY - clip.bottomY + 2) {
    size -= 0.25;
    leading = Math.max(size + 1.5, leading - 0.25);
    lines = wrapToWidth(fonts.latin, FORMAT_75_LEGAL_TEXT, size, clip.maxWidth);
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
