import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { hblFitWholeWords, hblPrintable } from '../hblShared/hblBoundText';
import { isHblDraftFormat48Code } from './hblDraftFormat48.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_786 logo mark (right letterhead above RECEIVED). */
export const FORMAT_48_LOGO_BOX = {
  x: 302,
  y: 661.8,
  width: 265,
  height: 125.2,
};

/** Pin DRAFT mark — logo wipe can nick it. */
const DRAFT_MARK = { x: 537.7, y: 810, size: 10, maxW: 40 };

/** Pin Delivery Agent label — restamp if agent wipes removed it. */
const DELIVERY_AGENT_LABEL = {
  x: 22,
  y: 182.4,
  size: 8,
  maxW: 120,
};

/** BL No. value (pin PLMAAJEA… @488,795.5). */
const BL_VALUE = { x: 488, y: 795.5, size: 8, maxW: 85 };
const BL_CHIP_WIPE = { x: 487, y: 792, width: 86, height: 12 };

/** Booking / reference value (pin B/EXP… @345,795.5). */
const REF_VALUE = { x: 345, y: 795.5, size: 8, maxW: 95 };
const REF_WIPE = { x: 344, y: 792, width: 96, height: 12 };

/** Fresa footer crumb — never copy. */
const FRESA_EMAIL_WIPE = { x: 240, y: 20, width: 160, height: 12 };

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
 * FORMAT_48: restore DRAFT + Delivery Agent; wipe Fresa footer email; BL/Booking
 * when bound (fieldSlots sit on title/chip labels).
 */
export function stampHblDraftFormat48BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat48Code(face.code)) return;

  wipe(
    page,
    FRESA_EMAIL_WIPE.x,
    FRESA_EMAIL_WIPE.y,
    FRESA_EMAIL_WIPE.width,
    FRESA_EMAIL_WIPE.height,
    frame,
  );
  put(page, fonts, frame, DRAFT_MARK, 'DRAFT', true);
  put(page, fonts, frame, DELIVERY_AGENT_LABEL, 'Delivery Agent', true);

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
