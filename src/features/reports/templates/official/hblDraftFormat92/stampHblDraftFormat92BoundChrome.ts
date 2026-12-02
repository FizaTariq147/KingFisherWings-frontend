import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat92Code } from './hblDraftFormat92.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_1039 logo (IMG cm @332×632 215.43×104) mid-right above FOR DELIVERY. */
export const FORMAT_92_LOGO_BOX = {
  x: 332,
  y: 632,
  width: 215.43,
  height: 104,
};

/** Pin "FOR DELIVERY PLEASE CONTACT:" — restamp if agent wipes nick it. */
export const FORMAT_92_DELIVERY_CONTACT_LABEL = {
  x: 311,
  y: 618.5,
  size: 7,
  maxW: 250,
};

/** Pin BY label under signature org name. */
const BY_LABEL = { x: 299.7, y: 49.5, size: 7, maxW: 40 };

/** DRAFT watermark in cargo band. */
const DRAFT = { x: 277, y: 242.4, size: 8, maxW: 80 };
const DRAFT_NOTE = {
  x: 262,
  y: 231.7,
  size: 5,
  maxW: 220,
};

/** BOOKING NO. / BILL OF LADING NO. values under labels @761.7. */
const BOOKING_VALUE = { x: 313, y: 746.7, size: 7, maxW: 125 };
const BOOKING_WIPE = { x: 311, y: 742, width: 130, height: 12 };
const BL_VALUE = { x: 452, y: 746.7, size: 7, maxW: 115 };
const BL_WIPE = { x: 450, y: 742, width: 120, height: 12 };

/** Routing clamps (pin rpm_ref_1039). */
const PLACE_RECEIPT = { x: 179, y: 534.5, size: 7, maxW: 120 };
const VESSEL = { x: 38, y: 509.5, size: 7, maxW: 130 };
const POL = { x: 180, y: 509.5, size: 7, maxW: 120 };
const POD = { x: 38, y: 484.5, size: 7, maxW: 130 };
const PLACE_DELIVERY = { x: 180, y: 484.5, size: 7, maxW: 120 };

/** Cargo band (pin rpm_ref_1039). */
const MARKS = { x: 38, y: 429.5, size: 7, maxW: 110 };
const PACKAGES = { x: 179.5, y: 429.5, size: 7, maxW: 70 };
const STC = { x: 259, y: 416.5, size: 7, maxW: 170 };
const GROSS_WT = { x: 442.6, y: 416.5, size: 7, maxW: 70 };
const CONTAINER = { x: 38, y: 401.4, size: 7, maxW: 200 };
const CONTAINER_LINE2 = { x: 38, y: 392, size: 7, maxW: 200 };
const CONTAINER_CBM = { x: 38, y: 382.6, size: 7, maxW: 100 };
const FREIGHT_TERMS_1 = { x: 259, y: 397.8, size: 7, maxW: 170 };
const FREIGHT_TERMS_2 = { x: 259, y: 388.4, size: 7, maxW: 170 };
const FREIGHT_TERMS_3 = { x: 259, y: 379, size: 7, maxW: 170 };
const FREIGHT_PREPAID_COL = { x: 442, y: 388.5, size: 7, maxW: 120 };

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

function formatGrossWeight(raw: string): string {
  const cleaned = printable(raw).replace(/,/g, '');
  if (!cleaned) return '';
  const num = Number(cleaned);
  if (!Number.isFinite(num)) {
    return /kgs?/i.test(cleaned) ? cleaned : `${cleaned} KGS`;
  }
  return `${num.toLocaleString('en-US', {
    minimumFractionDigits: 3,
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
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  })} CBM`;
}

/**
 * Restamp Booking + BL after logo / section restroke (page-loop has `data` only).
 */
export function stampHblDraftFormat92BlValue(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values?: Record<string, string> | null,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat92Code(face.code) || !data.entityBound) return;
  wipe(page, BOOKING_WIPE.x, BOOKING_WIPE.y, BOOKING_WIPE.width, BOOKING_WIPE.height, frame);
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  const booking = printable(
    values?.referenceNo ||
      data.referenceNo ||
      values?.jobNumber ||
      data.jobNumber ||
      '',
  );
  if (booking) put(page, fonts, frame, BOOKING_VALUE, booking.slice(0, 28), true);
  const hbl = printable(values?.hblNo || data.hblNo || '');
  if (hbl) put(page, fonts, frame, BL_VALUE, hbl.slice(0, 24), true);
}

/**
 * FORMAT_92: FOR DELIVERY label + BY + DRAFT unbound;
 * Booking/BL + routing + cargo when bound (hblDemoLeftover wipes pin demo).
 */
export function stampHblDraftFormat92BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat92Code(face.code)) return;

  put(
    page,
    fonts,
    frame,
    FORMAT_92_DELIVERY_CONTACT_LABEL,
    'FOR DELIVERY PLEASE CONTACT:',
    false,
  );
  put(page, fonts, frame, BY_LABEL, 'BY', false);
  put(page, fonts, frame, DRAFT, 'DRAFT', true);
  put(
    page,
    fonts,
    frame,
    DRAFT_NOTE,
    'APPLICABLE ONLY WHEN USED AS THROUGH BILL OF LADING',
    false,
  );
  wipe(page, BOOKING_WIPE.x, BOOKING_WIPE.y, BOOKING_WIPE.width, BOOKING_WIPE.height, frame);
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);

  if (!data.entityBound) return;

  const booking = printable(
    values.referenceNo ||
      data.referenceNo ||
      values.jobNumber ||
      data.jobNumber ||
      '',
  );
  if (booking) put(page, fonts, frame, BOOKING_VALUE, booking.slice(0, 28), true);

  const hbl = printable(values.hblNo || data.hblNo || '');
  if (hbl) put(page, fonts, frame, BL_VALUE, hbl.slice(0, 24), true);

  const vesselRaw = printable(
    data.flightDate ||
      values.flightDate ||
      data.carrier ||
      values.carrier ||
      data.byCarrier ||
      '',
  );
  if (vesselRaw) {
    const slash = vesselRaw.indexOf('/');
    const vessel = slash > 0 ? vesselRaw.slice(0, slash).trim() : vesselRaw;
    const voyage = slash > 0 ? vesselRaw.slice(slash + 1).trim() : '';
    const vesselLine = voyage ? `${vessel}/${voyage}` : vessel;
    put(page, fonts, frame, VESSEL, vesselLine.slice(0, 36), false);
  }

  const placeReceipt = printable(data.placeOfReceipt || values.placeOfReceipt || '');
  const pol = printable(
    data.portOfLoading || values.portOfLoading || data.departure || values.departure || '',
  );
  if (placeReceipt) put(page, fonts, frame, PLACE_RECEIPT, placeReceipt.slice(0, 32), false);
  else if (pol) put(page, fonts, frame, PLACE_RECEIPT, pol.slice(0, 32), false);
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
  if (marks) put(page, fonts, frame, MARKS, marks.slice(0, 22), false);

  const pieces = printable(values.pieces || data.pieces || '');
  if (pieces) {
    const pkg = /package/i.test(pieces) ? pieces : `${pieces} PACKAGES`;
    put(page, fonts, frame, PACKAGES, pkg.slice(0, 18), false);
  }

  const commodity = printable(
    values.nature || data.nature || values.handling || data.handling || '',
  );
  if (commodity) {
    const stc = /^STC:/i.test(commodity) ? commodity : `STC: ${commodity}`;
    put(page, fonts, frame, STC, stc.slice(0, 42), false);
  }

  const gw = formatGrossWeight(values.grossWeight || data.grossWeight || '');
  if (gw) put(page, fonts, frame, GROSS_WT, gw.slice(0, 16), false);

  const containerRaw = printable(values.containerNo || data.containerNo || '');
  const sealOnly = printable(values.sealNo || '');
  if (containerRaw || sealOnly) {
    const typeMatch = containerRaw.match(/\b(\d{2}'\s*DC|\d{2}'\s*HC|\d{2}'\s*[A-Z]{2})\b/i);
    const contBase = containerRaw
      .replace(/\b(\d{2}'\s*DC|\d{2}'\s*HC|\d{2}'\s*[A-Z]{2})\b/i, '')
      .replace(/\s*-\s*$/, '')
      .trim();
    const typeBit = typeMatch ? ` / ${typeMatch[1]}` : '';
    const sealBit = sealOnly ? ` / ${sealOnly}` : '';
    const line1 = `${contBase || containerRaw}${typeBit}${sealBit} /`.slice(0, 48);
    put(page, fonts, frame, CONTAINER, line1, false);

    const cbm = formatCbm(values.chargeableWeight || data.chargeableWeight || '');
    const pkgBit = pieces
      ? /package/i.test(pieces)
        ? pieces
        : `${pieces} PACKAGES`
      : '';
    const gwShort = gw ? gw.replace(/\s*KGS?/i, ' K') : '';
    if (pkgBit || gwShort) {
      put(
        page,
        fonts,
        frame,
        CONTAINER_LINE2,
        `${pkgBit}${pkgBit && gwShort ? ' / ' : ''}${gwShort}${gwShort ? ' /' : ''}`.slice(0, 48),
        false,
      );
    }
    if (cbm) put(page, fonts, frame, CONTAINER_CBM, cbm.slice(0, 16), false);
  }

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
      put(
        page,
        fonts,
        frame,
        FREIGHT_TERMS_2,
        words.slice(0, mid).join(' ').slice(0, 36),
        false,
      );
      const tail = words.slice(mid).join(' ');
      if (tail) put(page, fonts, frame, FREIGHT_TERMS_3, tail.slice(0, 36), false);
    } else {
      put(page, fonts, frame, FREIGHT_TERMS_1, freightTerms.slice(0, 36), false);
    }
    if (/prepaid/i.test(freightTerms)) {
      put(page, fonts, frame, FREIGHT_PREPAID_COL, 'FREIGHT PREPAID', false);
    }
  }
}
