import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat100Code } from './hblDraftFormat100.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Left accepting / witness legal (x≥38, below H 175.5 / above H 81.5).
 * Pin Arial can spill toward V 237.5 — wipe + restamp left of divider.
 * Never white-wipe BY: / As Carrier / DATE: (below H 81.5).
 */
export const FORMAT_100_LAW_CLIP = {
  x: 38,
  topY: 167.6,
  /** Stay above H 81.5 / BY: @71.7. */
  bottomY: 86,
  /** V 237.5 − 38 − 4. */
  maxWidth: 195,
  size: 5.5,
  leading: 7.5,
};

export const FORMAT_100_LAW_TEXT = [
  'In accepting this bill of lading, any local customs or privileges to the',
  'contrary notwithstanding, the shipper, consignee and owner of the goods',
  'and the holder of this bill of lading, agree to be bound by all the',
  'stipulations, exceptions and conditions stated herein whether written,',
  'printed, stamped or incorporated on the front or reverse side hereof, as',
  'fully as if they were all signed by such shipper, consignee, owner or',
  'holder.',
  'In witness whereof three (3) bills of lading, all of the tenor and date have',
  'been signed, one of which being accomplished, the others to stand void.',
].join(' ');

/**
 * Skip pin accepting/witness legal glyphs (left of V 237.5).
 * Keep BY: / As Carrier / DATE: / FREIGHT / TOTAL / DECLARED VALUE labels.
 */
export function isFormat100LegalGlyph(x: number, y: number, text: string): boolean {
  const t = String(text || '').trim();
  if (!t) return false;
  if (/^BY:$/i.test(t)) return false;
  if (/^As Carrier$/i.test(t)) return false;
  if (/^DATE:$/i.test(t)) return false;
  if (/^TOTAL PREPAID$|^TOTAL COLLECT$/i.test(t)) return false;
  if (/^FREIGHT AND CHARGES$|^DESCRIPTION OF CHARGES$/i.test(t)) return false;
  if (/^DECLARED VALUE|^APPLICABLE ONLY WHEN/i.test(t)) return false;
  if (/^\(REFER TO CLAUSE/i.test(t)) return false;
  // Accepting / witness body (left of freight divider).
  if (x < 237 && y >= 86 && y <= 172) return true;
  // Pin Arial spill past V 237.5 into FREIGHT band (keep FREIGHT/DESCRIPTION labels).
  if (
    x >= 237 &&
    x < 350 &&
    y >= 86 &&
    y <= 172 &&
    !/^(FREIGHT AND CHARGES|DESCRIPTION OF CHARGES|DECLARED VALUE|TOTAL PREPAID|TOTAL COLLECT)/i.test(
      t,
    )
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

/** Pin FREIGHT / DESCRIPTION labels — restamp after legal wipe so H 160.5 cannot crowd them. */
const FREIGHT_CHARGES_LABEL = { x: 351.5, y: 167.5, size: 7, maxW: 120 };
const DESCRIPTION_CHARGES_LABEL = { x: 240, y: 151.5, size: 7, maxW: 110 };

/** Pin BY: + As Carrier — restamp after legal so nothing nicks them. */
const BY_LABEL = { x: 38, y: 71.7, size: 7, maxW: 40 };
const AS_CARRIER = { x: 139.9, y: 72.7, size: 7, maxW: 80 };
const DATE_LABEL = { x: 38, y: 36.7, size: 7, maxW: 40 };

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
 * Restamp BY: / As Carrier / DATE: after legal wrap (org name is branding
 * signatureBy — do not invent pin "FRESA DEMO…").
 */
export function stampHblDraftFormat100IssueFooter(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat100Code(face.code)) return;
  putLabel(page, fonts, frame, BY_LABEL, 'BY:');
  putLabel(page, fonts, frame, AS_CARRIER, 'As Carrier');
  putLabel(page, fonts, frame, DATE_LABEL, 'DATE:');
}

export function stampHblDraftFormat100LegalClause(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat100Code(face.code)) return;

  // Do NOT white-wipe below H 81.5 — that would cut BY: / As Carrier / DATE:.
  // Keep legal wipe strictly left of V 237.5 (maxWidth already 195).
  stampClip(page, fonts, frame, FORMAT_100_LAW_CLIP, FORMAT_100_LAW_TEXT);
  // Freight labels live right of V 237.5 — restamp after legal so spill/H nick cannot overlap.
  putLabel(page, fonts, frame, FREIGHT_CHARGES_LABEL, 'FREIGHT AND CHARGES');
  putLabel(page, fonts, frame, DESCRIPTION_CHARGES_LABEL, 'DESCRIPTION OF CHARGES');
  stampHblDraftFormat100IssueFooter(page, fonts, face, frame);
}
