import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { hblFitWholeWords, hblPrintable } from '../hblShared/hblBoundText';
import { isHblDraftFormat49Code } from './hblDraftFormat49.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_787 logo mark under Notify / above HOUSE BILL title. */
export const FORMAT_49_LOGO_BOX = {
  x: 361,
  y: 631,
  width: 151.2,
  height: 73,
};

/** Pin "For Delivery of Goods Please Apply to" — restamp if agent wipes removed it. */
const FOR_DELIVERY_LABEL = {
  x: 22,
  y: 92.5,
  size: 8,
  maxW: 220,
};

/** Pin "For and on behalf of" label above signature value. */
const FOR_BEHALF_LABEL = {
  x: 403,
  y: 113.5,
  size: 8,
  maxW: 150,
};

/** Pin "As Agent" under signature. */
const AS_AGENT = { x: 403, y: 24.4, size: 8, maxW: 80 };

/** BL No. value (pin PLMAAJEA… @303,778.4). */
const BL_VALUE = { x: 303, y: 778.4, size: 9, maxW: 120 };
const BL_CHIP_WIPE = { x: 302, y: 774, width: 125, height: 14 };

/** Fresa Mumbai phone crumb under logo. */
const LETTERHEAD_PHONE_WIPE = { x: 318, y: 585, width: 240, height: 10 };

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
 * FORMAT_49: restore For Delivery / For and on behalf of / As Agent; wipe Fresa
 * phone crumb; BL value when bound.
 */
export function stampHblDraftFormat49BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat49Code(face.code)) return;

  wipe(
    page,
    LETTERHEAD_PHONE_WIPE.x,
    LETTERHEAD_PHONE_WIPE.y,
    LETTERHEAD_PHONE_WIPE.width,
    LETTERHEAD_PHONE_WIPE.height,
    frame,
  );
  put(page, fonts, frame, FOR_DELIVERY_LABEL, 'For Delivery of Goods Please Apply to', true);
  put(page, fonts, frame, FOR_BEHALF_LABEL, 'For and on behalf of', false);
  put(page, fonts, frame, AS_AGENT, 'As Agent', false);

  if (!data.entityBound) return;

  const hbl = printable(values.hblNo || data.hblNo || '');
  if (hbl) {
    wipe(page, BL_CHIP_WIPE.x, BL_CHIP_WIPE.y, BL_CHIP_WIPE.width, BL_CHIP_WIPE.height, frame);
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
}
