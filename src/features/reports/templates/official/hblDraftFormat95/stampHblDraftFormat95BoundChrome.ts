import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat95Code } from './hblDraftFormat95.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_1076 logo (IMG cm @371×705 132.57×64) mid-right above Taken-in-charge. */
export const FORMAT_95_LOGO_BOX = {
  x: 371,
  y: 705,
  width: 132.57,
  height: 64,
};

/** Pin DRAFT next to MULTIMODAL title. */
const DRAFT_MARK = { x: 473.2, y: 809.1, size: 11, maxW: 60 };

/** Pin Delivery Agent label — restamp if agent wipes nick it. */
export const FORMAT_95_DELIVERY_AGENT_LABEL = {
  x: 304,
  y: 566.5,
  size: 8,
  maxW: 120,
};

/** Pin Authorised Signatory under FOR line. */
const AUTHORISED = { x: 466.4, y: 36.5, size: 8, maxW: 120 };

/** Bill of Lading No. value (pin PLMAAJEA… @465.5,791.5). */
const BL_VALUE = { x: 465.5, y: 791.5, size: 8, maxW: 100 };
const BL_WIPE = { x: 464, y: 788, width: 105, height: 12 };

/** Shipment Reference value (pin B/EXP… @470.2,776.5). */
const REF_VALUE = { x: 470.2, y: 776.5, size: 8, maxW: 95 };
const REF_WIPE = { x: 469, y: 773, width: 100, height: 12 };

/** Left routing value cells (pin rpm_ref_1076). */
const PLACE_RECEIPT = { x: 164, y: 553.5, size: 8, maxW: 130 };
const VESSEL = { x: 22, y: 526.5, size: 7, maxW: 85 };
const VOYAGE = { x: 112, y: 526.5, size: 7, maxW: 44 };
const POL = { x: 164, y: 524.5, size: 8, maxW: 130 };
const POD = { x: 22, y: 497.4, size: 8, maxW: 130 };
const PLACE_DELIVERY = { x: 164, y: 497.4, size: 8, maxW: 130 };

/** Cargo band (pin rpm_ref_1076). */
const MARKS = { x: 123, y: 458.4, size: 8, maxW: 85 };
const GROSS_TOP = { x: 466.7, y: 458.4, size: 8, maxW: 70 };
const CBM_TOP = { x: 544.1, y: 458.4, size: 8, maxW: 45 };
const STC = { x: 216, y: 442.4, size: 8, maxW: 210 };
const FREIGHT_TERMS_1 = { x: 216, y: 421, size: 8, maxW: 210 };
const FREIGHT_TERMS_2 = { x: 216, y: 410.3, size: 8, maxW: 210 };
const FREIGHT_TERMS_3 = { x: 216, y: 399.6, size: 8, maxW: 210 };

/** Container breakdown row (pin @317.7). */
const CONTAINER_NO = { x: 23, y: 317.7, size: 8, maxW: 70 };
const CONTAINER_TYPE = { x: 83, y: 317.7, size: 8, maxW: 50 };
const SEAL = { x: 193, y: 317.7, size: 8, maxW: 70 };
const PACKAGES = { x: 336.7, y: 317.7, size: 8, maxW: 90 };
const G_WEIGHT = { x: 444, y: 317.7, size: 8, maxW: 55 };
const VOLUME = { x: 509.5, y: 317.7, size: 8, maxW: 45 };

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
  const cleaned = printable(raw).replace(/,/g, '').replace(/\s*KGS?/i, '').replace(/\s*CBM/i, '');
  if (!cleaned) return '';
  const num = Number(cleaned);
  if (!Number.isFinite(num)) return cleaned;
  return num.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

/**
 * Restamp BL + Ref after logo / section restroke (page-loop has `data` only).
 */
export function stampHblDraftFormat95BlValue(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values?: Record<string, string> | null,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat95Code(face.code) || !data.entityBound) return;
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  wipe(page, REF_WIPE.x, REF_WIPE.y, REF_WIPE.width, REF_WIPE.height, frame);
  const hbl = printable(values?.hblNo || data.hblNo || '');
  if (hbl) put(page, fonts, frame, BL_VALUE, hbl.slice(0, 28), true);
  const ref = printable(values?.referenceNo || data.referenceNo || '');
  if (ref) put(page, fonts, frame, REF_VALUE, ref.slice(0, 28), false);
}

/**
 * FORMAT_95: DRAFT + Delivery Agent + Authorised unbound;
 * BL/Ref + routing + cargo when bound (hblDemoLeftover wipes pin demo).
 * Org chrome lives ONLY in Delivery Agent — never under-logo letterhead.
 */
export function stampHblDraftFormat95BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat95Code(face.code)) return;

  put(page, fonts, frame, DRAFT_MARK, 'DRAFT', true);
  put(page, fonts, frame, FORMAT_95_DELIVERY_AGENT_LABEL, 'Delivery Agent', true);
  put(page, fonts, frame, AUTHORISED, 'Authorised Signatory', false);
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  wipe(page, REF_WIPE.x, REF_WIPE.y, REF_WIPE.width, REF_WIPE.height, frame);

  if (!data.entityBound) return;

  const hbl = printable(values.hblNo || data.hblNo || '');
  if (hbl) put(page, fonts, frame, BL_VALUE, hbl.slice(0, 28), true);

  const ref = printable(values.referenceNo || data.referenceNo || '');
  if (ref) put(page, fonts, frame, REF_VALUE, ref.slice(0, 28), false);

  const receipt = printable(
    data.placeOfReceipt || values.placeOfReceipt || data.departure || values.departure || '',
  );
  if (receipt) put(page, fonts, frame, PLACE_RECEIPT, receipt.slice(0, 32), false);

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
  if (pol) put(page, fonts, frame, POL, pol.slice(0, 32), false);

  const pod = printable(
    data.portOfDischarge ||
      values.portOfDischarge ||
      data.destination ||
      values.destination ||
      '',
  );
  if (pod) {
    put(page, fonts, frame, POD, pod.slice(0, 32), false);
    const delivery = printable(data.placeOfDelivery || values.placeOfDelivery || pod);
    put(page, fonts, frame, PLACE_DELIVERY, delivery.slice(0, 32), false);
  }

  // Cargo / freight — pin demo glyphs skipped when bound; restamp into cells.
  const marks = printable(values.marks || data.marks || '');
  if (marks) put(page, fonts, frame, MARKS, marks.slice(0, 20), false);

  const commodity = printable(
    values.nature || data.nature || values.handling || data.handling || '',
  );
  if (commodity) {
    const stc = /^STC:/i.test(commodity) ? commodity : `STC: ${commodity}`;
    put(page, fonts, frame, STC, stc.slice(0, 42), false);
  }

  const gw = formatKg(values.grossWeight || data.grossWeight || '');
  if (gw) put(page, fonts, frame, GROSS_TOP, gw.slice(0, 16), false);

  const cbm = formatCbm(values.chargeableWeight || data.chargeableWeight || '');
  if (cbm) put(page, fonts, frame, CBM_TOP, cbm.slice(0, 12), false);

  const freightTerms = printable(values.prepaidMark || data.prepaidMark || '');
  if (freightTerms) {
    const parts = freightTerms
      .split(/\s*\/\s*|\n/)
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length >= 2) {
      put(page, fonts, frame, FREIGHT_TERMS_1, parts[0].slice(0, 36), false);
      const rest = parts.slice(1).join(' ');
      const words = rest.split(/\s+/);
      const mid = Math.ceil(words.length / 2);
      put(page, fonts, frame, FREIGHT_TERMS_2, words.slice(0, mid).join(' ').slice(0, 36), false);
      const tail = words.slice(mid).join(' ');
      if (tail) put(page, fonts, frame, FREIGHT_TERMS_3, tail.slice(0, 36), false);
    } else {
      put(page, fonts, frame, FREIGHT_TERMS_1, freightTerms.slice(0, 36), false);
    }
  }

  const containerRaw = printable(values.containerNo || data.containerNo || '');
  const sealSplit = containerRaw.match(/^(.*?)\s*\/\s*SEAL\s*NO\.?\s*:?\s*(.+)$/i);
  let container = printable(sealSplit ? sealSplit[1] : containerRaw);
  const sealOnly = printable(sealSplit ? sealSplit[2] : values.sealNo || '');
  const typeMatch = container.match(/\b(\d{2}'\s*DC|\d{2}'\s*HC|\d{2}'\s*[A-Z]{2})\b/i);
  const typeBit = typeMatch ? typeMatch[1] : '';
  if (typeMatch) {
    container = container
      .replace(/\b(\d{2}'\s*DC|\d{2}'\s*HC|\d{2}'\s*[A-Z]{2})\b/i, '')
      .replace(/\s*-\s*$/, '')
      .trim();
  }
  if (container) put(page, fonts, frame, CONTAINER_NO, container.slice(0, 18), false);
  if (typeBit) put(page, fonts, frame, CONTAINER_TYPE, typeBit.slice(0, 12), false);
  if (sealOnly) put(page, fonts, frame, SEAL, sealOnly.slice(0, 16), false);

  const pieces = printable(values.pieces || data.pieces || '');
  if (pieces) {
    const pkg = /package/i.test(pieces) ? pieces : `${pieces} PACKAGES`;
    put(page, fonts, frame, PACKAGES, pkg.slice(0, 18), false);
  }

  const gwPlain = formatPlainNumber(values.grossWeight || data.grossWeight || '', 3);
  if (gwPlain) put(page, fonts, frame, G_WEIGHT, gwPlain.slice(0, 12), false);

  const volPlain = formatPlainNumber(
    values.chargeableWeight || data.chargeableWeight || '',
    3,
  );
  if (volPlain) put(page, fonts, frame, VOLUME, volPlain.slice(0, 10), false);
}
