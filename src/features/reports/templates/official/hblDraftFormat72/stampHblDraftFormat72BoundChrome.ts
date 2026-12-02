import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat72Code } from './hblDraftFormat72.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_943 small top-left mark (IMG cm). */
export const FORMAT_72_LOGO_BOX = {
  x: 21,
  y: 793,
  width: 58,
  height: 28,
};

/** Pin FOR DELIVERY label — restamp if agent wipes nick it. */
export const FORMAT_72_DELIVERY_AGENT_LABEL = {
  x: 303,
  y: 632.5,
  size: 6,
  maxW: 260,
};

/** BOOKING NO value (pin B/EXP… @303,768.5). */
const BOOKING_VALUE = { x: 303, y: 768.5, size: 8, maxW: 130 };
const BOOKING_WIPE = { x: 302, y: 765, width: 135, height: 12 };

/** BILL OF LADING NO value (pin PLMAAJEA… @445,768.5). */
const BL_VALUE = { x: 445, y: 768.5, size: 8, maxW: 120 };
const BL_WIPE = { x: 444, y: 765, width: 125, height: 12 };

/** Routing clamps. */
const PLACE_RECEIPT = { x: 164, y: 540.5, size: 7, maxW: 130 };
const VESSEL = { x: 23, y: 513.5, size: 7, maxW: 135 };
const POL = { x: 164, y: 512.5, size: 7, maxW: 130 };
const POD = { x: 23, y: 485.4, size: 7, maxW: 135 };
const FREIGHT_AT = { x: 303, y: 491.4, size: 7, maxW: 120 };
const MOVE = { x: 436, y: 491.4, size: 7, maxW: 120 };

/** Pin BY / AS CARRIER labels (no org name on pin). */
const BY_LABEL = { x: 305, y: 53.5, size: 8, maxW: 40 };
const AS_CARRIER = { x: 409.1, y: 40.5, size: 8, maxW: 90 };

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
  while (size > 5 && fonts.latin.widthOfTextAtSize(cleaned, size) > slot.maxW) {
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
 * FORMAT_72: FOR DELIVERY + BY/AS CARRIER unbound; BOOKING/BL + routing when bound.
 */
export function stampHblDraftFormat72BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat72Code(face.code)) return;

  put(
    page,
    fonts,
    frame,
    FORMAT_72_DELIVERY_AGENT_LABEL,
    'FOR DELIVERY OF GOODS PLEASE PRESENT DOCUMENTS TO:',
    false,
  );
  put(page, fonts, frame, BY_LABEL, 'BY', false);
  put(page, fonts, frame, AS_CARRIER, 'AS CARRIER', false);
  wipe(page, BOOKING_WIPE.x, BOOKING_WIPE.y, BOOKING_WIPE.width, BOOKING_WIPE.height, frame);
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);

  if (!data.entityBound) return;

  const booking = printable(
    values.referenceNo || data.referenceNo || values.jobNumber || data.jobNumber || '',
  );
  if (booking) put(page, fonts, frame, BOOKING_VALUE, booking.slice(0, 28), true);

  const hbl = printable(values.hblNo || data.hblNo || '');
  if (hbl) put(page, fonts, frame, BL_VALUE, hbl.slice(0, 24), true);

  const pol = printable(
    data.portOfLoading || values.portOfLoading || data.departure || values.departure || '',
  );
  if (pol) {
    put(page, fonts, frame, PLACE_RECEIPT, pol, false);
    put(page, fonts, frame, POL, pol, false);
  }

  const pod = printable(
    data.portOfDischarge ||
      values.portOfDischarge ||
      data.destination ||
      values.destination ||
      '',
  );
  if (pod) put(page, fonts, frame, POD, pod, false);

  const vesselRaw = printable(
    data.flightDate ||
      values.flightDate ||
      data.carrier ||
      values.carrier ||
      data.byCarrier ||
      '',
  );
  if (vesselRaw) put(page, fonts, frame, VESSEL, vesselRaw.slice(0, 36), false);

  const freightAt = printable(values.freightPayableAt || data.freightPayableAt || '');
  if (freightAt) put(page, fonts, frame, FREIGHT_AT, freightAt.slice(0, 24), false);

  const move = printable(values.containerType || data.containerType || '');
  if (move) put(page, fonts, frame, MOVE, move.slice(0, 12), false);
}
