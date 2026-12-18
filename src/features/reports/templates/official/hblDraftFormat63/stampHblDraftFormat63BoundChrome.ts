import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { hblFitWholeWords, hblPrintable } from '../hblShared/hblBoundText';
import { isHblDraftFormat63Code } from './hblDraftFormat63.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_895 logo above Delivery apply-to (measured logo was null). */
export const FORMAT_63_LOGO_BOX = {
  x: 322,
  y: 632.8,
  width: 251,
  height: 121.2,
};

/** Pin DRAFT in cargo / charges band. */
const DRAFT_MARK = { x: 214, y: 175.4, size: 11, maxW: 70 };

/** Pin NON-NEGOTIABLE mark. */
const NON_NEGOTIABLE = { x: 426, y: 168, size: 10, maxW: 140 };

/** Delivery apply-to label. */
export const FORMAT_63_DELIVERY_LABEL = {
  x: 323,
  y: 605.5,
  size: 6,
  maxW: 240,
};

/** Bill of Lading No value (pin PLMAAJEA… @424,782.7). */
const BL_VALUE = { x: 424, y: 782.7, size: 9, maxW: 140 };
const BL_WIPE = { x: 422, y: 778, width: 145, height: 14 };

/** As Agents line under Place and Date. */
const AS_AGENTS = { x: 313, y: 72.5, size: 7, maxW: 240 };

/**
 * Pin title band (rpm_ref_895): "Bill of Lading" @165,799.3 size 18 bold beside
 * "FOR COMBINED…" @272,800.8 size 8. Arimo at 18pt ends ~279 and collides with FOR —
 * restamp with fitted size so Bill right edge stays left of FOR.
 */
const TITLE_BILL = {
  x: 165,
  y: 799.3,
  size: 18,
  text: 'Bill of Lading',
};
const TITLE_FOR = {
  x: 272,
  y: 800.8,
  size: 8,
  text: 'FOR COMBINED TRANSPORT OR PORT TO PORT SHIPMENT',
};
/** Leave a small gap before FOR (pdfjs widths read slightly wider than pdf-lib). */
const TITLE_BILL_MAX_RIGHT = TITLE_FOR.x - 3;
const TITLE_BAND_WIPE = { x: 160, y: 794, width: 360, height: 22 };

const printable = hblPrintable;

function wipe(
  page: PDFPage,
  x: number,
  y: number,
  width: number,
  height: number,
  frame?: PageFrame | null,
): void {
  let wx = Math.max(0, x);
  let wy = Math.max(0, y - 1);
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

function put(
  page: PDFPage,
  fonts: FaceFonts,
  frame: PageFrame | null | undefined,
  slot: { x: number; y: number; size: number; maxW: number },
  text: string,
  bold = false,
): void {
  const cleaned = printable(text);
  if (!cleaned) return;
  let size = slot.size;
  let line = hblFitWholeWords(fonts.latin, cleaned, size, slot.maxW);
  while (size > 5.5 && fonts.latin.widthOfTextAtSize(line, size) > slot.maxW) {
    size -= 0.25;
    line = hblFitWholeWords(fonts.latin, cleaned, size, slot.maxW);
  }
  if (!line) return;
  wipe(page, slot.x - 1, slot.y - 1, slot.maxW + 2, slot.size + 3, frame);
  page.drawText(line, {
    x: slot.x,
    y: slot.y,
    size: Math.max(5.5, size),
    font: bold && fonts.latinBold ? fonts.latinBold : fonts.latin,
    color: INK,
    maxWidth: slot.maxW,
  });
}

function fitTitleBill(
  font: PDFFont,
  text: string,
  preferSize: number,
  maxRight: number,
  x: number,
): { size: number; text: string } {
  const budget = Math.max(40, maxRight - x);
  let size = preferSize;
  while (size > 12 && font.widthOfTextAtSize(text, size) > budget) {
    size -= 0.25;
  }
  if (font.widthOfTextAtSize(text, size) <= budget) return { size, text };
  let clipped = text;
  while (clipped.length > 8 && font.widthOfTextAtSize(clipped, size) > budget) {
    clipped = clipped.slice(0, -1);
  }
  return { size, text: clipped };
}

/** Pin title runs — skip before restamp so Arimo cannot collide with FOR. */
export function isFormat63TitleGlyph(x: number, y: number, text: string): boolean {
  if (y < 790 || y > 815 || x < 150 || x > 520) return false;
  const t = String(text || '').trim();
  return (
    /^Bill of Lading$/i.test(t) ||
    /^FOR COMBINED TRANSPORT OR PORT TO PORT SHIPMENT$/i.test(t) ||
    /^OR COMBINED TRANSPORT OR PORT TO PORT SHIPMENT$/i.test(t)
  );
}

/**
 * FORMAT_63: title (non-overlap) + DRAFT + NON-NEGOTIABLE + Delivery label + As
 * Agents; BL when bound. Pin has no For/By org signature — do not invent one.
 */
export function stampHblDraftFormat63BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat63Code(face.code)) return;

  // Wipe + redraw title so Arimo "Bill of Lading" cannot spill into FOR….
  wipe(
    page,
    TITLE_BAND_WIPE.x,
    TITLE_BAND_WIPE.y,
    TITLE_BAND_WIPE.width,
    TITLE_BAND_WIPE.height,
    frame,
  );
  const billFont = fonts.latinBold || fonts.latin;
  const fitted = fitTitleBill(
    billFont,
    TITLE_BILL.text,
    TITLE_BILL.size,
    TITLE_BILL_MAX_RIGHT,
    TITLE_BILL.x,
  );
  page.drawText(fitted.text, {
    x: TITLE_BILL.x,
    y: TITLE_BILL.y,
    size: fitted.size,
    font: billFont,
    color: INK,
  });
  page.drawText(TITLE_FOR.text, {
    x: TITLE_FOR.x,
    y: TITLE_FOR.y,
    size: TITLE_FOR.size,
    font: fonts.latin,
    color: INK,
  });

  put(page, fonts, frame, DRAFT_MARK, 'DRAFT', true);
  put(page, fonts, frame, NON_NEGOTIABLE, 'NON-NEGOTIABLE', true);
  put(
    page,
    fonts,
    frame,
    FORMAT_63_DELIVERY_LABEL,
    'APPLICATION FOR DELIVERY AT DESTINATION MUST BE MADE TO:',
    false,
  );
  put(page, fonts, frame, AS_AGENTS, 'As Agents for the Carrier', false);
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);

  if (!data.entityBound) return;

  const hbl = printable(values.hblNo || data.hblNo || '');
  if (!hbl) return;
  let size = BL_VALUE.size;
  while (size > 6 && fonts.latin.widthOfTextAtSize(hbl, size) > BL_VALUE.maxW) {
    size -= 0.25;
  }
  page.drawText(hbl, {
    x: BL_VALUE.x,
    y: BL_VALUE.y,
    size,
    font: fonts.latinBold || fonts.latin,
    color: INK,
    maxWidth: BL_VALUE.maxW,
  });
}
