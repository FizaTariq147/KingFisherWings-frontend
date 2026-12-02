import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat109Code } from './hblDraftFormat109.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Pin splits CGTP legal on H 228 into two full-width bands:
 *   (1) H 261→228 — CGTP / APAC terms
 *   (2) H 228→208 — Carrier rebate policy + DECLARED VALUE
 * Never white-wipe FREIGHT RATES / SUBJECT TO CORRECTION / PREPAID / COLLECT.
 */
/** Section 1: CGTP terms (pin baselines 248.7 / 239.3 / 229.9). */
export const FORMAT_109_CGTP_CLIP = {
  x: 20,
  topY: 248.7,
  /** Stay above divider H 228. */
  bottomY: 229,
  maxWidth: 552,
  size: 5.5,
  leading: 9.4,
};

/** Section 2: Carrier policy + DECLARED VALUE (pin baselines 220.5 / 211.1). */
export const FORMAT_109_DECLARED_CLIP = {
  x: 21,
  topY: 220.5,
  /** Stay above H 208 / FREIGHT RATES @199.5. */
  bottomY: 209,
  maxWidth: 551,
  size: 5.5,
  leading: 9.4,
};

/**
 * Received / WITNESS legal (right of V 299.5, below H 208 / above DATED AT @121.9).
 * Never white-wipe DATED AT / BY / AGENT FOR THE CARRIER / MO / DAY / YEAR.
 */
export const FORMAT_109_RECEIVED_CLIP = {
  x: 302,
  topY: 200.6,
  /** Stay above DATED AT @121.9 / H 120.5. */
  bottomY: 128,
  maxWidth: 268,
  size: 5.25,
  leading: 7.2,
};

/** Pin line breaks for CGTP section 1 (rpm_ref_1156 baselines). */
export const FORMAT_109_CGTP_LINES = [
  'All our services are conducted subject and adherent to the most recent edition of the Standard Terms and Conditions of Panamanian Freight Forwarders (CGTP) adopted by',
  'the Panamanian Freight Forwarders Association (APAC) and the liability limitations stipulated therein. The text of the CGTP in Spanish language is available in our offices upon',
  'request or may be accessed through the APAC webpage: <http://www.apacpanama.com>',
] as const;

/** Pin line breaks for CGTP section 2 (rpm_ref_1156 baselines). */
export const FORMAT_109_DECLARED_LINES = [
  'Carrier has a policy against payment, solicitation, or receipt of any rebate directly or indirectly, which would be unlawful under the United States Shipping Act 1984 as amended.',
  "DECLARED VALUE__________________READ CLAUSE 26 HEREOF CONERNING EXTRA FREIGHT AND CARRIER'S LIMITATION OF LIABILITY",
] as const;

export const FORMAT_109_CGTP_TEXT = FORMAT_109_CGTP_LINES.join(' ');
export const FORMAT_109_DECLARED_TEXT = FORMAT_109_DECLARED_LINES.join(' ');

export const FORMAT_109_RECEIVED_TEXT = [
  'Received by carrier for shipment by ocean vessel between port of loading and port of discharge and',
  'for arrangement of procurement of pre-carriage from place of receipt and on carriage to place of',
  'delivery, where stated above, the goods as specified above in apparent good order and condition',
  'unless otherwise stated. The goods to be delivered at the above mentioned port of discharge or',
  'place of delivery, whichever is applicable, subject always to the exceptions, limitations, conditions',
  'and liberties set out on reverse side here of, to which the shipper and/or Consignee agree to',
  'accepting this Bill of lading.',
  'IN WITNESS WHEREOF three (3) original Bills of Lading have been signed not otherwise stated',
  'above, one of which being accomplished the others shall be void.',
].join(' ');

/**
 * Skip pin CGTP + Received/WITNESS legal glyphs.
 * Keep FREIGHT RATES / PREPAID / COLLECT / DATED AT / BY / AGENT FOR THE CARRIER / MO DAY YEAR.
 */
export function isFormat109LegalGlyph(x: number, y: number, text: string): boolean {
  const t = String(text || '').trim();
  if (!t) return false;
  if (/^FREIGHT RATES|^SUBJECT TO CORRECTION|^PREPAID$|^COLLECT$/i.test(t)) return false;
  if (/^DATED AT$|^BY$|^AGENT FOR THE CARRIER$/i.test(t)) return false;
  if (/^MO$|^DAY$|^YEAR$|^B\/L No\.?$/i.test(t)) return false;
  if (/^GRAND TOTAL|^USD$/i.test(t)) return false;
  if (/^CGTP$/i.test(t)) return true;
  // CGTP / DECLARED VALUE band (above freight).
  if (y >= 208 && y <= 255) return true;
  // Received / WITNESS (right of party|legal divider).
  if (x >= 299 && y >= 128 && y <= 205) return true;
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

/** Stamp pin-broken legal lines into a clip (no reflow across H 228). */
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

  let y = clip.topY;
  for (const raw of lines) {
    if (y < clip.bottomY) break;
    let size = clip.size;
    let draw = String(raw || '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!draw) {
      y -= clip.leading;
      continue;
    }
    while (size > 4.25 && fonts.latin.widthOfTextAtSize(draw, size) > clip.maxWidth) {
      size -= 0.2;
    }
    while (draw.length > 1 && fonts.latin.widthOfTextAtSize(draw, size) > clip.maxWidth) {
      draw = draw.slice(0, -1);
    }
    page.drawText(draw, {
      x: clip.x,
      y,
      size,
      font: fonts.latin,
      color: INK,
    });
    y -= clip.leading;
  }
}

/** Pin signature / freight labels — restamp after legal wipe if nicked. */
const CGTP_LABEL = { x: 23, y: 254.5, size: 7, maxW: 40 };
const DATED_AT = { x: 299, y: 121.9, size: 7, maxW: 60 };
const BY_LABEL = { x: 299, y: 101.5, size: 7, maxW: 30 };
const AGENT_FOR = { x: 390.9, y: 87.5, size: 7, maxW: 160 };
const FREIGHT_RATES = { x: 21, y: 199.5, size: 7, maxW: 260 };

export function stampHblDraftFormat109IssueFooter(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat109Code(face.code)) return;
  putLabel(page, fonts, frame, CGTP_LABEL, 'CGTP');
  putLabel(page, fonts, frame, FREIGHT_RATES, 'FREIGHT RATES, CHARGES, WEIGHTS AND/OR MEASUREMENTS');
  putLabel(page, fonts, frame, DATED_AT, 'DATED AT');
  putLabel(page, fonts, frame, BY_LABEL, 'BY');
  putLabel(page, fonts, frame, AGENT_FOR, 'AGENT FOR THE CARRIER');
}

export function stampHblDraftFormat109LegalClause(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat109Code(face.code)) return;

  stampFixedLines(page, fonts, frame, FORMAT_109_CGTP_CLIP, FORMAT_109_CGTP_LINES);
  stampFixedLines(page, fonts, frame, FORMAT_109_DECLARED_CLIP, FORMAT_109_DECLARED_LINES);
  stampWrapped(page, fonts, frame, FORMAT_109_RECEIVED_CLIP, FORMAT_109_RECEIVED_TEXT);
  stampHblDraftFormat109IssueFooter(page, fonts, face, frame);
}
