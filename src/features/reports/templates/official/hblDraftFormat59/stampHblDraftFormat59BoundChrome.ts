import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { hblFitWholeWords, hblPrintable } from '../hblShared/hblBoundText';
import { isHblDraftFormat59Code } from './hblDraftFormat59.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_872 logo under DRAFT / above issuer letterhead. */
export const FORMAT_59_LOGO_BOX = {
  x: 386,
  y: 705,
  width: 101.5,
  height: 49,
};

/** Pin DRAFT mark. */
const DRAFT_MARK = { x: 473.2, y: 792.1, size: 11, maxW: 90 };

/** Pin Authorised Signatory under FOR signature. */
const AUTHORISED = { x: 466.4, y: 26.5, size: 8, maxW: 120 };

/**
 * Delivery Agent label — pin paints "DELIVERY AGENT : …" as one run; restamp label
 * alone so org chrome can fill the value stack.
 */
export const FORMAT_59_DELIVERY_AGENT_LABEL = {
  x: 22,
  y: 84.5,
  size: 8,
  maxW: 270,
};

/** Shipment Reference value (pin PLMAAJEA… @463.5,760.5). */
const REF_VALUE = { x: 463.5, y: 760.5, size: 8, maxW: 100 };
const REF_WIPE = { x: 461, y: 756, width: 105, height: 14 };

/** MTD Number value cell (under label @335.5,777.4 / inside chip). */
const BL_VALUE = { x: 430, y: 777, size: 8, maxW: 130 };
const BL_WIPE = { x: 428, y: 773, width: 135, height: 14 };

/** Clear Fresa MTO/DGS crumb under logo — stay below issuer Tel (~670). */
const LETTERHEAD_CRUMB_WIPE = {
  x: 305,
  y: 618,
  width: 265,
  height: 22,
};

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
 * FORMAT_59: DRAFT + Delivery Agent + Authorised; wipe letterhead crumbs; BL/Ref when bound.
 */
export function stampHblDraftFormat59BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat59Code(face.code)) return;

  put(page, fonts, frame, DRAFT_MARK, 'DRAFT', true);
  put(page, fonts, frame, AUTHORISED, 'Authorised Signatory', false);
  put(page, fonts, frame, FORMAT_59_DELIVERY_AGENT_LABEL, 'DELIVERY AGENT :', true);
  wipe(
    page,
    LETTERHEAD_CRUMB_WIPE.x,
    LETTERHEAD_CRUMB_WIPE.y,
    LETTERHEAD_CRUMB_WIPE.width,
    LETTERHEAD_CRUMB_WIPE.height,
    frame,
  );
  wipe(page, REF_WIPE.x, REF_WIPE.y, REF_WIPE.width, REF_WIPE.height, frame);
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);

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
