import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat69Code } from './hblDraftFormat69.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_931 logo mid-right above Place of Receipt (IMG cm). */
export const FORMAT_69_LOGO_BOX = {
  x: 300,
  y: 612.95,
  width: 271,
  height: 128.05,
};

/** Pin DRAFT top-right. */
const DRAFT_MARK = { x: 521.4, y: 801.9, size: 14, maxW: 55 };

/** Pin NOT NEGOTIABLE underline band. */
const NOT_NEGOTIABLE = {
  x: 23,
  y: 792.6,
  size: 6,
  maxW: 260,
};

/** Pin Delivery Agent label (bottom LEFT). */
export const FORMAT_69_DELIVERY_AGENT_LABEL = {
  x: 23,
  y: 180.4,
  size: 8,
  maxW: 120,
};

/** Bill of Lading Number value (pin PLMAAJEA… @303,538.4). */
const BL_VALUE = { x: 303, y: 538.4, size: 9, maxW: 130 };
const BL_WIPE = { x: 302, y: 535, width: 135, height: 14 };

/** Routing value slots — clamp long live strings into pin cells. */
const POL = { x: 163, y: 539.5, size: 8, maxW: 130 };
const VESSEL = { x: 22, y: 512.5, size: 7, maxW: 135 };
const POD = { x: 163, y: 511.4, size: 8, maxW: 130 };
const MOVE = { x: 442, y: 511.4, size: 8, maxW: 120 };

function printable(text: string): string {
  return String(text || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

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
  const cleaned = printable(text).slice(0, 64);
  if (!cleaned) return;
  wipe(page, slot.x - 1, slot.y - 1, slot.maxW + 2, slot.size + 3, frame);
  let size = slot.size;
  while (size > 5.5 && fonts.latin.widthOfTextAtSize(cleaned, size) > slot.maxW) {
    size -= 0.25;
  }
  page.drawText(cleaned, {
    x: slot.x,
    y: slot.y,
    size,
    font: bold && fonts.latinBold ? fonts.latinBold : fonts.latin,
    color: INK,
  });
}

/**
 * FORMAT_69: DRAFT + NOT NEGOTIABLE + Delivery Agent unbound; BL + routing when bound
 * (hblNo fieldSlot sits on label; shipper fieldSlot on cargo).
 */
export function stampHblDraftFormat69BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat69Code(face.code)) return;

  put(page, fonts, frame, DRAFT_MARK, 'DRAFT', true);
  put(
    page,
    fonts,
    frame,
    NOT_NEGOTIABLE,
    "NOT NEGOTIABLE UNLESS CONSIGNEE 'TO ORDER'",
    false,
  );
  put(page, fonts, frame, FORMAT_69_DELIVERY_AGENT_LABEL, 'Delivery Agent', false);
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);

  if (!data.entityBound) return;

  const hbl = printable(values.hblNo || data.hblNo || '');
  if (hbl) put(page, fonts, frame, BL_VALUE, hbl.slice(0, 28), true);

  const pol = printable(
    data.portOfLoading || values.portOfLoading || data.departure || values.departure || '',
  );
  if (pol) put(page, fonts, frame, POL, pol, false);

  const vesselRaw = printable(
    data.flightDate ||
      values.flightDate ||
      data.carrier ||
      values.carrier ||
      data.byCarrier ||
      '',
  );
  if (vesselRaw) put(page, fonts, frame, VESSEL, vesselRaw.slice(0, 36), false);

  const pod = printable(
    data.portOfDischarge ||
      values.portOfDischarge ||
      data.destination ||
      values.destination ||
      '',
  );
  if (pod) put(page, fonts, frame, POD, pod, false);

  // Type of Move — keep pin FCL when no live move field.
  const move = printable(values.containerType || data.containerType || '');
  if (move) put(page, fonts, frame, MOVE, move.slice(0, 12), false);
}
