import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { hblFitWholeWords, hblPrintable } from '../hblShared/hblBoundText';
import { isHblDraftFormat45Code } from './hblDraftFormat45.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_776 logo mark in the right letterhead cell. */
export const FORMAT_45_LOGO_BOX = {
  x: 300,
  y: 661.24,
  width: 275,
  height: 132.76,
};

/** Pin "For Delivery of Goods, please apply to:" — restamp if ocean skip erased it. */
const DELIVERY_APPLY_LABEL = {
  x: 303,
  y: 644.6,
  size: 6,
  maxW: 250,
};

/** Pin "NON NEGOTIABLE" chip (left of B/L No.). */
const NON_NEGOTIABLE = {
  x: 310.5,
  y: 801.9,
  size: 9,
  maxW: 85,
};

/** Combined pin "B/L No. PLMAAJEA…" @402,802.9 — restamp label+live value. */
const BL_CHIP = { x: 402, y: 802.9, size: 9, maxW: 170 };
const BL_CHIP_WIPE = { x: 401, y: 798, width: 172, height: 14 };

/** Pin carrier name under Signed By (CMA CGM @379,36.5). */
const CARRIER_NAME = { x: 379, y: 36.5, size: 7, maxW: 180 };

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
 * FORMAT_45: restore For Delivery / NON NEGOTIABLE labels; B/L No. + carrier
 * name when bound (combined pin B/L glyph; CMA CGM wiped as sample demo).
 */
export function stampHblDraftFormat45BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat45Code(face.code)) return;

  put(
    page,
    fonts,
    frame,
    DELIVERY_APPLY_LABEL,
    'For Delivery of Goods, please apply to:',
    false,
  );
  put(page, fonts, frame, NON_NEGOTIABLE, 'NON NEGOTIABLE', true);

  if (!data.entityBound) return;

  const hbl = printable(values.hblNo || data.hblNo || '');
  if (hbl) {
    wipe(
      page,
      BL_CHIP_WIPE.x,
      BL_CHIP_WIPE.y,
      BL_CHIP_WIPE.width,
      BL_CHIP_WIPE.height,
      frame,
    );
    const line = `B/L No. ${hbl}`;
    let size = BL_CHIP.size;
    while (size > 6 && fonts.latin.widthOfTextAtSize(line, size) > BL_CHIP.maxW) {
      size -= 0.25;
    }
    page.drawText(line, {
      x: BL_CHIP.x,
      y: BL_CHIP.y,
      size,
      font: fonts.latinBold || fonts.latin,
      color: INK,
      maxWidth: BL_CHIP.maxW,
    });
  }

  const carrier = printable(
    values.carrier || data.carrier || data.companyName || '',
  ).slice(0, 40);
  if (carrier) {
    put(page, fonts, frame, CARRIER_NAME, carrier, false);
  }
}
