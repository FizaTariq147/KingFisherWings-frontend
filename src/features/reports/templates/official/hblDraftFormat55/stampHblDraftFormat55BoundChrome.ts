import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { hblFitWholeWords, hblPrintable } from '../hblShared/hblBoundText';
import { isHblDraftFormat55Code } from './hblDraftFormat55.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Pin rpm_ref_824 logo fills the mid-right letterhead cell (no issuer text under
 * logo on pin). Keep inside V 330.5→575 / H 685.5→525.5.
 */
export const FORMAT_55_LOGO_BOX = {
  x: 332,
  y: 547.2,
  width: 242,
  height: 116.8,
};

/** Pin "For Delivery Apply to :" — restamp if agent wipes removed it. */
export const FORMAT_55_FOR_DELIVERY_LABEL = {
  x: 84,
  y: 136.5,
  size: 7,
  maxW: 160,
};

/** Pin Authorised Signatory under For signature. */
const AUTHORISED = { x: 505.1, y: 63.5, size: 7, maxW: 120 };

/** MTD / BL NUMBER value (pin PLMAAJEA… @461,782.7). */
const BL_VALUE = { x: 461, y: 782.7, size: 7, maxW: 110 };
const BL_WIPE = { x: 459, y: 779, width: 115, height: 12 };

/** Shipment Reference value (pin B/EXP… @461,763.7). */
const REF_VALUE = { x: 461, y: 763.7, size: 7, maxW: 110 };
const REF_WIPE = { x: 459, y: 760, width: 115, height: 12 };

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
 * FORMAT_55: restore For Delivery Apply to + Authorised Signatory; BL/Ref when bound.
 */
export function stampHblDraftFormat55BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat55Code(face.code)) return;

  put(page, fonts, frame, FORMAT_55_FOR_DELIVERY_LABEL, 'For Delivery Apply to :', true);
  put(page, fonts, frame, AUTHORISED, 'Authorised Signatory', false);

  // Always clear pin BL / Ref sample; restamp live when bound.
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  wipe(page, REF_WIPE.x, REF_WIPE.y, REF_WIPE.width, REF_WIPE.height, frame);

  if (!data.entityBound) return;

  const hbl = printable(values.hblNo || data.hblNo || '');
  if (hbl) {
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

  const ref = printable(values.referenceNo || data.referenceNo || '');
  if (ref) {
    let size = REF_VALUE.size;
    while (size > 6 && fonts.latin.widthOfTextAtSize(ref, size) > REF_VALUE.maxW) {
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
