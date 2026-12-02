import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat116Code } from './hblDraftFormat116.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Pin rpm_ref_1198 has NO logo image on page 1 — keep null in brandingSlots.
 * Exported constant documents the intentional empty slot for tests.
 */
export const FORMAT_116_LOGO_BOX = null;

/** Pin "Delivery Agent" — restamp if agent wipes nick it. */
export const FORMAT_116_DELIVERY_AGENT_LABEL = {
  x: 304,
  y: 567.2,
  size: 8,
  maxW: 120,
};

/** Pin Authorised Signatory under For line. */
const AUTHORISED = { x: 466.4, y: 23.4, size: 8, maxW: 120 };

/** MTD Number value (pin NSAJED… @457.3,791.5). */
const BL_VALUE = { x: 457.3, y: 791.5, size: 8, maxW: 110 };
const BL_WIPE = { x: 426, y: 786, width: 145, height: 14 };

/** Shipment Reference value (pin BOM/EXP… @454.4,776.5). */
const REF_VALUE = { x: 454.4, y: 776.5, size: 8, maxW: 110 };
const REF_WIPE = { x: 426, y: 771, width: 145, height: 14 };

/** Left routing value cells (pin rpm_ref_1198). */
const PLACE_RECEIPT = { x: 164, y: 553.5, size: 8, maxW: 130 };
const VESSEL = { x: 22, y: 526.5, size: 7, maxW: 85 };
const VOYAGE = { x: 112, y: 526.5, size: 7, maxW: 44 };
const POL = { x: 164, y: 524.5, size: 8, maxW: 130 };
const POD = { x: 22, y: 497.4, size: 8, maxW: 130 };
const PLACE_DELIVERY = { x: 164, y: 497.4, size: 8, maxW: 130 };
const MODE = { x: 304, y: 497.4, size: 8, maxW: 120 };

/** Cargo particulars band (pin values @458.4 under header H 492.5). */
const MARKS = { x: 23, y: 458.4, size: 8, maxW: 100 };
const COMMODITY = { x: 216, y: 458.4, size: 8, maxW: 210 };
const GROSS_TOP = { x: 466.7, y: 458.4, size: 8, maxW: 55 };
const CBM_TOP = { x: 520, y: 458.4, size: 8, maxW: 50 };

/** Container breakdown row (pin values @326.7). */
const BD_CONTAINER = { x: 23, y: 326.7, size: 8, maxW: 70 };
const BD_TYPE = { x: 83, y: 326.7, size: 8, maxW: 70 };
const BD_SEAL = { x: 193, y: 326.7, size: 8, maxW: 100 };
const BD_PACKAGES = { x: 313, y: 326.7, size: 8, maxW: 90 };
const BD_GROSS = { x: 444, y: 326.7, size: 8, maxW: 60 };
const BD_VOLUME = { x: 505, y: 326.7, size: 8, maxW: 55 };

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
 * Restamp MTD + Ref after section restroke (page-loop has `data` only).
 */
export function stampHblDraftFormat116BlValue(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values?: Record<string, string> | null,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat116Code(face.code) || !data.entityBound) return;
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  wipe(page, REF_WIPE.x, REF_WIPE.y, REF_WIPE.width, REF_WIPE.height, frame);
  const hbl = printable(values?.hblNo || data.hblNo || '');
  if (hbl) put(page, fonts, frame, BL_VALUE, hbl.slice(0, 28), true);
  const ref = printable(
    values?.referenceNo || data.referenceNo || values?.jobNumber || data.jobNumber || '',
  );
  if (ref) put(page, fonts, frame, REF_VALUE, ref.slice(0, 28), false);
}

/**
 * FORMAT_116: Delivery Agent + Authorised unbound; MTD/Ref + routing + cargo when
 * bound (hblDemoLeftover wipes pin demo). Org chrome lives ONLY in Delivery Agent —
 * never in MULTIMODAL title / MTD chips / mid-right Registration letterhead.
 * Pin has "For FRESA…" signature (branding signatureBy) — no invented Printed By.
 */
export function stampHblDraftFormat116BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat116Code(face.code)) return;

  put(page, fonts, frame, FORMAT_116_DELIVERY_AGENT_LABEL, 'Delivery Agent', false);
  put(page, fonts, frame, AUTHORISED, 'Authorised Signatory', false);
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  wipe(page, REF_WIPE.x, REF_WIPE.y, REF_WIPE.width, REF_WIPE.height, frame);

  if (!data.entityBound) return;

  const hbl = printable(values.hblNo || data.hblNo || '');
  if (hbl) put(page, fonts, frame, BL_VALUE, hbl.slice(0, 28), true);

  const ref = printable(
    values.referenceNo || data.referenceNo || values.jobNumber || data.jobNumber || '',
  );
  if (ref) put(page, fonts, frame, REF_VALUE, ref.slice(0, 28), false);

  const receipt = printable(
    data.placeOfReceipt ||
      values.placeOfReceipt ||
      data.departure ||
      values.departure ||
      values.pol ||
      '',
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
  if (vesselRaw) {
    const parts = vesselRaw.split(/\s*\/\s*/);
    put(page, fonts, frame, VESSEL, (parts[0] || vesselRaw).slice(0, 24), false);
    if (parts[1]) put(page, fonts, frame, VOYAGE, parts[1].slice(0, 12), false);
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

  // Mode / Means — pin demo FCL wiped when bound; restamp only if mapped.
  const mode = printable(values.movement || values.serviceType || values.mode || '');
  if (mode) put(page, fonts, frame, MODE, mode.slice(0, 24), false);

  // Cargo — pin demo glyphs skipped when bound; restamp into cells.
  const marks = printable(values.marks || data.marks || '');
  if (marks) put(page, fonts, frame, MARKS, marks.slice(0, 28), false);

  const commodity = printable(
    values.nature || data.nature || values.handling || data.handling || values.commodity || '',
  );
  if (commodity) {
    put(page, fonts, frame, COMMODITY, commodity.slice(0, 42), false);
  }

  const gw = formatKg(values.grossWeight || data.grossWeight || '');
  if (gw) put(page, fonts, frame, GROSS_TOP, gw.slice(0, 16), false);

  const cbm = formatCbm(
    values.chargeableWeight || data.chargeableWeight || values.measurement || '',
  );
  if (cbm) put(page, fonts, frame, CBM_TOP, cbm.slice(0, 12), false);

  const containerJoined = printable(values.containerNo || data.containerNo || '');
  const sealSplit = containerJoined.match(/^(.*?)\s*\/\s*SEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const containerRaw = printable(sealSplit ? sealSplit[1] : containerJoined);
  const typeMatch = containerRaw.match(/\b(\d{2}'?\s*(?:DC|HC|OT|FL|RF|FLAT|GP|HQ)?)\b/i);
  const containerNo = printable(
    typeMatch ? containerRaw.replace(typeMatch[0], '').replace(/[-–]\s*$/, '').trim() : containerRaw,
  );
  const containerType = printable(typeMatch ? typeMatch[1] : '');
  const seal = printable(values.sealNo || data.sealNo || (sealSplit ? sealSplit[2] : ''));

  if (containerNo) put(page, fonts, frame, BD_CONTAINER, containerNo.slice(0, 16), false);
  if (containerType) put(page, fonts, frame, BD_TYPE, containerType.slice(0, 14), false);
  if (seal) put(page, fonts, frame, BD_SEAL, seal.slice(0, 22), false);

  const pieces = printable(values.pieces || data.pieces || '');
  if (pieces) {
    const pkg = /pkg|package/i.test(pieces) ? pieces : `${pieces} PACKAGES`;
    put(page, fonts, frame, BD_PACKAGES, pkg.slice(0, 18), false);
  }

  const gwPlain = formatPlainNumber(values.grossWeight || data.grossWeight || '', 3);
  if (gwPlain) put(page, fonts, frame, BD_GROSS, gwPlain.slice(0, 14), false);

  const volPlain = formatPlainNumber(
    values.chargeableWeight || data.chargeableWeight || values.measurement || '',
    3,
  );
  if (volPlain) put(page, fonts, frame, BD_VOLUME, volPlain.slice(0, 12), false);
}
