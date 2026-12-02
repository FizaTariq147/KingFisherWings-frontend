import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat117Code } from './hblDraftFormat117.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Mid-right Received / WITNESS legal (right of V 299.5, below logo bottom ~665 /
 * above routing H 571.5). Pin glyphs ~6pt; Arimo is wider — prefer pin line
 * breaks, shrink/clamp into the cell. Never white-wipe Ocean Vessel / Port /
 * Delivery Agent / AS CARRIER / Place of Issue.
 */
export const FORMAT_117_LEGAL_CLIP = {
  x: 304,
  topY: 647.6,
  /** Stay above routing H 571.5. */
  bottomY: 573,
  maxWidth: 266,
  size: 5.25,
  leading: 7.2,
};

/** Pin rpm_ref_1202 line breaks (baselines 647.6 → 574.4). */
export const FORMAT_117_LEGAL_LINES = [
  'Received by the Carrier, the Goods as specified below in apparent good order and condition unless',
  'otherwise stated, to be transported to such place as agreed, authorised or permitted herein and',
  'subject to all the terms and conditions appearing on the front and reverse of this Bill of Lading to',
  'which the merchant agrees by accepting this Bill of Lading, any local privileges and customs',
  'notwithstanding',
  'The particulars given below as stated by the shipper anfd the weight, measure, quantity, condition,',
  'contents and value of the Goods are unknown to the Carrier.',
  'In WITNESS, whereof one(1) original Bill of Lading has been signed if not otherwise stated below,',
  'the same being accomplished the other(s), if any to void. if required by the Carrier one(1) original',
  'Bill of Lafing must surrendered duly endoresed in the exchange for the Goods or delivery order.',
] as const;

export const FORMAT_117_LEGAL_TEXT = FORMAT_117_LEGAL_LINES.join(' ');

/**
 * Bottom-left In Witness band (left of V 299.5, below H 123.5 / above AS CARRIER
 * @88.5). Stamp separately — never spill into Place of Issue / AS CARRIER.
 */
export const FORMAT_117_WITNESS_CLIP = {
  x: 22,
  topY: 114.5,
  bottomY: 95,
  maxWidth: 275,
  size: 5.5,
  leading: 7.5,
};

export const FORMAT_117_WITNESS_LINES = [
  'In Witness of the contarct herein container the above stated number of Original Bills of',
  'Ladinghae been issued, one of which to be accomplished, the others(s) being void.',
] as const;

/**
 * Skip pin Received mid-right + In Witness bottom-left.
 * Keep Ocean Vessel / Port / Delivery Agent / AS CARRIER / Place labels.
 */
export function isFormat117LegalGlyph(x: number, y: number, text: string): boolean {
  const t = String(text || '').trim();
  if (!t) return false;
  if (/^Ocean Vessel$|^Voy No\.?$|^Port of Discharge$|^DestInation|^Port Of Loading$|^Release$/i.test(t)) {
    return false;
  }
  if (/^Shipped on Board$|^Print Date$|^Freight Payable|^No\.of Original/i.test(t)) return false;
  if (/^Delivery Agent$/i.test(t)) return false;
  if (/^AS CARRIER$/i.test(t)) return false;
  if (/^Place of Issue|^Date of Issue|^Place of Acceptance|^Place of Delivery|^Total No\. of Packages/i.test(t)) {
    return false;
  }
  // Mid-right Received / WITNESS band (below logo / above routing H 571.5).
  if (x >= 300 && y >= 572 && y <= 655) return true;
  // Bottom-left In Witness (above AS CARRIER).
  if (x < 300 && y >= 95 && y <= 120) return true;
  return false;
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

function putLabel(
  page: PDFPage,
  fonts: FaceFonts,
  frame: PageFrame | null | undefined,
  slot: { x: number; y: number; size: number; maxW: number },
  text: string,
): void {
  const cleaned = String(text || '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return;
  wipe(page, slot.x - 1, slot.y - 1, slot.maxW + 2, slot.size + 3, frame);
  let size = slot.size;
  let draw = cleaned.slice(0, 64);
  while (size > 5.5 && fonts.latin.widthOfTextAtSize(draw, size) > slot.maxW) {
    size -= 0.25;
  }
  while (draw.length > 1 && fonts.latin.widthOfTextAtSize(draw, size) > slot.maxW) {
    draw = draw.slice(0, -1);
  }
  page.drawText(draw, {
    x: slot.x,
    y: slot.y,
    size,
    font: fonts.latin,
    color: INK,
  });
}

/** Stamp pin-broken legal lines into the clip (no reflow across dividers). */
function stampFixedLines(
  page: PDFPage,
  fonts: FaceFonts,
  frame: PageFrame | null | undefined,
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
  const wipeH = clip.topY - clip.bottomY + clip.size + 2;
  wipe(page, clip.x - 1, clip.bottomY - 1, clip.maxWidth + 4, wipeH, frame);

  let size = clip.size;
  let leading = Math.max(clip.leading, size + 1.5);
  const maxLines = Math.max(1, Math.floor((clip.topY - clip.bottomY) / leading) + 1);

  const fitLines = (sz: number): { size: number; leading: number; rows: string[] } => {
    let ld = Math.max(clip.leading, sz + 1.5);
    const rows: string[] = [];
    for (const line of lines) {
      let draw = line;
      while (draw.length > 1 && fonts.latin.widthOfTextAtSize(draw, sz) > clip.maxWidth) {
        draw = draw.slice(0, -1);
      }
      rows.push(draw);
    }
    return { size: sz, leading: ld, rows };
  };

  let fitted = fitLines(size);
  if (fitted.rows.length > maxLines) {
    size = Math.max(4.25, size - 0.5);
    leading = Math.max(5.8, size + 1.4);
    fitted = fitLines(size);
    fitted.leading = leading;
  }
  if (fitted.rows.length > maxLines) {
    size = 4.25;
    leading = 5.6;
    fitted = fitLines(size);
    fitted.leading = leading;
  }

  let y = clip.topY;
  for (const line of fitted.rows) {
    if (y < clip.bottomY) break;
    page.drawText(line, {
      x: clip.x,
      y,
      size: fitted.size,
      font: fonts.latin,
      color: INK,
    });
    y -= fitted.leading;
  }
}

/** Pin AS CARRIER — restamp after legal wipe if nicked. */
const AS_CARRIER = { x: 63.1, y: 88.5, size: 8, maxW: 100 };

export function stampHblDraftFormat117IssueFooter(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat117Code(face.code)) return;
  putLabel(page, fonts, frame, AS_CARRIER, 'AS CARRIER');
}

export function stampHblDraftFormat117LegalClause(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat117Code(face.code)) return;

  stampFixedLines(page, fonts, frame, FORMAT_117_LEGAL_CLIP, FORMAT_117_LEGAL_LINES);
  stampFixedLines(page, fonts, frame, FORMAT_117_WITNESS_CLIP, FORMAT_117_WITNESS_LINES);
  stampHblDraftFormat117IssueFooter(page, fonts, face, frame);
}
