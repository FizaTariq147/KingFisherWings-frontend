import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat107Code } from './hblDraftFormat107.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Mid-right Received / WITNESS legal (right of V 300.5, below logo bottom ~702 /
 * above routing H 569.5). Pin glyphs ~7pt; Arimo is wider — restamp wrapped.
 * Never white-wipe Vessel / Port of Loading / Excess Value / Freight Payable.
 */
export const FORMAT_107_RECEIVED_CLIP = {
  x: 303,
  topY: 674.5,
  /** Stay above routing H 569.5 / Port of Loading @561.5. */
  bottomY: 575,
  maxWidth: 266,
  size: 5.25,
  leading: 7.2,
};

/**
 * Left LAW AND JURISDICTION body (below label @52.5 / above H ~20).
 * Pin Arial can crowd V 383.5 — restamp left of divider.
 * Never white-wipe LAW title / Place of Receipt / AS CARRIER.
 */
export const FORMAT_107_LAW_CLIP = {
  x: 22,
  topY: 43.7,
  bottomY: 28,
  /** V 383.5 − 22 − 4. */
  maxWidth: 355,
  size: 4.75,
  leading: 6.5,
};

/**
 * Right Note body (below Total packages / Note label @45.5).
 * Never white-wipe Total No. of Packages / Note: title.
 */
export const FORMAT_107_NOTE_CLIP = {
  x: 386,
  topY: 36.7,
  bottomY: 22,
  maxWidth: 180,
  size: 4.75,
  leading: 6.5,
};

export const FORMAT_107_RECEIVED_TEXT = [
  'Received by the Carrier, the Goods as specified below in apparent good order and',
  'condition unless otherwise stated, to be transported to such place as agreed,',
  'authorized or permitted herein and subject to all the terms and conditions appearing on',
  'the front and reverse of this Bill of Lading to which the Merchant agrees by accepting',
  'this Bill of Lading, any local privileges and customs notwithstanding.',
  'The particulars given below as stated by the shipper and the weight, measure,',
  'quantity, condition, contents and value of the Goods are unknown to the Carrier.',
  'In WITNESS whereof one(1) original Bill of Lading has been signed if not otherwise',
  'stated below, the same being accomplished the other(s), if any to be void, if required',
  'by the Carrier. One(1) original Bill of Lading must be surrendered duly endorsed in',
  'exchange for the Goods or delivery order.',
].join(' ');

export const FORMAT_107_LAW_TEXT = [
  'The Contract evidenced by or contained in this Bill of Lading shall be governed by the law in United Arab Emirates and any claim or dispute arising hereunder or',
  "in connection herewith shall (without prejudice to the Carrier's rights to commence proceedings in any other jurisdiction) be subject to the jurisdiction of the Courts",
  'of United Arab Emirates.',
].join(' ');

export const FORMAT_107_NOTE_TEXT = [
  "The Merchant's attention is called to the fact that according to Clauses 10, 11 and",
  '12 of this Bill of Lading, the liability of the Carrier is, in most cases, limited in the',
  'respect of loss of or damage to the goods and delay.',
].join(' ');

/**
 * Skip pin Received/WITNESS mid-right + LAW body + Note body.
 * Keep Vessel / Port / Excess / Freight / AS CARRIER / Place / LAW title / Note:.
 */
export function isFormat107LegalGlyph(x: number, y: number, text: string): boolean {
  const t = String(text || '').trim();
  if (!t) return false;
  if (/^Vessel$|^Port of Loading$|^Port of Discharge$|^Destination/i.test(t)) return false;
  if (/^Excess Value|^Freight Payable|^No\. of Originals$/i.test(t)) return false;
  if (/^AS CARRIER$/i.test(t)) return false;
  if (/^Place of Receipt$|^Place of Delivery$/i.test(t)) return false;
  if (/^Place and Date of issue$/i.test(t)) return false;
  if (/^LAW\s+AND\s+JURISDICTION\s+CLAUSE$/i.test(t)) return false;
  if (/^Note:$/i.test(t)) return false;
  if (/^Total No\. of Packages/i.test(t)) return false;
  // Mid-right Received / WITNESS band (below logo / above routing H 569.5).
  if (x >= 300 && y >= 575 && y <= 680) return true;
  // LAW body (left of V 383.5).
  if (x < 383 && y >= 28 && y <= 48) return true;
  // Note body (right).
  if (x >= 384 && y >= 22 && y <= 40 && !/^Note:$/i.test(t)) return true;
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

function stampWrapped(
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
  text: string,
): void {
  const wipeH = clip.topY - clip.bottomY + clip.size + 2;
  wipe(page, clip.x - 1, clip.bottomY - 1, clip.maxWidth + 4, wipeH, frame);

  let size = clip.size;
  let leading = Math.max(clip.leading, size + 1.5);
  let lines = wrapToWidth(fonts.latin, text, size, clip.maxWidth);
  const maxLines = Math.max(1, Math.floor((clip.topY - clip.bottomY) / leading) + 1);
  if (lines.length > maxLines) {
    size = Math.max(4.25, size - 0.5);
    leading = Math.max(5.8, size + 1.4);
    lines = wrapToWidth(fonts.latin, text, size, clip.maxWidth);
  }
  if (lines.length > maxLines) {
    size = 4.25;
    leading = 5.6;
    lines = wrapToWidth(fonts.latin, text, size, clip.maxWidth);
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

/** Pin AS CARRIER / LAW title / Note: — restamp after legal wipe if nicked. */
const AS_CARRIER = { x: 24, y: 93.5, size: 7, maxW: 80 };
const LAW_TITLE = { x: 23, y: 52.5, size: 7, maxW: 160 };
const NOTE_LABEL = { x: 386, y: 45.5, size: 7, maxW: 40 };

export function stampHblDraftFormat107IssueFooter(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat107Code(face.code)) return;
  putLabel(page, fonts, frame, AS_CARRIER, 'AS CARRIER');
  putLabel(page, fonts, frame, LAW_TITLE, 'LAW AND JURISDICTION CLAUSE');
  putLabel(page, fonts, frame, NOTE_LABEL, 'Note:');
}

export function stampHblDraftFormat107LegalClause(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat107Code(face.code)) return;

  stampWrapped(page, fonts, frame, FORMAT_107_RECEIVED_CLIP, FORMAT_107_RECEIVED_TEXT);
  stampWrapped(page, fonts, frame, FORMAT_107_LAW_CLIP, FORMAT_107_LAW_TEXT);
  stampWrapped(page, fonts, frame, FORMAT_107_NOTE_CLIP, FORMAT_107_NOTE_TEXT);
  stampHblDraftFormat107IssueFooter(page, fonts, face, frame);
}
