import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat107Code } from './hblDraftFormat107.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_1137 logo (IMG cm @363×702 149.14×72) mid-right above Received legal. */
export const FORMAT_107_LOGO_BOX = {
  x: 363,
  y: 702,
  width: 149.14,
  height: 72,
};

/** Bill/Lading Number value (pin NSAJED… @454,801.5). */
const BL_VALUE = { x: 454, y: 801.5, size: 7, maxW: 115 };
const BL_WIPE = { x: 452, y: 796, width: 120, height: 14 };

/** Routing value cells (pin rpm_ref_1137). */
const VESSEL = { x: 22, y: 548.5, size: 7, maxW: 150 };
const POL = { x: 304, y: 548.5, size: 7, maxW: 145 };
const POD = { x: 22, y: 520.5, size: 7, maxW: 150 };
const DESTINATION = { x: 181, y: 520.5, size: 7, maxW: 110 };
const PLACE_RECEIPT = { x: 23, y: 72.5, size: 7, maxW: 170 };
const PLACE_DELIVERY = { x: 205, y: 72.5, size: 7, maxW: 165 };

/** Cargo band (pin rpm_ref_1137). */
const PACKAGES_TOP = { x: 182, y: 492.5, size: 7, maxW: 240 };
const COMMODITY = { x: 182, y: 473.8, size: 7, maxW: 240 };
const GROSS_TOP = { x: 447.3, y: 492.5, size: 7, maxW: 55 };
const BD_CONTAINER = { x: 22, y: 443.5, size: 7, maxW: 90 };
const BD_TYPE = { x: 199, y: 443.5, size: 7, maxW: 110 };
const BD_WEIGHT = { x: 315.3, y: 443.5, size: 7, maxW: 95 };
const BD_PACKAGES = { x: 514.1, y: 443.5, size: 7, maxW: 20 };
const BD_MODE = { x: 540.4, y: 443.5, size: 7, maxW: 30 };
const INCOTERM = { x: 82, y: 199.5, size: 7, maxW: 100 };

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

function formatKg(raw: string): string {
  const cleaned = printable(raw).replace(/,/g, '');
  if (!cleaned) return '';
  if (/kgs?/i.test(cleaned)) return cleaned;
  const num = Number(cleaned);
  if (!Number.isFinite(num)) return cleaned;
  return `${num.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  })} KGS`;
}

/**
 * Restamp BL after logo / section restroke (page-loop has `data` only).
 */
export function stampHblDraftFormat107BlValue(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values?: Record<string, string> | null,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat107Code(face.code) || !data.entityBound) return;
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  const hbl = printable(values?.hblNo || data.hblNo || '');
  if (hbl) put(page, fonts, frame, BL_VALUE, hbl.slice(0, 28), true);
}

/**
 * FORMAT_107: BL + routing + cargo when bound (hblDemoLeftover wipes pin demo).
 * Org chrome lives ONLY in the pin logo box — never under-logo / agent invent.
 * Pin has AS CARRIER label only (no For/By org).
 */
export function stampHblDraftFormat107BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat107Code(face.code)) return;

  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);

  if (!data.entityBound) return;

  const hbl = printable(values.hblNo || data.hblNo || '');
  if (hbl) put(page, fonts, frame, BL_VALUE, hbl.slice(0, 28), true);

  const vesselRaw = printable(
    data.flightDate ||
      values.flightDate ||
      data.carrier ||
      values.carrier ||
      data.byCarrier ||
      values.vesselFlight ||
      '',
  );
  if (vesselRaw) {
    put(page, fonts, frame, VESSEL, vesselRaw.slice(0, 36), false);
  }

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
    const dest = printable(data.placeOfDelivery || values.placeOfDelivery || pod);
    put(page, fonts, frame, DESTINATION, dest.slice(0, 28), false);
  }

  const receipt = printable(
    data.placeOfReceipt ||
      values.placeOfReceipt ||
      data.departure ||
      values.departure ||
      pol ||
      '',
  );
  if (receipt) put(page, fonts, frame, PLACE_RECEIPT, receipt.slice(0, 32), false);

  const delivery = printable(data.placeOfDelivery || values.placeOfDelivery || pod || '');
  if (delivery) put(page, fonts, frame, PLACE_DELIVERY, delivery.slice(0, 32), false);

  // Cargo — pin demo glyphs skipped when bound; restamp into cells.
  const containerJoined = printable(values.containerNo || data.containerNo || '');
  const sealSplit = containerJoined.match(/^(.*?)\s*\/\s*SEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const containerRaw = printable(sealSplit ? sealSplit[1] : containerJoined);
  const pieces = printable(values.pieces || data.pieces || '');
  const gw = formatKg(values.grossWeight || data.grossWeight || '');

  if (pieces) {
    const pkg = /pkg|package/i.test(pieces) ? pieces : `${pieces} PACKAGES`;
    put(page, fonts, frame, PACKAGES_TOP, pkg.slice(0, 28), false);
  }

  const commodity = printable(
    values.nature || data.nature || values.handling || data.handling || values.commodity || '',
  );
  if (commodity) {
    put(page, fonts, frame, COMMODITY, commodity.slice(0, 42), false);
  }

  if (gw) put(page, fonts, frame, GROSS_TOP, gw.slice(0, 16), false);

  if (containerRaw) {
    const parts = containerRaw.split(/\s*-\s*|\s*\/\s*/);
    put(page, fonts, frame, BD_CONTAINER, (parts[0] || containerRaw).slice(0, 18), false);
    if (parts[1]) put(page, fonts, frame, BD_TYPE, parts[1].slice(0, 14), false);
  }

  const seal = printable(values.sealNo || data.sealNo || (sealSplit ? sealSplit[2] : ''));
  if (seal && !containerRaw) {
    put(page, fonts, frame, BD_CONTAINER, seal.slice(0, 18), false);
  }

  if (gw) put(page, fonts, frame, BD_WEIGHT, gw.slice(0, 16), false);

  if (pieces) {
    const numOnly = pieces.replace(/[^\d]/g, '') || pieces;
    put(page, fonts, frame, BD_PACKAGES, numOnly.slice(0, 6), false);
  }

  // Mode stays empty unless mapped (pin FCL is demo — wiped when bound).
  void BD_MODE;

  const inco = printable(values.incoterm || data.incoterm || '');
  if (inco) {
    // Prefer short token (FOB / CIF) when a long freight phrase is mapped.
    const short = inco.match(/\b(FOB|CIF|CFR|EXW|FCA|CPT|CIP|DAP|DPU|DDP)\b/i)?.[1] || inco;
    put(page, fonts, frame, INCOTERM, short.slice(0, 18), false);
  }
}
