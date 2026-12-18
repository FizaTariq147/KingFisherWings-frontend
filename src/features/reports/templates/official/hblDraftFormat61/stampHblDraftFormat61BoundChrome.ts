import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { hblFitWholeWords, hblPrintable } from '../hblShared/hblBoundText';
import { isHblDraftFormat61Code } from './hblDraftFormat61.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_887 logo above Delivery Agent (measured logo was null). */
export const FORMAT_61_LOGO_BOX = {
  x: 303,
  y: 618,
  width: 265.1,
  height: 128,
};

/** Pin DRAFT mark (right of BILL OF LADING title). */
const DRAFT_MARK = { x: 459.7, y: 775.6, size: 14, maxW: 90 };

/** Pin Delivery Agent label. */
export const FORMAT_61_DELIVERY_AGENT_LABEL = {
  x: 303,
  y: 607.5,
  size: 7,
  maxW: 160,
};

/** Bill of Lading No value (pin PLMAAJEA… @500,760.5 — same row as label). */
const BL_VALUE = { x: 500, y: 760.5, size: 7, maxW: 70 };
const BL_CHIP_WIPE = { x: 498, y: 756, width: 74, height: 14 };

/** Shipment Reference value row under BL (pin label @406.3,750.5; sample empty). */
const REF_VALUE = { x: 500, y: 750.5, size: 7, maxW: 70 };
const REF_CHIP_WIPE = { x: 498, y: 746, width: 74, height: 14 };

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
 * FORMAT_61: DRAFT + Delivery Agent unbound; wipe BL/Ref demos; stamp when bound.
 * Pin has no signature line — do not invent By/For.
 */
export function stampHblDraftFormat61BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat61Code(face.code)) return;

  put(page, fonts, frame, DRAFT_MARK, 'DRAFT', true);
  put(page, fonts, frame, FORMAT_61_DELIVERY_AGENT_LABEL, 'Delivery Agent', true);
  wipe(
    page,
    BL_CHIP_WIPE.x,
    BL_CHIP_WIPE.y,
    BL_CHIP_WIPE.width,
    BL_CHIP_WIPE.height,
    frame,
  );
  wipe(
    page,
    REF_CHIP_WIPE.x,
    REF_CHIP_WIPE.y,
    REF_CHIP_WIPE.width,
    REF_CHIP_WIPE.height,
    frame,
  );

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
