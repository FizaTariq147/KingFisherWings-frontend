import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat66Code } from './hblDraftFormat66.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Pin rpm_ref_916 legal cell (right of V 297, below H 261 / above DATED AT @151.9).
 * Pin glyphs are 6pt @232.6→168.3 with ~8pt leading — Arimo is wider; restamp
 * wrapped inside the cell with leading ≥ fontSize so lines never collapse.
 */
export const FORMAT_66_LEGAL_CLIP = {
  x: 299,
  topY: 232.6,
  /** Keep baselines above DATED AT @151.9 / H 150.5. */
  bottomY: 158,
  maxWidth: 268,
  /** Slightly under pin 6pt so Arimo fits pin line count without stacking. */
  size: 5.25,
  /** Pin consecutive baselines gap ≈ 8.0–8.1. */
  leading: 8,
};

export const FORMAT_66_LEGAL_TEXT = [
  'Received by carrier for shipment by ocean vessel between port of loading and port of discharge and for',
  'arrangement of procurement of pre-carriage from place of receipt and on carriage to place of delivery,',
  'where stated above, the goods as specified above in apparent good order and condition unless',
  'otherwise stated. The goods to be delivered at the above mentioned port of discharge or place of',
  'delivery, whichever is applicable, subject always to the exceptions, limitations, conditions and liberties',
  'set out on reverse side here of, to which the shipper and/or Consignee agree to accepting this Bill of',
  'lading.',
  'IN WITNESS WHEREOF three (3) original Bills of Lading have been signed not otherwise stated',
  'above, one of which being accomplished the others shall be void.',
].join(' ');

/**
 * Right-column Received/Witness band only — band skip so fragmented pin runs
 * cannot double-draw under the restamp (collapse).
 */
export function isFormat66LegalGlyph(x: number, y: number, text: string): boolean {
  if (x < 290 || y < 155 || y > 245) return false;
  const t = String(text || '').trim();
  if (!t) return false;
  if (/^DATED AT$|^BY$|^AS AGENT/i.test(t)) return false;
  if (/^FREIGHT RATES|^SUBJECT TO|^PREPAID$|^COLLECT$/i.test(t)) return false;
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

export function stampHblDraftFormat66LegalClause(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat66Code(face.code)) return;

  const clip = FORMAT_66_LEGAL_CLIP;
  // Wipe full legal cell (right of V 297 only) so leftover pin glyphs cannot
  // stack under Arimo restamp — never nick left FREIGHT RATES column (x < 297).
  const wipeH = clip.topY - clip.bottomY + clip.size + 2;
  wipe(page, clip.x - 1, clip.bottomY - 1, clip.maxWidth + 4, wipeH, frame);

  let size = clip.size;
  let leading = Math.max(clip.leading, size + 1.5);
  let lines = wrapToWidth(fonts.latin, FORMAT_66_LEGAL_TEXT, size, clip.maxWidth);
  const maxLines = Math.max(1, Math.floor((clip.topY - clip.bottomY) / leading) + 1);
  if (lines.length > maxLines) {
    size = 5;
    leading = Math.max(7.5, size + 1.5);
    lines = wrapToWidth(fonts.latin, FORMAT_66_LEGAL_TEXT, size, clip.maxWidth);
  }
  if (lines.length > maxLines) {
    size = 4.75;
    leading = Math.max(7.2, size + 1.5);
    lines = wrapToWidth(fonts.latin, FORMAT_66_LEGAL_TEXT, size, clip.maxWidth);
  }

  let y = clip.topY;
  for (const line of lines) {
    if (y < clip.bottomY) break;
    // Already wrapped — do NOT pass maxWidth (pdf-lib would re-wrap at
    // lineHeight≈fontSize and stack onto the next leading step).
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
