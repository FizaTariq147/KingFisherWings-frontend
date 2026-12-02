import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat114Code } from './hblDraftFormat114.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_1181 logo (IMG cm @302×665 265.14×128) mid-right above Mumbai letterhead. */
export const FORMAT_114_LOGO_BOX = {
  x: 302,
  y: 665,
  width: 265.14,
  height: 128,
};

/** Pin "Delivery Agent :" — left band under cargo (restamp if agent wipes nick it). */
export const FORMAT_114_DELIVERY_AGENT_LABEL = {
  x: 32,
  y: 235.4,
  size: 8,
  maxW: 160,
};

/** B/L No value (pin NSAJED… @358,804.3). */
const BL_VALUE = { x: 358, y: 804.3, size: 10, maxW: 210 };
const BL_WIPE = { x: 356, y: 798, width: 215, height: 16 };

/** Routing value cells (pin rpm_ref_1181). */
const PLACE_RECEIPT = { x: 22, y: 577.5, size: 8, maxW: 130 };
const POL = { x: 163, y: 577.5, size: 8, maxW: 125 };
const VESSEL = { x: 22, y: 543.5, size: 8, maxW: 265 };
const POD = { x: 22, y: 508.4, size: 8, maxW: 130 };
const PLACE_DELIVERY = { x: 163, y: 509.4, size: 8, maxW: 125 };
const MOVEMENT = { x: 302, y: 509.4, size: 8, maxW: 265 };

/** Cargo particulars band (pin values @459.4 under header H 483.5). */
const MARKS = { x: 23, y: 459.4, size: 8, maxW: 210 };
const COMMODITY = { x: 249, y: 459.4, size: 8, maxW: 185 };
const GROSS_TOP = { x: 448.9, y: 459.4, size: 8, maxW: 70 };
const CBM_TOP = { x: 528, y: 459.4, size: 8, maxW: 45 };

/** Container breakdown row (pin values @387.4). */
const BD_CONTAINER = { x: 25, y: 387.4, size: 8, maxW: 120 };
const BD_SEAL = { x: 160, y: 387.4, size: 8, maxW: 85 };
const BD_PACKAGES = { x: 280, y: 387.4, size: 8, maxW: 60 };
const BD_GROSS = { x: 360, y: 387.4, size: 8, maxW: 60 };
const BD_VOLUME = { x: 520, y: 387.4, size: 8, maxW: 45 };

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
 * Restamp BL after logo / section restroke (page-loop has `data` only).
 */
export function stampHblDraftFormat114BlValue(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values?: Record<string, string> | null,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat114Code(face.code) || !data.entityBound) return;
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  const hbl = printable(values?.hblNo || data.hblNo || '');
  if (hbl) put(page, fonts, frame, BL_VALUE, hbl.slice(0, 28), true);
}

/**
 * FORMAT_114: Delivery Agent unbound; BL + routing + cargo when bound
 * (hblDemoLeftover wipes pin demo). Org chrome lives ONLY in Delivery Agent +
 * logo — never mid-right Mumbai letterhead / B/L chip. Pin has
 * "For and behalf of the carrier" label only (no For/By org).
 */
export function stampHblDraftFormat114BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat114Code(face.code)) return;

  put(page, fonts, frame, FORMAT_114_DELIVERY_AGENT_LABEL, 'Delivery Agent :', false);
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);

  if (!data.entityBound) return;

  const hbl = printable(values.hblNo || data.hblNo || '');
  if (hbl) put(page, fonts, frame, BL_VALUE, hbl.slice(0, 28), true);

  const receipt = printable(
    data.placeOfReceipt ||
      values.placeOfReceipt ||
      data.departure ||
      values.departure ||
      values.pol ||
      '',
  );
  if (receipt) put(page, fonts, frame, PLACE_RECEIPT, receipt.slice(0, 32), false);

  const pol = printable(
    data.portOfLoading ||
      values.portOfLoading ||
      data.departure ||
      values.departure ||
      values.pol ||
      '',
  );
  if (pol) put(page, fonts, frame, POL, pol.slice(0, 32), false);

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
    put(page, fonts, frame, VESSEL, vesselRaw.slice(0, 40), false);
  }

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
    put(page, fonts, frame, MOVEMENT, delivery.slice(0, 36), false);
  }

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

  // Marks cell: prefer marks; else container string (pin puts TTNU… in Marks).
  if (marks) put(page, fonts, frame, MARKS, marks.slice(0, 36), false);
  else if (containerRaw) put(page, fonts, frame, MARKS, containerRaw.slice(0, 36), false);

  if (commodity) put(page, fonts, frame, COMMODITY, commodity.slice(0, 36), false);
  if (gw) put(page, fonts, frame, GROSS_TOP, gw.slice(0, 16), false);
  if (cbm) put(page, fonts, frame, CBM_TOP, cbm.slice(0, 12), false);

  if (containerRaw) {
    put(page, fonts, frame, BD_CONTAINER, containerRaw.slice(0, 28), false);
  }
  if (seal) put(page, fonts, frame, BD_SEAL, seal.slice(0, 18), false);
  if (pieces) {
    const numOnly = pieces.replace(/[^\d]/g, '') || pieces;
    put(page, fonts, frame, BD_PACKAGES, numOnly.slice(0, 8), false);
  }
  if (gw) {
    put(page, fonts, frame, BD_GROSS, formatPlainNumber(gw, 3).slice(0, 14), false);
  }
  if (cbm) {
    put(page, fonts, frame, BD_VOLUME, formatPlainNumber(cbm, 3).slice(0, 12), false);
  }

  // Catalog maps LIVE.incoterm → prepaidMark (see generateCatalogLayoutPdf).
  // Stamp into Ocean Freight / Charge band (pin COLLECT demo wiped when bound).
  const inco = printable(
    values.prepaidMark || data.prepaidMark || values.incoterm || data.incoterm || '',
  );
  if (inco) {
    const short =
      inco.match(/\b(PREPAID|COLLECT|FOB|CIF|CFR|EXW|FCA|CPT|CIP|DAP|DPU|DDP)\b/i)?.[1] ||
      inco;
    put(page, fonts, frame, { x: 154, y: 165.8, size: 8, maxW: 130 }, short.slice(0, 24), false);
  }
}
