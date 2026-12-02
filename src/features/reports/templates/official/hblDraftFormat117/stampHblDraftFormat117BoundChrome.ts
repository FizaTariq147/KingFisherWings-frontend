import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat117Code } from './hblDraftFormat117.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_1202 logo (IMG cm @313×665 248.57×120) mid-right above Received legal. */
export const FORMAT_117_LOGO_BOX = {
  x: 313,
  y: 665,
  width: 248.57,
  height: 120,
};

/** Pin "Delivery Agent" — left band under cargo (restamp if agent wipes nick it). */
export const FORMAT_117_DELIVERY_AGENT_LABEL = {
  x: 61.5,
  y: 186.4,
  size: 8,
  maxW: 120,
};

/** House Bill of Lading value (pin NSAJED… @474.3,796.8). */
const BL_VALUE = { x: 474.3, y: 796.8, size: 8, maxW: 95 };
const BL_WIPE = { x: 460, y: 790, width: 110, height: 16 };

/** Routing value cells (pin rpm_ref_1202). */
const VESSEL = { x: 23, y: 578.5, size: 7, maxW: 185 };
const VOYAGE = { x: 222, y: 578.5, size: 7, maxW: 70 };
const POD = { x: 23, y: 551.5, size: 7, maxW: 130 };
const PLACE_DELIVERY = { x: 164, y: 551.5, size: 7, maxW: 125 };
const POL = { x: 302, y: 551.5, size: 7, maxW: 120 };

/** Cargo particulars band (pin values @472.4 under header H 492.5 / 481). */
const MARKS = { x: 23, y: 472.4, size: 8, maxW: 180 };
const COMMODITY = { x: 217, y: 472.4, size: 8, maxW: 210 };
const GROSS_TOP = { x: 466.7, y: 472.4, size: 8, maxW: 70 };
const CBM_TOP = { x: 528, y: 472.4, size: 8, maxW: 45 };

/** Consol Ref value (pin BOM/EXP… @218,322.7). */
const CONSOL_REF = { x: 218, y: 322.7, size: 8, maxW: 160 };

/** Container breakdown row (pin values @295.4). */
const BD_CONTAINER = { x: 21, y: 295.4, size: 8, maxW: 65 };
const BD_SEAL = { x: 91, y: 295.4, size: 8, maxW: 50 };
const BD_TYPE = { x: 151, y: 295.4, size: 8, maxW: 50 };
const BD_WEIGHT = { x: 224, y: 295.4, size: 8, maxW: 55 };
const BD_GROSS = { x: 364, y: 295.4, size: 8, maxW: 55 };
const BD_PACKAGES = { x: 448.9, y: 295.4, size: 8, maxW: 85 };
const BD_MODE = { x: 543, y: 295.4, size: 8, maxW: 28 };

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

function formatCbm(raw: string): string {
  const cleaned = printable(raw).replace(/,/g, '');
  if (!cleaned) return '';
  if (/cbm/i.test(cleaned)) return cleaned;
  const num = Number(cleaned);
  if (!Number.isFinite(num)) return cleaned;
  return `${num.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  })} CBM`;
}

function formatPlainNumber(raw: string, digits = 3): string {
  const cleaned = printable(raw)
    .replace(/,/g, '')
    .replace(/\s*KGS?/i, '')
    .replace(/\s*CBM/i, '');
  if (!cleaned) return '';
  const num = Number(cleaned);
  if (!Number.isFinite(num)) return cleaned;
  return num.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

/**
 * Restamp House Bill value after logo / section restroke (page-loop has `data` only).
 */
export function stampHblDraftFormat117BlValue(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values?: Record<string, string> | null,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat117Code(face.code) || !data.entityBound) return;
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  const hbl = printable(values?.hblNo || data.hblNo || '');
  if (hbl) put(page, fonts, frame, BL_VALUE, hbl.slice(0, 28), true);
}

/**
 * FORMAT_117: Delivery Agent unbound; House Bill + routing + cargo when bound
 * (hblDemoLeftover wipes pin demo). Org chrome lives ONLY in Delivery Agent +
 * logo — never under-logo letterhead / HOUSE BILL title / number chip. Pin has
 * AS CARRIER label only (no For/By org) — no invented Printed By.
 */
export function stampHblDraftFormat117BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat117Code(face.code)) return;

  put(page, fonts, frame, FORMAT_117_DELIVERY_AGENT_LABEL, 'Delivery Agent', false);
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
    const parts = vesselRaw.split(/\s*[\/|]\s*/);
    const vesselName = (parts[0] || vesselRaw).slice(0, 40);
    const voyage = (parts[1] || '').slice(0, 16);
    put(page, fonts, frame, VESSEL, vesselName, false);
    if (voyage) put(page, fonts, frame, VOYAGE, voyage, false);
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
    const delivery = printable(data.placeOfDelivery || values.placeOfDelivery || pod);
    put(page, fonts, frame, PLACE_DELIVERY, delivery.slice(0, 32), false);
  }

  const ref = printable(
    values.referenceNo || data.referenceNo || values.jobNumber || data.jobNumber || '',
  );
  if (ref) put(page, fonts, frame, CONSOL_REF, ref.slice(0, 36), false);

  // Cargo — pin demo glyphs skipped when bound; restamp into cells.
  const marks = printable(values.marks || data.marks || '');
  const containerJoined = printable(values.containerNo || data.containerNo || '');
  const sealSplit = containerJoined.match(/^(.*?)\s*\/\s*SEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const containerRaw = printable(sealSplit ? sealSplit[1] : containerJoined);
  const seal = printable(values.sealNo || data.sealNo || (sealSplit ? sealSplit[2] : ''));
  const pieces = printable(values.pieces || data.pieces || '');
  const gw = formatKg(values.grossWeight || data.grossWeight || '');
  const cbm = formatCbm(
    values.chargeableWeight || data.chargeableWeight || values.measurement || '',
  );
  const commodity = printable(
    values.nature || data.nature || values.handling || data.handling || values.commodity || '',
  );
  const mode = printable(values.mode || data.mode || values.incoterm || '');

  if (marks) put(page, fonts, frame, MARKS, marks.slice(0, 36), false);
  else if (containerRaw) put(page, fonts, frame, MARKS, containerRaw.slice(0, 36), false);

  if (commodity) put(page, fonts, frame, COMMODITY, commodity.slice(0, 36), false);
  if (gw) put(page, fonts, frame, GROSS_TOP, gw.slice(0, 16), false);
  if (cbm) put(page, fonts, frame, CBM_TOP, cbm.slice(0, 12), false);

  if (containerRaw) {
    // Prefer container number before type suffix ("ABCU… - 20' DC").
    const cn = containerRaw.replace(/\s*[-–]\s*.*$/, '').trim() || containerRaw;
    put(page, fonts, frame, BD_CONTAINER, cn.slice(0, 18), false);
    const typeMatch = containerRaw.match(/\b(\d{2}'?\s*[A-Z]{2,4}|20'|40'|45')\b/i);
    if (typeMatch) put(page, fonts, frame, BD_TYPE, typeMatch[1].slice(0, 12), false);
  }
  if (seal) put(page, fonts, frame, BD_SEAL, seal.slice(0, 14), false);
  if (gw) {
    put(page, fonts, frame, BD_WEIGHT, `${formatPlainNumber(gw, 0)} KG`.slice(0, 14), false);
    put(page, fonts, frame, BD_GROSS, `${formatPlainNumber(gw, 0)} KG`.slice(0, 14), false);
  }
  if (pieces) {
    const numOnly = pieces.replace(/[^\d]/g, '') || pieces;
    const pkg = cbm
      ? `M3 ${numOnly} PACKAGES`
      : `${numOnly} PACKAGES`;
    put(page, fonts, frame, BD_PACKAGES, pkg.slice(0, 22), false);
  }
  const modeShort =
    mode.match(/\b(FCL|LCL|PREPAID|COLLECT|FOB|CIF|CFR)\b/i)?.[1] ||
    (mode ? mode.slice(0, 8) : '');
  if (modeShort) put(page, fonts, frame, BD_MODE, modeShort.slice(0, 8), false);

  // Catalog maps LIVE.incoterm → prepaidMark — stamp Freight Payable cell when bound.
  const inco = printable(
    values.prepaidMark || data.prepaidMark || values.incoterm || data.incoterm || '',
  );
  if (inco) {
    const short =
      inco.match(/\b(PREPAID|COLLECT|FOB|CIF|CFR|EXW|FCA|CPT|CIP|DAP|DPU|DDP)\b/i)?.[1] ||
      inco;
    put(page, fonts, frame, { x: 303, y: 505.4, size: 8, maxW: 120 }, short.slice(0, 24), false);
  }
}
