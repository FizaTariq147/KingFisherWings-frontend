import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat99Code } from './hblDraftFormat99.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_1081 logo (IMG cm @303×585.14 269×129.86) mid-right above Delivery Agent. */
export const FORMAT_99_LOGO_BOX = {
  x: 303,
  y: 585.14,
  width: 269,
  height: 129.86,
};

/** Pin "Delivery Agent" — restamp if agent wipes nick it. */
export const FORMAT_99_DELIVERY_AGENT_LABEL = {
  x: 304,
  y: 543.5,
  size: 8,
  maxW: 120,
};

/** Pin Authorised Signatory under For line. */
const AUTHORISED = { x: 466.4, y: 22.4, size: 8, maxW: 120 };

/** BL No. value (pin PLMAAJEA… @443,761.5). */
const BL_VALUE = { x: 443, y: 761.5, size: 8, maxW: 120 };
const BL_WIPE = { x: 440, y: 757, width: 125, height: 14 };

/** Left routing value cells (pin rpm_ref_1081). */
const PLACE_RECEIPT = { x: 164, y: 528.5, size: 8, maxW: 130 };
const VESSEL = { x: 22, y: 496.5, size: 7, maxW: 85 };
const VOYAGE = { x: 112, y: 496.5, size: 7, maxW: 44 };
const POL = { x: 164, y: 494.4, size: 8, maxW: 130 };
const POD = { x: 22, y: 467.4, size: 8, maxW: 130 };
const PLACE_DELIVERY = { x: 164, y: 467.4, size: 8, maxW: 130 };
const MODE = { x: 303, y: 467.4, size: 8, maxW: 110 };

/** Cargo band (pin rpm_ref_1081). */
const CONTAINER_TOP = { x: 23, y: 428.4, size: 8, maxW: 130 };
const MARKS = { x: 163, y: 428.4, size: 8, maxW: 80 };
const STC = { x: 249, y: 428.4, size: 8, maxW: 180 };
const GROSS_TOP = { x: 466.7, y: 428.4, size: 8, maxW: 55 };
const CBM_TOP = { x: 544.1, y: 428.4, size: 8, maxW: 40 };
const SEAL_TOP = { x: 23, y: 417.7, size: 8, maxW: 130 };
const STC_2 = { x: 249, y: 417.7, size: 8, maxW: 180 };
const FREIGHT_TERMS_1 = { x: 249, y: 396.3, size: 8, maxW: 180 };
const FREIGHT_TERMS_2 = { x: 249, y: 385.6, size: 8, maxW: 180 };
const FREIGHT_TERMS_3 = { x: 249, y: 374.9, size: 8, maxW: 180 };

/** Container breakdown row (pin @305.4 / weights @294.7). */
const BD_CONTAINER = { x: 24, y: 305.4, size: 8, maxW: 100 };
const BD_SEAL = { x: 134, y: 305.4, size: 8, maxW: 70 };
const BD_PACKAGES = { x: 296.3, y: 305.4, size: 8, maxW: 50 };
const BD_VOLUME = { x: 546.5, y: 305.4, size: 8, maxW: 40 };
const BD_GROSS = { x: 387, y: 294.7, size: 8, maxW: 55 };
const BD_NET = { x: 462, y: 294.7, size: 8, maxW: 55 };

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
export function stampHblDraftFormat99BlValue(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values?: Record<string, string> | null,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat99Code(face.code) || !data.entityBound) return;
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  const hbl = printable(values?.hblNo || data.hblNo || '');
  if (hbl) put(page, fonts, frame, BL_VALUE, hbl.slice(0, 28), true);
}

/**
 * FORMAT_99: Delivery Agent + Authorised unbound;
 * BL + routing + cargo when bound (hblDemoLeftover wipes pin demo).
 * Org chrome lives ONLY in Delivery Agent — never in logo cell.
 */
export function stampHblDraftFormat99BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat99Code(face.code)) return;

  put(page, fonts, frame, FORMAT_99_DELIVERY_AGENT_LABEL, 'Delivery Agent', false);
  put(page, fonts, frame, AUTHORISED, 'Authorised Signatory', false);
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);

  if (!data.entityBound) return;

  const hbl = printable(values.hblNo || data.hblNo || '');
  if (hbl) put(page, fonts, frame, BL_VALUE, hbl.slice(0, 28), true);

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

  const mode = printable(values.mode || values.transportMode || '');
  if (mode) put(page, fonts, frame, MODE, mode.slice(0, 16), false);

  // Cargo / freight — pin demo glyphs skipped when bound; restamp into cells.
  const marks = printable(values.marks || data.marks || '');
  if (marks) put(page, fonts, frame, MARKS, marks.slice(0, 20), false);

  const containerJoined = printable(values.containerNo || data.containerNo || '');
  const sealSplit = containerJoined.match(/^(.*?)\s*\/\s*SEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const containerRaw = printable(sealSplit ? sealSplit[1] : containerJoined);
  const sealOnly = printable(sealSplit ? sealSplit[2] : values.sealNo || '');
  if (containerRaw) {
    put(page, fonts, frame, CONTAINER_TOP, containerRaw.slice(0, 28), false);
    const bd = containerRaw.replace(/\s*-\s*/, '/').slice(0, 22);
    put(page, fonts, frame, BD_CONTAINER, bd, false);
  }
  if (sealOnly) {
    put(page, fonts, frame, SEAL_TOP, `Seal No : ${sealOnly}`.slice(0, 28), false);
    put(page, fonts, frame, BD_SEAL, sealOnly.slice(0, 16), false);
  }

  const commodity = printable(
    values.nature || data.nature || values.handling || data.handling || values.commodity || '',
  );
  if (commodity) {
    const stc = /^STC:/i.test(commodity) ? commodity : `STC: ${commodity}`;
    const words = stc.split(/\s+/);
    let line1 = '';
    let line2 = '';
    for (const word of words) {
      const next = line1 ? `${line1} ${word}` : word;
      if (fonts.latin.widthOfTextAtSize(next, 8) > 180 && line1) {
        line2 = words.slice(words.indexOf(word)).join(' ');
        break;
      }
      line1 = next;
    }
    put(page, fonts, frame, STC, (line1 || stc).slice(0, 42), false);
    if (line2) put(page, fonts, frame, STC_2, line2.slice(0, 42), false);
  }

  const gw = formatKg(values.grossWeight || data.grossWeight || '');
  if (gw) put(page, fonts, frame, GROSS_TOP, gw.slice(0, 16), false);

  const cbm = formatCbm(
    values.chargeableWeight || data.chargeableWeight || values.measurement || '',
  );
  if (cbm) put(page, fonts, frame, CBM_TOP, cbm.slice(0, 12), false);

  const freightTerms = printable(
    values.prepaidMark || data.prepaidMark || values.incoterm || '',
  );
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
  }

  const pieces = printable(values.pieces || data.pieces || '');
  if (pieces) put(page, fonts, frame, BD_PACKAGES, pieces.slice(0, 12), false);

  const gwPlain = formatPlainNumber(values.grossWeight || data.grossWeight || '', 3);
  if (gwPlain) put(page, fonts, frame, BD_GROSS, gwPlain.slice(0, 12), false);

  const netPlain = formatPlainNumber(values.netWeight || '', 3);
  if (netPlain) put(page, fonts, frame, BD_NET, netPlain.slice(0, 12), false);

  const volPlain = formatPlainNumber(
    values.chargeableWeight || data.chargeableWeight || values.measurement || '',
    3,
  );
  if (volPlain) put(page, fonts, frame, BD_VOLUME, volPlain.slice(0, 10), false);
}
