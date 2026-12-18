import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { hblFitWholeWords, hblPrintable } from '../hblShared/hblBoundText';
import { isHblDraftFormat65Code } from './hblDraftFormat65.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_913 logo above Delivery Agent / legal (measured extract). */
export const FORMAT_65_LOGO_BOX = {
  x: 350,
  y: 660,
  width: 182.3,
  height: 88,
};

/** Pin DRAFT in freight / particulars band (bottom-right). */
const DRAFT_MARK = { x: 474, y: 132.7, size: 12, maxW: 70 };

/** Pin Delivery Agent label — restamp if agent wipes removed it. */
export const FORMAT_65_DELIVERY_AGENT_LABEL = {
  x: 306,
  y: 590.5,
  size: 8,
  maxW: 120,
};

/** HBL value chip (pin "HBL: PLMAAJEA…" @499,753.8). */
const HBL_VALUE = { x: 499, y: 753.8, size: 8, maxW: 90 };
const HBL_WIPE = { x: 498, y: 750, width: 92, height: 12 };

/** Fresa MTO / DGS sample under logo chip row. */
const MTO_WIPE = { x: 350, y: 748, width: 145, height: 14 };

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
 * FORMAT_65: DRAFT + Delivery Agent unbound; wipe Fresa MTO; HBL when bound
 * (measured hblNo fieldSlot sits past the chip; shipper slot on Particulars).
 */
export function stampHblDraftFormat65BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat65Code(face.code)) return;

  put(page, fonts, frame, DRAFT_MARK, 'DRAFT', true);
  put(page, fonts, frame, FORMAT_65_DELIVERY_AGENT_LABEL, 'Delivery Agent', true);
  wipe(page, MTO_WIPE.x, MTO_WIPE.y, MTO_WIPE.width, MTO_WIPE.height, frame);
  wipe(page, HBL_WIPE.x, HBL_WIPE.y, HBL_WIPE.width, HBL_WIPE.height, frame);

  if (!data.entityBound) return;

  const hbl = printable(values.hblNo || data.hblNo || '');
  if (!hbl) return;
  const stamped = `HBL: ${hbl}`;
  let size = HBL_VALUE.size;
  while (size > 6 && fonts.latin.widthOfTextAtSize(stamped, size) > HBL_VALUE.maxW) {
    size -= 0.25;
  }
  page.drawText(stamped, {
    x: HBL_VALUE.x,
    y: HBL_VALUE.y,
    size,
    font: fonts.latinBold || fonts.latin,
    color: INK,
    maxWidth: HBL_VALUE.maxW,
  });
}
