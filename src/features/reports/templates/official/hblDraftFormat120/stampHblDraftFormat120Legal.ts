import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat120Code } from './hblDraftFormat120.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Export Administration band (pin THESE COMMODITIES… @45.4,274.7 → DECLARED @243.6).
 * Stay above freight H 237 / FREIGHT AND CHARGES — never white-wipe freight labels.
 */
export const FORMAT_120_EXPORT_CLIP = {
  x: 40,
  topY: 274.7,
  bottomY: 245,
  maxWidth: 510,
  size: 6.5,
  leading: 9.5,
};

export const FORMAT_120_EXPORT_LINES = [
  'THESE COMMODITIES, TECHNOLOGY, OR SOFTWARE WERE EXPORTED FROM THE UNITED STATES IN ACCORDANCE WITH THE',
  'EXPORT ADMINISTRATION REGULATIONS. DIVERSION CONTRARY TO U.S.LAW PROHIBITED',
  'Carrier has a policy against payment, solicitation, or receipt of any rebate, directly or indirectly, which would be unlawful under the United States Shipping Act, 1984 as amended',
  "DECLARED VALUE __________________ READ CLAUSE 26 HEREOF CONCERNING EXTRA FREIGHT AND CARRIER'S LIMITATION OF LIABILITY",
];

/**
 * Right accepting / witness legal (x≥306, below H 237 / above DATED AT @128.8).
 * Pin Arial can spill — wipe + restamp right of V 300.5.
 * Never white-wipe DATED AT / By / B/L NO / FREIGHT labels.
 */
export const FORMAT_120_LAW_CLIP = {
  x: 306,
  topY: 227.5,
  /** Stay above DATED AT @128.8. */
  bottomY: 140,
  /** ~575 − 306 − 4. */
  maxWidth: 262,
  size: 6.5,
  leading: 9.4,
};

export const FORMAT_120_LAW_TEXT = [
  'In accepting this bill of lading, any local customs or privileges to the contrary',
  'notwithstanding, the shipper, consignee and owner of the goods and the holder of',
  'this bill of lading, agree to be bound by all the stipulations, exceptions and conditions',
  'stated herein whether written, printed, stamped or incorporated on the form or',
  'reverse side hereof, as fully as if they were all signed by such shipper, consignee,',
  'owner or holder IN WITNESS WHEREOF three(3) Bills of Lading all of the tenor and',
  'date have been signed, one of which being accomplished the other to stand void',
].join(' ');

/**
 * Skip pin accepting legal (right of V 300.5) + export-admin band glyphs.
 * Keep DATED AT / By / FREIGHT / DESCRIPTION / PREPAID / COLLECT / B/L NO.
 */
export function isFormat120LegalGlyph(x: number, y: number, text: string): boolean {
  const t = String(text || '').trim();
  if (!t) return false;
  if (/^DATED AT$/i.test(t)) return false;
  if (/^By$/i.test(t)) return false;
  if (/^B\/L NO\.?$/i.test(t)) return false;
  if (/^FREIGHT AND CHARGES$|^DESCRIPTION OF CHARGES$/i.test(t)) return false;
  if (/^PREPAID$|^COLLECT$/i.test(t)) return false;
  if (/^INR$/i.test(t)) return false;
  // Export admin band.
  if (y >= 243 && y <= 280 && /COMMODITIES|EXPORT ADMINISTRATION|Carrier has a policy|DECLARED VALUE/i.test(t)) {
    return true;
  }
  // Accepting / witness body (right of party|freight divider).
  if (x >= 300 && y >= 140 && y <= 235 && /accepting this bill|notwithstanding|stipulations|IN WITNESS|tenor and|stand v?pid|stand void|sonsignee|priviliedges|reverse sode/i.test(t)) {
    return true;
  }
  if (
    x >= 300 &&
    y >= 140 &&
    y <= 235 &&
    !/^(DATED AT|By|FREIGHT|DESCRIPTION|PREPAID|COLLECT|B\/L)/i.test(t) &&
    t.length > 40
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
  lines: string[],
): void {
  const wipeH = clip.topY - clip.bottomY + clip.size + 2;
  wipe(page, clip.x - 1, clip.bottomY - 1, clip.maxWidth + 4, wipeH, frame);
  let y = clip.topY;
  let size = clip.size;
  for (const line of lines) {
    if (y < clip.bottomY) break;
    let draw = line;
    let s = size;
    while (s > 4.5 && fonts.latin.widthOfTextAtSize(draw, s) > clip.maxWidth) {
      s -= 0.25;
    }
    while (draw.length > 1 && fonts.latin.widthOfTextAtSize(draw, s) > clip.maxWidth) {
      draw = draw.slice(0, -1);
    }
    page.drawText(draw, {
      x: clip.x,
      y,
      size: s,
      font: fonts.latin,
      color: INK,
    });
    y -= clip.leading;
  }
}

/** Pin FREIGHT / DESCRIPTION / DATED AT / By — restamp after legal so spill cannot nick them. */
const FREIGHT_CHARGES_LABEL = { x: 22, y: 227.7, size: 8, maxW: 120 };
const DESCRIPTION_CHARGES_LABEL = { x: 22, y: 207.7, size: 8, maxW: 130 };
const PREPAID_LABEL = { x: 175.4, y: 207.7, size: 8, maxW: 40 };
const COLLECT_LABEL = { x: 244.6, y: 207.7, size: 8, maxW: 40 };
const DATED_AT = { x: 306, y: 128.8, size: 8, maxW: 50 };
const BY_LABEL = { x: 306, y: 107.8, size: 8, maxW: 30 };
const BL_NO_LABEL = { x: 424, y: 34.2, size: 8, maxW: 40 };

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

/**
 * Restamp DATED AT / By / freight labels after legal wrap (org name is branding
 * signatureBy — do not invent pin "Caribbean Cargo…").
 */
export function stampHblDraftFormat120IssueFooter(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat120Code(face.code)) return;
  putLabel(page, fonts, frame, DATED_AT, 'DATED AT');
  putLabel(page, fonts, frame, BY_LABEL, 'By');
  putLabel(page, fonts, frame, BL_NO_LABEL, 'B/L NO.');
}

export function stampHblDraftFormat120LegalClause(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat120Code(face.code)) return;

  // Multi-band legal: stamp each pin section separately (lesson h).
  // Do NOT white-wipe below DATED AT / By / B/L NO.
  stampFixedLines(page, fonts, frame, FORMAT_120_EXPORT_CLIP, FORMAT_120_EXPORT_LINES);
  stampClip(page, fonts, frame, FORMAT_120_LAW_CLIP, FORMAT_120_LAW_TEXT);

  putLabel(page, fonts, frame, FREIGHT_CHARGES_LABEL, 'FREIGHT AND CHARGES');
  putLabel(page, fonts, frame, DESCRIPTION_CHARGES_LABEL, 'DESCRIPTION OF CHARGES');
  putLabel(page, fonts, frame, PREPAID_LABEL, 'PREPAID');
  putLabel(page, fonts, frame, COLLECT_LABEL, 'COLLECT');
  stampHblDraftFormat120IssueFooter(page, fonts, face, frame);
}
