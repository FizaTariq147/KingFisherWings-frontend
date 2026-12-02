import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat97Code } from './hblDraftFormat97.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Right RECEIVED / Note clause (x≥306, below Excess @194.6 / above Place and
 * date H 67). Pin glyphs ~6pt spill past outer V 575 — restamp wrapped.
 */
export const FORMAT_97_RECEIVED_CLIP = {
  x: 308,
  topY: 178.5,
  /** Stay above Place and date of issue @53.5 / H 67. */
  bottomY: 70,
  /** V 575 − 308 − 4 — keep every restamp glyph inside the right cell. */
  maxWidth: 260,
  size: 5.25,
  leading: 7.2,
};

/**
 * Left LAW AND JURISDICTION body (x≥24, below label @69.6 / above H 20).
 * Pin Arial spills past V 299.5 — wipe spillover + restamp left of divider.
 */
export const FORMAT_97_LAW_CLIP = {
  x: 24,
  topY: 53.5,
  bottomY: 28,
  /** V 299.5 − 24 − 4. */
  maxWidth: 268,
  size: 5.25,
  leading: 7.2,
};

export const FORMAT_97_RECEIVED_TEXT = [
  'RECEIVED by the Carrier the Goods as specified above in apparent good order and',
  'condition unless otherwise stated to be transported to such place as agreed, authorised',
  'or permitted herein and subject to all the terms and conditions appearing on the front',
  'and reverse of this Bill of Lading to which the Merchant agrees by accepting the Bill of',
  'Lading any local privileges and customs notwithstanding.',
  'The particulars given above as stated by the shipper and the weight, measure, quantity,',
  'condition, contents and value of the goods are unknown to the Carrier.',
  'In witness whereof one (1) original Bill of Lading has been signed if not otherwise stated',
  'above, the same being accomplished the other(s), if any, to be void, if required by the',
  'Carrier one (1) original Bill of Lading must be surrendered duly endorsed in exchange',
  'for the Goods or delivery order.',
  "Note: The Merchant's attention is called to the fact that according to Clauses 10, 11 and",
  '12 of this Bill of Lading the liability of the Carrier is, in most cases, limited in respect of',
  'loss of or damage to the goods and delay.',
].join(' ');

export const FORMAT_97_LAW_TEXT = [
  'The Contract evidenced by or contained in this Bill of Lading shall be governed by the law',
  'of England and any claim or dispute arising hereunder or in connection herewith shall',
  "(without prejudice to the Carrier's right to commence proceedings in any other jurisdiction)",
  'be subject to the jurisdiction of the Courts of England.',
].join(' ');

/**
 * Skip pin RECEIVED/Note glyphs (right) + LAW body (left, incl. spill past V 299.5).
 * Keep FREIGHT CHARGES / Excess Value label / Place and date / Signed / By: / LAW title.
 */
export function isFormat97LegalGlyph(x: number, y: number, text: string): boolean {
  const t = String(text || '').trim();
  if (!t) return false;
  if (/^FREIGHT CHARGES$/i.test(t)) return false;
  if (/^LAW\s+AND\s+JURISDICTION\s+CLAUSE$/i.test(t)) return false;
  if (/^LAW$|^AND$|^JURISDICTION$|^CLAUSE$/i.test(t) && y >= 65 && y <= 75 && x < 160) {
    return false;
  }
  if (/^Place and date of issue/i.test(t)) return false;
  if (/^Signed on behalf of the Carrier/i.test(t)) return false;
  if (/^By:$/i.test(t)) return false;
  if (/^\d{1,2}-[A-Z]{3}-\d{2}$/i.test(t)) return false;
  // Excess Value header band — pin splits every word; restamped fitted inside cell.
  if (x >= 300 && y >= 188 && y <= 202) return true;
  // RECEIVED / Note body (right of V 299.5 / 304) — stop above Place/Signed band (H 67).
  if (x >= 300 && y >= 68 && y <= 185) return true;
  // LAW body (left of divider).
  if (x < 300 && y >= 25 && y <= 60) return true;
  // Pin LAW spill past V 299.5 into right band (the/law @53.5, herewith/shall @45.5,
  // jurisdiction) @37.4). Keep Place/Signed/By / date labels — do NOT white-wipe
  // this band (a 300×40 wipe was cutting those labels in half).
  if (
    x >= 300 &&
    x < 420 &&
    y >= 28 &&
    y <= 56 &&
    !/^(Place and date|Signed on behalf|By:)/i.test(t) &&
    !/^\d{1,2}-[A-Z]{3}-\d{2}$/i.test(t)
  ) {
    return true;
  }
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

function stampClip(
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

  const avail = clip.topY - clip.bottomY;
  let size = clip.size;
  let leading = clip.leading;
  let lines = wrapToWidth(fonts.latin, text, size, clip.maxWidth);

  while (size > 4.5 && (lines.length - 1) * leading > avail) {
    size -= 0.25;
    leading = Math.max(size + 1.05, 5.5);
    lines = wrapToWidth(fonts.latin, text, size, clip.maxWidth);
  }
  if ((lines.length - 1) * leading > avail) {
    size = 4.5;
    leading = 5.5;
    lines = wrapToWidth(fonts.latin, text, size, clip.maxWidth);
  }

  let y = clip.topY;
  for (const line of lines) {
    if (y < clip.bottomY) break;
    let printable = line;
    while (
      printable.length > 1 &&
      fonts.latin.widthOfTextAtSize(printable, size) > clip.maxWidth
    ) {
      printable = printable.slice(0, -1);
    }
    page.drawText(printable, {
      x: clip.x,
      y,
      size,
      font: fonts.latin,
      color: INK,
    });
    y -= leading;
  }
}

/** Pin Place and date / Signed / By: — restamp after legal so nothing nicks them. */
const PLACE_DATE_LABEL = { x: 308, y: 53.5, size: 8, maxW: 160 };
const PLACE_DATE_VALUE = { x: 408, y: 54.5, size: 8, maxW: 100 };
const SIGNED_LABEL = { x: 307, y: 40.5, size: 8, maxW: 220 };
const BY_LABEL = { x: 308, y: 25.4, size: 8, maxW: 40 };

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
  while (size > 6 && fonts.latin.widthOfTextAtSize(draw, size) > slot.maxW) {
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

/**
 * Restamp Place and date / Signed / By after RECEIVED+LAW (and optional live
 * issue date — never invent pin 28-JAN-19).
 */
export function stampHblDraftFormat97IssueFooter(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  issueDate?: string | null,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat97Code(face.code)) return;
  putLabel(page, fonts, frame, PLACE_DATE_LABEL, 'Place and date of issue:');
  const date = String(issueDate || '')
    .replace(/\s+/g, ' ')
    .trim();
  if (date && !/^28-JAN-19$/i.test(date)) {
    putLabel(page, fonts, frame, PLACE_DATE_VALUE, date.slice(0, 28));
  }
  putLabel(page, fonts, frame, SIGNED_LABEL, 'Signed on behalf of the Carrier:');
  putLabel(page, fonts, frame, BY_LABEL, 'By:');
}

export function stampHblDraftFormat97LegalClause(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
  issueDate?: string | null,
): void {
  if (!isHblDraftFormat97Code(face.code)) return;

  // Do NOT white-wipe x≥300 y 28–68 — that cut Place/Signed/By in half.
  // Pin LAW spill glyphs are skipped via isFormat97LegalGlyph instead.
  stampClip(page, fonts, frame, FORMAT_97_RECEIVED_CLIP, FORMAT_97_RECEIVED_TEXT);
  stampClip(page, fonts, frame, FORMAT_97_LAW_CLIP, FORMAT_97_LAW_TEXT);
  stampHblDraftFormat97IssueFooter(page, fonts, face, issueDate, frame);
}
