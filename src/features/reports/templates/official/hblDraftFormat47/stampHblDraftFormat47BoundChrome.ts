import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { hblFitWholeWords, hblPrintable } from '../hblShared/hblBoundText';
import { isHblDraftFormat47Code } from './hblDraftFormat47.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_785 logo mark. */
export const FORMAT_47_LOGO_BOX = {
  x: 385,
  y: 721,
  width: 101.5,
  height: 49,
};

/** Pin Delivery Agent label — restamp if agent wipes removed it. */
const DELIVERY_AGENT_LABEL = {
  x: 304,
  y: 566.5,
  size: 8,
  maxW: 120,
};

/** MTD Number value (pin PLMAAJEA… @465.5,791.5). */
const MTD_VALUE = { x: 465.5, y: 791.5, size: 8, maxW: 100 };
const MTD_WIPE = { x: 464, y: 788, width: 105, height: 12 };

/** Shipment Reference value (pin B/EXP… @470.2,776.5). */
const REF_VALUE = { x: 470.2, y: 776.5, size: 8, maxW: 95 };
const REF_WIPE = { x: 469, y: 773, width: 100, height: 12 };

/** Fresa MTO registration under letterhead — never copy. */
const REGISTRATION_WIPE = { x: 304, y: 656, width: 265, height: 12 };

/** Fresa Mumbai / phone letterhead crumbs under logo. */
const LETTERHEAD_CONTACT_WIPE = { x: 304, y: 688, width: 265, height: 40 };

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
 * FORMAT_47: restore Delivery Agent label; wipe Fresa registration / Mumbai
 * letterhead; MTD No + Shipment Ref when bound (fieldSlots miss hblNo).
 */
export function stampHblDraftFormat47BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat47Code(face.code)) return;

  wipe(
    page,
    LETTERHEAD_CONTACT_WIPE.x,
    LETTERHEAD_CONTACT_WIPE.y,
    LETTERHEAD_CONTACT_WIPE.width,
    LETTERHEAD_CONTACT_WIPE.height,
    frame,
  );
  wipe(
    page,
    REGISTRATION_WIPE.x,
    REGISTRATION_WIPE.y,
    REGISTRATION_WIPE.width,
    REGISTRATION_WIPE.height,
    frame,
  );
  put(page, fonts, frame, DELIVERY_AGENT_LABEL, 'Delivery Agent', true);

  if (!data.entityBound) return;

  const hbl = printable(values.hblNo || data.hblNo || '');
  if (hbl) {
    wipe(page, MTD_WIPE.x, MTD_WIPE.y, MTD_WIPE.width, MTD_WIPE.height, frame);
    let size = MTD_VALUE.size;
    while (size > 6 && fonts.latin.widthOfTextAtSize(hbl, size) > MTD_VALUE.maxW) {
      size -= 0.25;
    }
    page.drawText(hbl, {
      x: MTD_VALUE.x,
      y: MTD_VALUE.y,
      size,
      font: fonts.latinBold || fonts.latin,
      color: INK,
      maxWidth: MTD_VALUE.maxW,
    });
  }

  const ref = printable(values.referenceNo || data.referenceNo || '');
  if (ref) {
    wipe(page, REF_WIPE.x, REF_WIPE.y, REF_WIPE.width, REF_WIPE.height, frame);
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
