import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat120Code } from './hblDraftFormat120.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_1211 logo (IMG cm @20×854 124.29×60) top-left above EXPORTER. */
export const FORMAT_120_LOGO_BOX = {
  x: 20,
  y: 854,
  width: 124.29,
  height: 60,
};

/** Pin "DESTINATION AGENT / EXPORT INSTRCTION" — restamp if agent wipes nick it. */
export const FORMAT_120_DESTINATION_AGENT_LABEL = {
  x: 301,
  y: 706.5,
  size: 7,
  maxW: 200,
};

/** Bill of Lading Number value (pin NSAJED… @442,830.5). */
const BL_VALUE = { x: 442, y: 830.5, size: 7, maxW: 125 };
const BL_WIPE = { x: 440, y: 826, width: 130, height: 14 };

/** Bottom B/L NO. value (pin NSAJED… @472,34.7). */
const BL_BOTTOM = { x: 472, y: 34.7, size: 7, maxW: 100 };
const BL_BOTTOM_WIPE = { x: 470, y: 30, width: 100, height: 12 };

/** Booking No. value (pin BOM/EXP… @303,830.5). */
const BOOKING_VALUE = { x: 303, y: 830.5, size: 7, maxW: 125 };
const BOOKING_WIPE = { x: 301, y: 826, width: 130, height: 14 };

/** Left routing value cells (pin rpm_ref_1211). */
const PLACE_RECEIPT = { x: 162, y: 624.5, size: 7, maxW: 130 };
const VESSEL = { x: 23, y: 595.5, size: 7, maxW: 130 };
const POL = { x: 162, y: 595.5, size: 7, maxW: 130 };
const POD = { x: 23, y: 567.5, size: 7, maxW: 130 };
/** Place of Delivery — maxW enough for full POD string (lesson i). */
const PLACE_DELIVERY = { x: 162, y: 567.5, size: 7, maxW: 135 };
const TYPE_OF_MOVE = { x: 303, y: 566.5, size: 8, maxW: 50 };

/** Cargo band (pin rpm_ref_1211 under H 534.5). */
const MARKS = { x: 23, y: 526.5, size: 7, maxW: 90 };
const PACKAGES = { x: 118, y: 526.5, size: 7, maxW: 90 };
const PACKAGES_ONLY = { x: 118, y: 517.1, size: 7, maxW: 40 };
const COMMODITY = { x: 217, y: 525.5, size: 7, maxW: 195 };
const GROSS = { x: 432, y: 523.9, size: 7, maxW: 70 };
const MEASUREMENT = { x: 509, y: 523.9, size: 7, maxW: 55 };

/** Container / seal under CONTAINER NO / SEAL. */
const CONTAINER = { x: 23, y: 470.2, size: 7, maxW: 90 };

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
  const cleaned = printable(text).slice(0, 72);
  if (!cleaned) return;
  wipe(page, slot.x - 1, slot.y - 1, slot.maxW + 2, slot.size + 3, frame);
  let size = slot.size;
  let draw = cleaned;
  while (size > 5 && fonts.latin.widthOfTextAtSize(draw, size) > slot.maxW) {
    size -= 0.25;
  }
  while (draw.length > 1 && fonts.latin.widthOfTextAtSize(draw, size) > slot.maxW) {
    draw = draw.slice(0, -1);
  }
  page.drawText(draw, {
    x: slot.x,
    y: slot.y,
    size,
    font: bold && fonts.latinBold ? fonts.latinBold : fonts.latin,
    color: INK,
  });
}

/** GW 3 decimals when numeric (lesson i / Format-118). */
function formatKg(raw: string): string {
  const cleaned = printable(raw).replace(/,/g, '');
  if (!cleaned) return '';
  if (/kgs?/i.test(cleaned) && /\.\d{3}/.test(cleaned)) return cleaned;
  const num = Number(cleaned.replace(/[^\d.-]/g, ''));
  if (!Number.isFinite(num)) return cleaned;
  return `${num.toLocaleString('en-US', {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  })} KGS`;
}

function formatMeasurement(raw: string): string {
  const cleaned = printable(raw).replace(/,/g, '');
  if (!cleaned) return '';
  if (/cbm/i.test(cleaned)) return cleaned;
  const num = Number(cleaned);
  if (!Number.isFinite(num)) return cleaned;
  return String(num);
}

const PACKAGE_WORDS = [
  'ZERO',
  'ONE',
  'TWO',
  'THREE',
  'FOUR',
  'FIVE',
  'SIX',
  'SEVEN',
  'EIGHT',
  'NINE',
  'TEN',
];

/** Pin style "(THREE) 3 PACKAGES" / "ONLY". */
function formatPackages(raw: string): { line1: string; line2: string } {
  const cleaned = printable(raw);
  if (!cleaned) return { line1: '', line2: '' };
  if (/\(\s*[A-Z]+\s*\)/i.test(cleaned) && /pkg|package/i.test(cleaned)) {
    return { line1: cleaned.slice(0, 28), line2: 'ONLY' };
  }
  const num = Number(cleaned.replace(/[^\d]/g, ''));
  if (!Number.isFinite(num) || num < 0) {
    return { line1: cleaned.slice(0, 28), line2: /only/i.test(cleaned) ? '' : 'ONLY' };
  }
  const word = PACKAGE_WORDS[num];
  const line1 = word
    ? `(${word}) ${num} PACKAGE${num === 1 ? '' : 'S'}`
    : `${num} PACKAGES`;
  return { line1: line1.slice(0, 28), line2: 'ONLY' };
}

/**
 * Mode cell is FCL/LCL (pin FCL) — never incoterm/FREIGHT PREPAID.
 */
function resolveMode(
  values: Record<string, string>,
  data: OfficialFaceData,
  containerRaw: string,
): string {
  const explicit = printable(
    values.mode ||
      (data as { mode?: string }).mode ||
      values.movement ||
      values.serviceType ||
      values.containerType ||
      data.containerType ||
      '',
  );
  const fromExplicit = explicit.match(/\b(FCL|LCL)\b/i)?.[1];
  if (fromExplicit) return fromExplicit.toUpperCase();
  if (containerRaw && /\b\d{2}'?\s*(?:DC|HC|OT|FL|RF|FLAT|GP|HQ|DV|RH)?\b/i.test(containerRaw)) {
    return 'FCL';
  }
  if (
    explicit &&
    !/\b(PREPAID|COLLECT|FREIGHT|FOB|CIF|CFR|EXW|FCA|CPT|CIP|DAP|DPU|DDP)\b/i.test(explicit)
  ) {
    return explicit.slice(0, 8);
  }
  return '';
}

/**
 * Restamp BL (top + bottom) after logo / section restroke (page-loop has `data` only).
 */
export function stampHblDraftFormat120BlValue(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values?: Record<string, string> | null,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat120Code(face.code) || !data.entityBound) return;
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  wipe(page, BL_BOTTOM_WIPE.x, BL_BOTTOM_WIPE.y, BL_BOTTOM_WIPE.width, BL_BOTTOM_WIPE.height, frame);
  const hbl = printable(values?.hblNo || data.hblNo || '');
  if (hbl) {
    put(page, fonts, frame, BL_VALUE, hbl.slice(0, 28), true);
    put(page, fonts, frame, BL_BOTTOM, hbl.slice(0, 24), false);
  }
}

/**
 * FORMAT_120: DESTINATION AGENT unbound;
 * BL + booking + routing + cargo when bound (hblDemoLeftover wipes pin demo).
 * Org chrome lives ONLY in DESTINATION AGENT — never in title letterhead.
 * Late BlValue stamps BL once after section restroke (BoundChrome only wipes).
 */
export function stampHblDraftFormat120BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat120Code(face.code)) return;

  put(
    page,
    fonts,
    frame,
    FORMAT_120_DESTINATION_AGENT_LABEL,
    'DESTINATION AGENT / EXPORT INSTRCTION',
    false,
  );
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  wipe(page, BL_BOTTOM_WIPE.x, BL_BOTTOM_WIPE.y, BL_BOTTOM_WIPE.width, BL_BOTTOM_WIPE.height, frame);
  wipe(page, BOOKING_WIPE.x, BOOKING_WIPE.y, BOOKING_WIPE.width, BOOKING_WIPE.height, frame);

  if (!data.entityBound) return;

  const booking = printable(values.jobNumber || data.jobNumber || values.referenceNo || '');
  if (booking) put(page, fonts, frame, BOOKING_VALUE, booking.slice(0, 28), false);

  // Wipe pin routing demo when bound, then restamp.
  wipe(page, PLACE_RECEIPT.x - 1, PLACE_RECEIPT.y - 1, PLACE_RECEIPT.maxW + 2, PLACE_RECEIPT.size + 3, frame);
  wipe(page, VESSEL.x - 1, VESSEL.y - 1, VESSEL.maxW + 2, VESSEL.size + 3, frame);
  wipe(page, POL.x - 1, POL.y - 1, POL.maxW + 2, POL.size + 3, frame);
  wipe(page, POD.x - 1, POD.y - 1, POD.maxW + 2, POD.size + 3, frame);
  wipe(page, PLACE_DELIVERY.x - 1, PLACE_DELIVERY.y - 1, PLACE_DELIVERY.maxW + 2, PLACE_DELIVERY.size + 3, frame);
  wipe(page, TYPE_OF_MOVE.x - 1, TYPE_OF_MOVE.y - 1, TYPE_OF_MOVE.maxW + 2, TYPE_OF_MOVE.size + 3, frame);

  const receipt = printable(
    data.placeOfReceipt || values.placeOfReceipt || data.departure || values.departure || values.pol || '',
  );
  if (receipt) put(page, fonts, frame, PLACE_RECEIPT, receipt.slice(0, 32), false);

  const vesselRaw = printable(
    data.flightDate ||
      values.flightDate ||
      data.carrier ||
      values.carrier ||
      data.byCarrier ||
      values.vesselFlight ||
      '',
  );
  if (vesselRaw) put(page, fonts, frame, VESSEL, vesselRaw.slice(0, 32), false);

  const pol = printable(
    data.portOfLoading ||
      values.portOfLoading ||
      data.departure ||
      values.departure ||
      values.pol ||
      '',
  );
  if (pol) put(page, fonts, frame, POL, pol.slice(0, 32), false);

  const pod = printable(
    data.portOfDischarge ||
      values.portOfDischarge ||
      data.destination ||
      values.destination ||
      values.pod ||
      '',
  );
  if (pod) {
    put(page, fonts, frame, POD, pod.slice(0, 32), false);
    const delivery = printable(data.placeOfDelivery || values.placeOfDelivery || pod);
    put(page, fonts, frame, PLACE_DELIVERY, delivery.slice(0, 40), false);
  }

  const containerJoined = printable(values.containerNo || data.containerNo || '');
  const sealNo = printable(values.sealNo || data.sealNo || '');
  const sealSplit = containerJoined.match(/^(.*?)\s*\/\s*SEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const containerRaw = printable(sealSplit ? sealSplit[1] : containerJoined);
  const mode = resolveMode(values, data, containerRaw);
  if (mode) put(page, fonts, frame, TYPE_OF_MOVE, mode, false);

  // Cargo — pin demo glyphs skipped when bound; restamp into cells.
  wipe(page, MARKS.x - 1, MARKS.y - 1, MARKS.maxW + 2, MARKS.size + 3, frame);
  wipe(page, PACKAGES.x - 1, PACKAGES.y - 2, PACKAGES.maxW + 2, 20, frame);
  wipe(page, COMMODITY.x - 1, COMMODITY.y - 1, COMMODITY.maxW + 2, COMMODITY.size + 3, frame);
  wipe(page, GROSS.x - 1, GROSS.y - 1, GROSS.maxW + 2, GROSS.size + 3, frame);
  wipe(page, MEASUREMENT.x - 1, MEASUREMENT.y - 1, MEASUREMENT.maxW + 2, MEASUREMENT.size + 3, frame);
  wipe(page, CONTAINER.x - 1, CONTAINER.y - 1, CONTAINER.maxW + 2, CONTAINER.size + 3, frame);

  const marks = printable(values.marks || data.marks || '');
  if (marks) put(page, fonts, frame, MARKS, marks.slice(0, 28), false);

  const pieces = printable(values.pieces || data.pieces || '');
  if (pieces) {
    const pkg = formatPackages(pieces);
    if (pkg.line1) put(page, fonts, frame, PACKAGES, pkg.line1, false);
    if (pkg.line2) put(page, fonts, frame, PACKAGES_ONLY, pkg.line2, false);
  }

  const commodity = printable(
    values.nature || data.nature || values.handling || data.handling || values.commodity || '',
  );
  if (commodity) put(page, fonts, frame, COMMODITY, commodity.slice(0, 48), false);

  const gw = formatKg(values.grossWeight || data.grossWeight || '');
  if (gw) put(page, fonts, frame, GROSS, gw.slice(0, 18), false);

  const meas = formatMeasurement(
    values.chargeableWeight || data.chargeableWeight || values.measurement || '',
  );
  if (meas) put(page, fonts, frame, MEASUREMENT, meas.slice(0, 12), false);

  if (containerRaw || sealNo) {
    const seal = sealNo || (sealSplit ? printable(sealSplit[2]) : '');
    const line = seal ? `${containerRaw} / ${seal}` : containerRaw;
    put(page, fonts, frame, CONTAINER, line.slice(0, 22), false);
  }
}
