import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat100Code } from './hblDraftFormat100.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_1085 logo (IMG cm @38×776 93.21×45) top-left above EXPORTER. */
export const FORMAT_100_LOGO_BOX = {
  x: 38,
  y: 776,
  width: 93.21,
  height: 45,
};

/**
 * Pin "FOR PORT-TO-PORT OR COMBINED TRANSPORT" @232.1,764.9 — restamp after
 * title FRESA wipe / H 760.5 restroke so the subtitle is not collapsed.
 */
export const FORMAT_100_PORT_COMBINED_TITLE = {
  x: 232.1,
  y: 764.9,
  size: 9,
  maxW: 220,
};

/** Pin "DESTINATION AGENT" — restamp if agent wipes nick it. */
export const FORMAT_100_DESTINATION_AGENT_LABEL = {
  x: 312.9,
  y: 590.5,
  size: 7,
  maxW: 160,
};

/** BILL OF LADING NUMBER value (pin NSAJED… @449,738.7). */
const BL_VALUE = { x: 449, y: 738.7, size: 7, maxW: 120 };
const BL_WIPE = { x: 447, y: 734, width: 125, height: 14 };

/** BOOKING NUMBER value (pin BOM/EXP… @311,738.7). */
const BOOKING_VALUE = { x: 311, y: 738.7, size: 7, maxW: 125 };
const BOOKING_WIPE = { x: 309, y: 734, width: 130, height: 14 };

/** Left routing value cells (pin rpm_ref_1085). */
const PLACE_RECEIPT = { x: 179, y: 502.5, size: 7, maxW: 120 };
const VESSEL = { x: 38, y: 475.5, size: 7, maxW: 130 };
const POL = { x: 180, y: 475.5, size: 7, maxW: 120 };
const POD = { x: 38, y: 448.5, size: 7, maxW: 130 };
const PLACE_DELIVERY = { x: 180, y: 448.5, size: 7, maxW: 120 };

/** Cargo band (pin rpm_ref_1085). */
const MARKS_1 = { x: 38, y: 387.1, size: 7, maxW: 115 };
const MARKS_2 = { x: 38, y: 377.8, size: 7, maxW: 115 };
const COMMODITY = { x: 159, y: 396.5, size: 7, maxW: 260 };
const GROSS_TOP = { x: 442.6, y: 396.5, size: 7, maxW: 55 };
const CBM_TOP = { x: 530.2, y: 396.5, size: 7, maxW: 40 };

/** Container breakdown row (pin @312.5). */
const BD_CONTAINER = { x: 37, y: 312.5, size: 7, maxW: 85 };
const BD_TYPE = { x: 202, y: 312.5, size: 7, maxW: 70 };
const BD_PACKAGES = { x: 467, y: 312.5, size: 7, maxW: 50 };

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

/**
 * Restamp BL after logo / section restroke (page-loop has `data` only).
 */
export function stampHblDraftFormat100BlValue(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values?: Record<string, string> | null,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat100Code(face.code) || !data.entityBound) return;
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  const hbl = printable(values?.hblNo || data.hblNo || '');
  if (hbl) put(page, fonts, frame, BL_VALUE, hbl.slice(0, 28), true);
}

/** Restamp title subtitle after letterhead wipe / section-grid restroke. */
export function stampHblDraftFormat100PortCombinedTitle(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat100Code(face.code)) return;
  put(
    page,
    fonts,
    frame,
    FORMAT_100_PORT_COMBINED_TITLE,
    'FOR PORT-TO-PORT OR COMBINED TRANSPORT',
    false,
  );
}

/**
 * FORMAT_100: DESTINATION AGENT unbound;
 * BL + booking + routing + cargo when bound (hblDemoLeftover wipes pin demo).
 * Org chrome lives ONLY in DESTINATION AGENT — never in title letterhead.
 */
export function stampHblDraftFormat100BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat100Code(face.code)) return;

  stampHblDraftFormat100PortCombinedTitle(page, fonts, face, frame);
  put(page, fonts, frame, FORMAT_100_DESTINATION_AGENT_LABEL, 'DESTINATION AGENT', false);
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  wipe(page, BOOKING_WIPE.x, BOOKING_WIPE.y, BOOKING_WIPE.width, BOOKING_WIPE.height, frame);

  if (!data.entityBound) return;

  const hbl = printable(values.hblNo || data.hblNo || '');
  if (hbl) put(page, fonts, frame, BL_VALUE, hbl.slice(0, 28), true);

  const booking = printable(values.jobNumber || data.jobNumber || values.referenceNo || '');
  if (booking) put(page, fonts, frame, BOOKING_VALUE, booking.slice(0, 28), false);

  const receipt = printable(
    data.placeOfReceipt || values.placeOfReceipt || data.departure || values.departure || '',
  );
  if (receipt) put(page, fonts, frame, PLACE_RECEIPT, receipt.slice(0, 28), false);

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
    put(page, fonts, frame, VESSEL, vesselRaw.slice(0, 32), false);
  }

  const pol = printable(
    data.portOfLoading ||
      values.portOfLoading ||
      data.departure ||
      values.departure ||
      values.pol ||
      '',
  );
  if (pol) put(page, fonts, frame, POL, pol.slice(0, 28), false);

  const pod = printable(
    data.portOfDischarge ||
      values.portOfDischarge ||
      data.destination ||
      values.destination ||
      values.pod ||
      '',
  );
  if (pod) {
    put(page, fonts, frame, POD, pod.slice(0, 28), false);
    const delivery = printable(data.placeOfDelivery || values.placeOfDelivery || pod);
    put(page, fonts, frame, PLACE_DELIVERY, delivery.slice(0, 28), false);
  }

  // Cargo — pin demo glyphs skipped when bound; restamp into cells.
  const marks = printable(values.marks || data.marks || '');
  const containerJoined = printable(values.containerNo || data.containerNo || '');
  const sealSplit = containerJoined.match(/^(.*?)\s*\/\s*SEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const containerRaw = printable(sealSplit ? sealSplit[1] : containerJoined);
  const pieces = printable(values.pieces || data.pieces || '');
  const gw = formatKg(values.grossWeight || data.grossWeight || '');

  if (marks || containerRaw) {
    const marksLine = [containerRaw, marks].filter(Boolean).join(' / ');
    const words = marksLine.split(/\s+/);
    let line1 = '';
    let line2 = '';
    for (const word of words) {
      const next = line1 ? `${line1} ${word}` : word;
      if (fonts.latin.widthOfTextAtSize(next, 7) > 115 && line1) {
        line2 = words.slice(words.indexOf(word)).join(' ');
        break;
      }
      line1 = next;
    }
    if (line1) put(page, fonts, frame, MARKS_1, line1.slice(0, 36), false);
    if (line2) put(page, fonts, frame, MARKS_2, line2.slice(0, 36), false);
  }

  const commodity = printable(
    values.nature || data.nature || values.handling || data.handling || values.commodity || '',
  );
  if (commodity) {
    put(page, fonts, frame, COMMODITY, commodity.slice(0, 48), false);
  }

  if (gw) put(page, fonts, frame, GROSS_TOP, gw.slice(0, 16), false);

  const cbm = formatCbm(
    values.chargeableWeight || data.chargeableWeight || values.measurement || '',
  );
  if (cbm) put(page, fonts, frame, CBM_TOP, cbm.slice(0, 12), false);

  if (containerRaw) {
    const parts = containerRaw.split(/\s*-\s*|\s*\/\s*/);
    put(page, fonts, frame, BD_CONTAINER, (parts[0] || containerRaw).slice(0, 18), false);
    if (parts[1]) put(page, fonts, frame, BD_TYPE, parts[1].slice(0, 14), false);
  }

  if (pieces) {
    const pkg = /pkg/i.test(pieces) ? pieces : `${pieces} PKG`;
    put(page, fonts, frame, BD_PACKAGES, pkg.slice(0, 12), false);
  }
}
