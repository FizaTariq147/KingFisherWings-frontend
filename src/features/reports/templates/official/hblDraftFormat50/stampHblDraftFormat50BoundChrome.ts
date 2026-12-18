import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { hblFitWholeWords, hblPrintable } from '../hblShared/hblBoundText';
import { isHblDraftFormat50Code } from './hblDraftFormat50.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_789 logo mark beside CARRIER letterhead. */
export const FORMAT_50_LOGO_BOX = {
  x: 301,
  y: 698.7,
  width: 69,
  height: 33.3,
};

/** Pin "DESTINATION AGENT -" — restamp if agent wipes removed it. */
const DESTINATION_AGENT_LABEL = {
  x: 302,
  y: 646.5,
  size: 7,
  maxW: 140,
};

/** Pin "(as agents on behalf of carrier)" under For signature. */
const AS_AGENTS = {
  x: 256,
  y: 25.5,
  size: 7,
  maxW: 180,
};

/** B/L No. value (pin PLMAAJEA… @449,780.5). */
const BL_VALUE = { x: 449, y: 780.5, size: 7, maxW: 115 };
const BL_CHIP_WIPE = { x: 448, y: 776, width: 120, height: 12 };

/** Fresa Mumbai / phone crumbs under CARRIER name. */
const CARRIER_CRUMB_WIPE = { x: 370, y: 688, width: 200, height: 40 };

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
 * FORMAT_50: restore Destination Agent label + as-agents line; wipe Fresa
 * carrier crumbs; BL value when bound.
 */
export function stampHblDraftFormat50BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat50Code(face.code)) return;

  wipe(
    page,
    CARRIER_CRUMB_WIPE.x,
    CARRIER_CRUMB_WIPE.y,
    CARRIER_CRUMB_WIPE.width,
    CARRIER_CRUMB_WIPE.height,
    frame,
  );
  put(page, fonts, frame, DESTINATION_AGENT_LABEL, 'DESTINATION AGENT -', true);
  put(page, fonts, frame, AS_AGENTS, '(as agents on behalf of carrier)', false);

  if (!data.entityBound) return;

  const hbl = printable(values.hblNo || data.hblNo || '');
  if (hbl) {
    wipe(page, BL_CHIP_WIPE.x, BL_CHIP_WIPE.y, BL_CHIP_WIPE.width, BL_CHIP_WIPE.height, frame);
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
}
