import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat67Code } from './hblDraftFormat67.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_915 logo above Taken-in-charge (measured extract). */
export const FORMAT_67_LOGO_BOX = {
  x: 318,
  y: 656,
  width: 236,
  height: 114,
};

/** Pin DRAFT next to MULTIMODAL title. */
const DRAFT_MARK = { x: 473.2, y: 809.1, size: 11, maxW: 60 };

/** Pin Delivery Agent label. */
export const FORMAT_67_DELIVERY_AGENT_LABEL = {
  x: 304,
  y: 566.5,
  size: 8,
  maxW: 120,
};

/** MTD Number value (pin PLMAAJEA… @465.5,791.5). */
const MTD_VALUE = { x: 465.5, y: 791.5, size: 8, maxW: 100 };
const MTD_WIPE = { x: 464, y: 788, width: 105, height: 12 };

/** Shipment Reference value (pin B/EXP… @470.2,776.5). */
const REF_VALUE = { x: 470.2, y: 776.5, size: 8, maxW: 95 };
const REF_WIPE = { x: 469, y: 773, width: 100, height: 12 };

/** Left routing value cells (pin baselines). Clamp long live strings into columns. */
const PLACE_RECEIPT = { x: 164, y: 553.5, size: 8, maxW: 130 };
const VESSEL = { x: 22, y: 526.5, size: 7, maxW: 85 };
const VOYAGE = { x: 112, y: 526.5, size: 7, maxW: 44 };
const POL = { x: 164, y: 524.5, size: 8, maxW: 130 };
const POD = { x: 22, y: 497.4, size: 8, maxW: 130 };
const PLACE_DELIVERY = { x: 164, y: 497.4, size: 8, maxW: 130 };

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
 * FORMAT_67: DRAFT + Delivery Agent unbound; MTD/Ref + routing values when bound
 * (measured referenceNo sits on label; shipper fieldSlot on Particulars).
 */
export function stampHblDraftFormat67BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat67Code(face.code)) return;

  put(page, fonts, frame, DRAFT_MARK, 'DRAFT', true);
  put(page, fonts, frame, FORMAT_67_DELIVERY_AGENT_LABEL, 'Delivery Agent', true);
  wipe(page, MTD_WIPE.x, MTD_WIPE.y, MTD_WIPE.width, MTD_WIPE.height, frame);
  wipe(page, REF_WIPE.x, REF_WIPE.y, REF_WIPE.width, REF_WIPE.height, frame);

  if (!data.entityBound) return;

  const mtd = printable(values.hblNo || data.hblNo || '');
  if (mtd) put(page, fonts, frame, MTD_VALUE, mtd.slice(0, 28), true);

  const ref = printable(values.referenceNo || data.referenceNo || '');
  if (ref) put(page, fonts, frame, REF_VALUE, ref.slice(0, 28), false);

  // Catalogue maps pol→departure, pod→destination, vesselFlight→flightDate/carrier.
  const receipt = printable(
    data.placeOfReceipt || values.placeOfReceipt || data.departure || values.departure || '',
  );
  if (receipt) put(page, fonts, frame, PLACE_RECEIPT, receipt, false);

  const vesselRaw = printable(
    data.flightDate ||
      values.flightDate ||
      data.carrier ||
      values.carrier ||
      data.byCarrier ||
      '',
  );
  if (vesselRaw) {
    const parts = vesselRaw.split(/\s*\/\s*/);
    put(page, fonts, frame, VESSEL, (parts[0] || vesselRaw).slice(0, 24), false);
    if (parts[1]) put(page, fonts, frame, VOYAGE, parts[1].slice(0, 12), false);
  }

  const pol = printable(
    data.portOfLoading || values.portOfLoading || data.departure || values.departure || '',
  );
  if (pol) put(page, fonts, frame, POL, pol, false);

  const pod = printable(
    data.portOfDischarge ||
      values.portOfDischarge ||
      data.destination ||
      values.destination ||
      '',
  );
  if (pod) {
    put(page, fonts, frame, POD, pod, false);
    const delivery = printable(
      data.placeOfDelivery || values.placeOfDelivery || pod,
    );
    put(page, fonts, frame, PLACE_DELIVERY, delivery, false);
  }
}
