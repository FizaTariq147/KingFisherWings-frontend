import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat77Code } from './hblDraftFormat77.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_1225 mid-right logo above Taken-in-charge (IMG cm). */
export const FORMAT_77_LOGO_BOX = {
  x: 331,
  y: 656,
  width: 236.14,
  height: 114,
};

/** Pin Delivery Agent Details label (bottom LEFT). */
export const FORMAT_77_DELIVERY_AGENT_LABEL = {
  x: 27,
  y: 90.5,
  size: 8,
  maxW: 140,
};

/** Pin (Authorised Signatory) under FOR. */
const AUTHORISED = { x: 464.7, y: 22.4, size: 8, maxW: 110 };

/** MTD No. value — pin label @380,790.4 with empty value; place after label. */
const MTD_VALUE = { x: 430, y: 790.4, size: 8, maxW: 135 };
const MTD_WIPE = { x: 428, y: 787, width: 140, height: 12 };

/** BOOKING NO. value (pin B/EXP… @470.2,776.5). */
const BOOKING_VALUE = { x: 470.2, y: 776.5, size: 8, maxW: 95 };
const BOOKING_WIPE = { x: 468, y: 773, width: 100, height: 12 };

/** Routing value slots — clamp long live strings into pin cells. */
const PLACE_RECEIPT = { x: 22, y: 553.5, size: 8, maxW: 118 };
const POL = { x: 146, y: 553.5, size: 8, maxW: 80 };
const VESSEL = { x: 22, y: 514.5, size: 7, maxW: 118 };
const POD = { x: 146, y: 514.5, size: 7, maxW: 80 };
const PLACE_DELIVERY = { x: 232, y: 513.5, size: 8, maxW: 90 };
const MOVE = { x: 331, y: 504.4, size: 8, maxW: 85 };

/** Cargo band (pin rpm_ref_1225). */
const CONTAINER = { x: 20, y: 455.4, size: 8, maxW: 100 };
const MARKS = { x: 123, y: 455.4, size: 8, maxW: 88 };
const STC = { x: 216, y: 455.4, size: 8, maxW: 220 };
const GROSS_TOP = { x: 466.7, y: 457.4, size: 8, maxW: 70 };
const CBM_TOP = { x: 544.1, y: 457.4, size: 8, maxW: 45 };
const SEAL = { x: 20, y: 444.7, size: 8, maxW: 100 };
const PACKAGES = { x: 20, y: 434, size: 8, maxW: 100 };
const FREIGHT_TERMS_1 = { x: 216, y: 434, size: 8, maxW: 220 };
const GROSS_LEFT = { x: 20, y: 423.3, size: 8, maxW: 100 };
const FREIGHT_TERMS_2 = { x: 216, y: 423.3, size: 8, maxW: 220 };
const CBM_LEFT = { x: 20, y: 412.6, size: 8, maxW: 100 };
const FREIGHT_TERMS_3 = { x: 216, y: 412.6, size: 8, maxW: 220 };
const FREIGHT_PREPAID = { x: 25, y: 105.5, size: 8, maxW: 100 };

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

/**
 * FORMAT_77: Delivery Agent Details + Authorised unbound;
 * MTD/BOOKING + routing + cargo when bound (logo painted via brandingSlots).
 */
export function stampHblDraftFormat77BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat77Code(face.code)) return;

  put(page, fonts, frame, FORMAT_77_DELIVERY_AGENT_LABEL, 'Delivery Agent Details', false);
  put(page, fonts, frame, AUTHORISED, '(Authorised Signatory)', false);
  wipe(page, MTD_WIPE.x, MTD_WIPE.y, MTD_WIPE.width, MTD_WIPE.height, frame);
  wipe(page, BOOKING_WIPE.x, BOOKING_WIPE.y, BOOKING_WIPE.width, BOOKING_WIPE.height, frame);

  if (!data.entityBound) return;

  const mtd = printable(values.hblNo || data.hblNo || '');
  if (mtd) put(page, fonts, frame, MTD_VALUE, mtd.slice(0, 28), true);

  const booking = printable(
    values.referenceNo || data.referenceNo || values.jobNumber || data.jobNumber || '',
  );
  if (booking) put(page, fonts, frame, BOOKING_VALUE, booking.slice(0, 22), false);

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

  // Cargo / freight — pin demo glyphs skipped when bound; restamp into cells.
  const containerRaw = printable(values.containerNo || data.containerNo || '');
  const sealSplit = containerRaw.match(/^(.*?)\s*\/\s*SEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const container = printable(sealSplit ? sealSplit[1] : containerRaw);
  const sealOnly = printable(sealSplit ? sealSplit[2] : values.sealNo || '');
  if (container) put(page, fonts, frame, CONTAINER, container.slice(0, 28), false);
  if (sealOnly) {
    const sealLine = /^Seal/i.test(sealOnly) ? sealOnly : `Seal No : ${sealOnly}`;
    put(page, fonts, frame, SEAL, sealLine.slice(0, 28), false);
  }

  const marks = printable(values.marks || data.marks || '');
  if (marks) put(page, fonts, frame, MARKS, marks.slice(0, 20), false);

  const commodity = printable(
    values.nature || data.nature || values.handling || data.handling || '',
  );
  if (commodity) {
    const stc = /^STC:/i.test(commodity) ? commodity : `STC: ${commodity}`;
    put(page, fonts, frame, STC, stc.slice(0, 42), false);
  }

  const pieces = printable(values.pieces || data.pieces || '');
  if (pieces) {
    const pkg = /package/i.test(pieces) ? pieces : `${pieces} PACKAGES`;
    put(page, fonts, frame, PACKAGES, pkg.slice(0, 22), false);
  }

  const gw = formatKg(values.grossWeight || data.grossWeight || '');
  if (gw) {
    put(page, fonts, frame, GROSS_TOP, gw.slice(0, 16), false);
    put(page, fonts, frame, GROSS_LEFT, gw.slice(0, 22), false);
  }

  const cbm = formatCbm(values.chargeableWeight || data.chargeableWeight || '');
  if (cbm) {
    put(page, fonts, frame, CBM_TOP, cbm.slice(0, 12), false);
    put(page, fonts, frame, CBM_LEFT, cbm.slice(0, 16), false);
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
      put(page, fonts, frame, FREIGHT_TERMS_2, words.slice(0, mid).join(' ').slice(0, 36), false);
      const tail = words.slice(mid).join(' ');
      if (tail) put(page, fonts, frame, FREIGHT_TERMS_3, tail.slice(0, 36), false);
    } else {
      put(page, fonts, frame, FREIGHT_TERMS_1, freightTerms.slice(0, 36), false);
    }
    if (/prepaid/i.test(freightTerms)) {
      put(page, fonts, frame, FREIGHT_PREPAID, 'FREIGHT PREPAID', false);
    }
  }
}
