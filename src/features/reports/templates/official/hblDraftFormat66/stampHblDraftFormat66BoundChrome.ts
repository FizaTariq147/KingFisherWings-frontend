import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { hblFitWholeWords, hblPrintable } from '../hblShared/hblBoundText';
import { isHblDraftFormat66Code } from './hblDraftFormat66.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_916 small mark left of DRAFT title (measured logo was null). */
export const FORMAT_66_LOGO_BOX = {
  x: 21,
  y: 802,
  width: 78.7,
  height: 38,
};

/** Pin DRAFT in title band. */
const DRAFT_MARK = { x: 312, y: 806.7, size: 10, maxW: 50 };

/** Pin BILL OF LADING title (right of DRAFT). */
const TITLE_BOL = { x: 482, y: 806.7, size: 10, maxW: 90 };

/** Pin 6. DELIVERY AGENT label. */
export const FORMAT_66_DELIVERY_AGENT_LABEL = {
  x: 299,
  y: 726.7,
  size: 7,
  maxW: 120,
};

/** AS AGENT line (pin has no For/By org under it). */
const AS_AGENT = { x: 299, y: 116.5, size: 7, maxW: 200 };

/** 4A. B/L NUMBER value (pin PLMAAJEA… @438,777.2). */
const BL_VALUE = { x: 438, y: 777.2, size: 7, maxW: 120 };
const BL_WIPE = { x: 437, y: 774, width: 125, height: 12 };

/** 5. EXPORT REFERENCE value (pin MBLCOPY… @299,748.5). */
const REF_VALUE = { x: 299, y: 748.5, size: 7, maxW: 130 };
const REF_WIPE = { x: 298, y: 745, width: 135, height: 12 };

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

/**
 * FORMAT_66: DRAFT + BILL OF LADING + Delivery Agent + AS AGENT unbound;
 * B/L Number + Export Reference when bound. Pin has no For/By org signature.
 */
export function stampHblDraftFormat66BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat66Code(face.code)) return;

  put(page, fonts, frame, DRAFT_MARK, 'DRAFT', true);
  put(page, fonts, frame, TITLE_BOL, 'BILL OF LADING', true);
  put(page, fonts, frame, FORMAT_66_DELIVERY_AGENT_LABEL, '6. DELIVERY AGENT', false);
  put(page, fonts, frame, AS_AGENT, 'AS AGENT FOR THE CARRIER', false);
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  wipe(page, REF_WIPE.x, REF_WIPE.y, REF_WIPE.width, REF_WIPE.height, frame);

  if (!data.entityBound) return;

  const hbl = printable(values.hblNo || data.hblNo || '');
  if (hbl) {
    let size = BL_VALUE.size;
    while (size > 5.5 && fonts.latin.widthOfTextAtSize(hbl, size) > BL_VALUE.maxW) {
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

  const ref = printable(values.referenceNo || data.referenceNo || '');
  if (ref) {
    let size = REF_VALUE.size;
    while (size > 5.5 && fonts.latin.widthOfTextAtSize(ref, size) > REF_VALUE.maxW) {
      size -= 0.25;
    }
    page.drawText(ref, {
      x: REF_VALUE.x,
      y: REF_VALUE.y,
      size,
      font: fonts.latin,
      color: INK,
      maxWidth: REF_VALUE.maxW,
    });
  }
}
