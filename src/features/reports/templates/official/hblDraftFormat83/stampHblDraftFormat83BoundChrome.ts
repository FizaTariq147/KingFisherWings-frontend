import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat83Code } from './hblDraftFormat83.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Pin rpm_ref_1001 has NO logo image — keep null in brandingSlots.
 * Exported constant documents the intentional empty slot for tests.
 */
export const FORMAT_83_LOGO_BOX = null;

/** Pin DRAFT watermark beside Particulars / above freight (rpm_ref_1001). */
const DRAFT_MARK = { x: 534.4, y: 156.1, size: 11, maxW: 55 };

/** Pin Delivery Agent label — restamp if agent wipes nick it. */
export const FORMAT_83_DELIVERY_AGENT_LABEL = {
  x: 304,
  y: 566.5,
  size: 8,
  maxW: 120,
};

/** Pin Authorised Signatory under For line. */
const AUTHORISED = { x: 466.4, y: 34.5, size: 8, maxW: 110 };

/** MTD Number value (pin PLMAAJEA… @465.5,791.5). */
const MTD_VALUE = { x: 465.5, y: 791.5, size: 8, maxW: 100 };
const MTD_WIPE = { x: 464, y: 788, width: 105, height: 12 };

/** Shipment Reference value row under chip (pin blank; stamp live when bound). */
const REF_VALUE = { x: 465.5, y: 780.5, size: 8, maxW: 100 };
const REF_WIPE = { x: 464, y: 777, width: 105, height: 12 };

/** Routing value clamps (pin rpm_ref_1001). */
const VESSEL = { x: 22, y: 519.5, size: 7, maxW: 85 };
const VOYAGE = { x: 112, y: 519.5, size: 7, maxW: 44 };
const POL = { x: 164, y: 518.5, size: 8, maxW: 130 };
const POD = { x: 22, y: 481.4, size: 8, maxW: 130 };
const PLACE_DELIVERY = { x: 164, y: 481.4, size: 8, maxW: 130 };

/** Cargo band (pin rpm_ref_1001). */
const CONTAINER = { x: 23, y: 432.4, size: 8, maxW: 95 };
const MARKS = { x: 123, y: 432.4, size: 8, maxW: 85 };
const STC = { x: 216, y: 432.4, size: 8, maxW: 210 };
const GROSS_TOP = { x: 451.1, y: 432.4, size: 8, maxW: 70 };
const CBM_TOP = { x: 544.1, y: 432.4, size: 8, maxW: 45 };
const SEAL = { x: 23, y: 421.7, size: 8, maxW: 95 };
const FREIGHT_TERMS_1 = { x: 216, y: 411, size: 8, maxW: 210 };
const PACKAGES = { x: 23, y: 389.6, size: 8, maxW: 95 };
const FREIGHT_TERMS_2 = { x: 216, y: 400.3, size: 8, maxW: 210 };
const FREIGHT_TERMS_3 = { x: 216, y: 389.6, size: 8, maxW: 210 };
const GROSS_LEFT = { x: 23, y: 378.9, size: 8, maxW: 95 };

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
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  })} CBM`;
}

/**
 * FORMAT_83: DRAFT + Delivery Agent + Authorised unbound;
 * MTD/Ref + routing + cargo when bound (pin has no logo).
 */
export function stampHblDraftFormat83BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat83Code(face.code)) return;

  put(page, fonts, frame, DRAFT_MARK, 'DRAFT', true);
  put(page, fonts, frame, FORMAT_83_DELIVERY_AGENT_LABEL, 'Delivery Agent', true);
  put(page, fonts, frame, AUTHORISED, 'Authorised Signatory', false);
  wipe(page, MTD_WIPE.x, MTD_WIPE.y, MTD_WIPE.width, MTD_WIPE.height, frame);
  wipe(page, REF_WIPE.x, REF_WIPE.y, REF_WIPE.width, REF_WIPE.height, frame);

  if (!data.entityBound) return;

  const mtd = printable(values.hblNo || data.hblNo || '');
  if (mtd) put(page, fonts, frame, MTD_VALUE, mtd.slice(0, 28), true);

  const ref = printable(
    values.referenceNo || data.referenceNo || values.jobNumber || data.jobNumber || '',
  );
  if (ref) put(page, fonts, frame, REF_VALUE, ref.slice(0, 24), false);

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
    const delivery = printable(data.placeOfDelivery || values.placeOfDelivery || pod);
    put(page, fonts, frame, PLACE_DELIVERY, delivery, false);
  }

  // Cargo / freight — pin demo glyphs skipped when bound; restamp into cells.
  const containerRaw = printable(values.containerNo || data.containerNo || '');
  const sealSplit = containerRaw.match(/^(.*?)\s*\/\s*SEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const container = printable(sealSplit ? sealSplit[1] : containerRaw);
  const sealOnly = printable(sealSplit ? sealSplit[2] : values.sealNo || '');
  if (container) put(page, fonts, frame, CONTAINER, container.slice(0, 28), false);
  if (sealOnly) {
    const sealLine = /^Seal/i.test(sealOnly) ? sealOnly : `SEAL: ${sealOnly}`;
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
    put(page, fonts, frame, GROSS_LEFT, `GROSS WT.: ${gw}`.slice(0, 28), false);
  }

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
}
