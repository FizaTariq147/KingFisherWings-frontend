import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { hblFitWholeWords, hblPrintable } from '../hblShared/hblBoundText';
import { isHblDraftFormat64Code } from './hblDraftFormat64.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_909 logo mark (top-right letterhead above Bill of Lading title). */
export const FORMAT_64_LOGO_BOX = {
  x: 384,
  y: 741,
  width: 107.7,
  height: 52,
};

/** Pin DRAFT mark (top centre, outside outer border). */
const DRAFT_MARK = { x: 275, y: 808.4, size: 9, maxW: 70 };

/** B/L - No. value cell (label stays from face). Pin PLMAAJEA… @489.5,549.5. */
const BL_VALUE = { x: 489.5, y: 549.5, size: 8, maxW: 80 };
const BL_WIPE = { x: 488, y: 546, width: 82, height: 12 };

/** Pin section label — restamp if agent value wipes / overlap skip removed it. */
export const FORMAT_64_DELIVERY_AGENT_LABEL = {
  x: 303,
  y: 650.7,
  size: 7,
  maxW: 120,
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
 * FORMAT_64: keep DRAFT after logo wipe; restore Delivery Agent label; restamp
 * B/L - No. when bound (sample PLMAAJEA… skipped by hblDemoLeftover; measured
 * hblNo fieldSlot sits on the Bill of Lading title @376,696.6).
 */
export function stampHblDraftFormat64BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat64Code(face.code)) return;

  put(page, fonts, frame, DRAFT_MARK, 'DRAFT', true);
  put(page, fonts, frame, FORMAT_64_DELIVERY_AGENT_LABEL, 'Delivery Agent', true);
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
