import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { hblFitWholeWords, hblPrintable } from '../hblShared/hblBoundText';
import { isHblDraftFormat43Code } from './hblDraftFormat43.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_754 DRAFT mark under BILL OF LADING title. Logo wipe can nick it. */
const DRAFT_MARK = { x: 302, y: 784.3, size: 10, maxW: 80 };

/** Pin "DRAFT BILL OF LADING" under the Bill/Lading Number chip. */
const DRAFT_BL_LABEL = { x: 476.4, y: 786.5, size: 8, maxW: 95 };

/** Bill/Lading Number value (pin PLMAAJEA… @454,801.5). */
const BL_VALUE = { x: 454, y: 801.5, size: 7, maxW: 115 };
const BL_CHIP_WIPE = { x: 453, y: 797, width: 118, height: 12 };

/** Pin section label — restamp if agent value wipes removed it. */
const DELIVERY_AGENT_LABEL = {
  x: 23,
  y: 165.5,
  size: 7,
  maxW: 120,
};

/** Pin logo box — kept for tests / callers. */
export const FORMAT_43_LOGO_BOX = { x: 363, y: 702, width: 149.1, height: 72 };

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
 * FORMAT_43: keep DRAFT / DRAFT BILL OF LADING after logo wipe; restore Delivery
 * Agent label; Bill/Lading Number value when bound (measured hblNo fieldSlot
 * wrongly sits on legal text @373,646.4).
 */
export function stampHblDraftFormat43BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat43Code(face.code)) return;

  put(page, fonts, frame, DRAFT_MARK, 'DRAFT', true);
  put(page, fonts, frame, DRAFT_BL_LABEL, 'DRAFT BILL OF LADING', false);
  put(page, fonts, frame, DELIVERY_AGENT_LABEL, 'Delivery Agent', true);

  if (!data.entityBound) return;

  const hbl = printable(values.hblNo || data.hblNo || '');
  if (!hbl) return;
  wipe(
    page,
    BL_CHIP_WIPE.x,
    BL_CHIP_WIPE.y,
    BL_CHIP_WIPE.width,
    BL_CHIP_WIPE.height,
    frame,
  );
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
