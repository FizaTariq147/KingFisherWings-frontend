import { type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialMeasuredFace } from '../officialFace.types';
import { FORMAT_122_BLUE } from './stampHblDraftFormat122Chrome';
import { isHblDraftFormat122Code } from './hblDraftFormat122.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const LEGAL_INK = FORMAT_122_BLUE;

/**
 * Bottom-right Received legal (right of V 300, below DESCRIPTION floor H 280 /
 * above Place and date of issue). Vector page-1 — no underlay to fight.
 */
export const FORMAT_122_LEGAL_CLIP = {
  x: 304,
  topY: 255,
  bottomY: 148,
  maxWidth: 266,
  size: 5.25,
  leading: 7,
};

export const FORMAT_122_LEGAL_LINES = [
  'Received by the carrier the Goods as specified above in apparent good order and condition unless otherwise',
  'stated to be transported and delivered as herein provided. All claims for loss, damage or delay will only be',
  'considered if made within the time limits of this Bill of Lading. The shipper, consignee and the holder of this',
  'Bill of Lading hereby agree to be bound by all stipulations, exceptions and conditions stated herein whether',
  'written typed stamped or printed. In witness whereof the number of original Bills of Lading stated above have',
  'been signed, one of which being accomplished the others to be void.',
] as const;

export const FORMAT_122_LEGAL_TEXT = FORMAT_122_LEGAL_LINES.join(' ');

/** Mid-right legal band — skip pin face glyphs if any remain in measured extract. */
export function isFormat122LegalGlyph(x: number, y: number, text: string): boolean {
  if (x < 297 || y < 130 || y > 270) return false;
  const t = String(text || '').trim();
  if (!t) return false;
  if (
    /^Freight|^Place and date|^Signed as Agents|^Authorised|^Agents of the Carrier|^Total$|^Prepaid$|^Collect$/i.test(
      t,
    )
  ) {
    return false;
  }
  return true;
}

function stampFixedLines(
  page: PDFPage,
  fonts: FaceFonts,
  clip: {
    x: number;
    topY: number;
    bottomY: number;
    maxWidth: number;
    size: number;
    leading: number;
  },
  lines: readonly string[],
): void {
  let y = clip.topY;
  for (const line of lines) {
    if (y < clip.bottomY) break;
    let draw = line;
    let drawSize = clip.size;
    while (drawSize > 4.25 && fonts.latin.widthOfTextAtSize(draw, drawSize) > clip.maxWidth) {
      drawSize -= 0.25;
    }
    while (draw.length > 1 && fonts.latin.widthOfTextAtSize(draw, drawSize) > clip.maxWidth) {
      draw = draw.slice(0, -1);
    }
    page.drawText(draw, {
      x: clip.x,
      y,
      size: drawSize,
      font: fonts.latin,
      color: LEGAL_INK,
    });
    y -= clip.leading;
  }
}

/** Stamp Received legal in pin blue on clean vector page-1. */
export function stampHblDraftFormat122LegalClause(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  _frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat122Code(face.code)) return;
  stampFixedLines(page, fonts, FORMAT_122_LEGAL_CLIP, FORMAT_122_LEGAL_LINES);
}
