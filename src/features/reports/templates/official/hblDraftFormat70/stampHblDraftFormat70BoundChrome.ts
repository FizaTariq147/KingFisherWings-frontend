import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat70Code } from './hblDraftFormat70.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/** Pin has no logo image — keep null; do not invent a letterhead mark. */
export const FORMAT_70_LOGO_BOX = null;

/** Pin "BL Status DRAFT" in particulars band. */
const BL_STATUS_DRAFT = { x: 300, y: 151.6, size: 10, maxW: 160 };

/** Pin Delivery Agent label (bottom LEFT). */
export const FORMAT_70_DELIVERY_AGENT_LABEL = {
  x: 24,
  y: 97.5,
  size: 7,
  maxW: 120,
};

/** Pin Authorised Signatory under For. */
const AUTHORISED = { x: 505.1, y: 40.5, size: 7, maxW: 90 };

/** BL / MTD No. value (pin PLMAAJEA… @465.5,791.5). */
const BL_VALUE = { x: 465.5, y: 791.5, size: 8, maxW: 100 };
const BL_WIPE = { x: 464, y: 788, width: 102, height: 12 };

/** Shipping Reference No. value (pin CEXP… @473.3,776.5). */
const REF_VALUE = { x: 473.3, y: 776.5, size: 8, maxW: 95 };
const REF_WIPE = { x: 472, y: 773, width: 97, height: 12 };

/** Routing value slots — clamp long live strings into pin cells. */
const PLACE_ACCEPT = { x: 22, y: 554.5, size: 7, maxW: 135 };
const POL = { x: 164, y: 554.5, size: 7, maxW: 130 };
const POD = { x: 22, y: 526.5, size: 7, maxW: 135 };
const PLACE_DELIVERY = { x: 164, y: 525.5, size: 7, maxW: 130 };
const VESSEL = { x: 22, y: 498.5, size: 7, maxW: 135 };
const MOVE = { x: 303, y: 498.5, size: 7, maxW: 120 };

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
 * FORMAT_70: BL Status DRAFT + Delivery Agent + Authorised unbound;
 * BL/Ref + routing when bound (no logo — pin has none).
 */
export function stampHblDraftFormat70BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat70Code(face.code)) return;

  put(page, fonts, frame, BL_STATUS_DRAFT, 'BL Status DRAFT', true);
  put(page, fonts, frame, FORMAT_70_DELIVERY_AGENT_LABEL, 'Delivery Agent :', false);
  put(page, fonts, frame, AUTHORISED, 'Authorised Signatory', false);
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  wipe(page, REF_WIPE.x, REF_WIPE.y, REF_WIPE.width, REF_WIPE.height, frame);

  if (!data.entityBound) return;

  const hbl = printable(values.hblNo || data.hblNo || '');
  if (hbl) put(page, fonts, frame, BL_VALUE, hbl.slice(0, 24), true);

  const ref = printable(values.referenceNo || data.referenceNo || data.jobNumber || '');
  if (ref) put(page, fonts, frame, REF_VALUE, ref.slice(0, 22), false);

  const pol = printable(
    data.portOfLoading || values.portOfLoading || data.departure || values.departure || '',
  );
  if (pol) {
    put(page, fonts, frame, PLACE_ACCEPT, pol, false);
    put(page, fonts, frame, POL, pol, false);
  }

  const pod = printable(
    data.portOfDischarge ||
      values.portOfDischarge ||
      data.destination ||
      values.destination ||
      '',
  );
  if (pod) {
    put(page, fonts, frame, POD, pod, false);
    put(page, fonts, frame, PLACE_DELIVERY, pod, false);
  }

  const vesselRaw = printable(
    data.flightDate ||
      values.flightDate ||
      data.carrier ||
      values.carrier ||
      data.byCarrier ||
      '',
  );
  if (vesselRaw) put(page, fonts, frame, VESSEL, vesselRaw.slice(0, 36), false);

  const move = printable(values.containerType || data.containerType || '');
  if (move) put(page, fonts, frame, MOVE, move.slice(0, 12), false);
}
