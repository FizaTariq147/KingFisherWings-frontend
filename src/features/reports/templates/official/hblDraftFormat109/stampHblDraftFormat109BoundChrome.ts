import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat109Code } from './hblDraftFormat109.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_1156 logo (IMG cm @21×771 82.86×40) top-left above Exporter. */
export const FORMAT_109_LOGO_BOX = {
  x: 21,
  y: 771,
  width: 82.86,
  height: 40,
};

/** Pin "7. FORWARDING AGENT" — restamp if agent wipes nick it. */
export const FORMAT_109_FORWARDING_AGENT_LABEL = {
  x: 302,
  y: 694.7,
  size: 7,
  maxW: 160,
};

/** 5a. B/L NUMBER value (pin PLMAAJEA… @438,745.2). */
const BL_VALUE = { x: 438, y: 745.2, size: 7, maxW: 130 };
const BL_WIPE = { x: 436, y: 740, width: 135, height: 14 };

/** 5. EXPORT REFERENCE value (pin INV : MBLCOPY… @302,716.5). */
const EXPORT_REF = { x: 302, y: 716.5, size: 7, maxW: 260 };
const EXPORT_REF_WIPE = { x: 300, y: 712, width: 270, height: 12 };

/** Routing value cells (pin rpm_ref_1156). */
const PLACE_RECEIPT = { x: 160, y: 552.5, size: 7, maxW: 130 };
const VESSEL = { x: 23, y: 525.5, size: 7, maxW: 130 };
const POL = { x: 160, y: 525.5, size: 7, maxW: 130 };
const POD = { x: 23, y: 498.5, size: 7, maxW: 130 };
const PLACE_DELIVERY = { x: 160, y: 498.5, size: 7, maxW: 130 };
const POINT_ORIGIN = { x: 302, y: 635.5, size: 7, maxW: 260 };

/** Cargo band (pin rpm_ref_1156). */
const MARKS_1 = { x: 27, y: 464.5, size: 7, maxW: 125 };
const MARKS_2 = { x: 27, y: 455.1, size: 7, maxW: 125 };
const MARKS_3 = { x: 27, y: 445.8, size: 7, maxW: 125 };
const PACKAGES = { x: 161, y: 464.5, size: 7, maxW: 65 };
const COMMODITY = { x: 233, y: 464.5, size: 7, maxW: 200 };
const FREIGHT_NOTE_1 = { x: 233, y: 445.8, size: 7, maxW: 200 };
const FREIGHT_NOTE_2 = { x: 233, y: 436.4, size: 7, maxW: 200 };
const GROSS = { x: 450, y: 465.5, size: 7, maxW: 60 };
const CBM = { x: 518, y: 465.5, size: 7, maxW: 50 };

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
export function stampHblDraftFormat109BlValue(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values?: Record<string, string> | null,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat109Code(face.code) || !data.entityBound) return;
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  const hbl = printable(values?.hblNo || data.hblNo || '');
  if (hbl) put(page, fonts, frame, BL_VALUE, hbl.slice(0, 28), true);
}

/**
 * FORMAT_109: FORWARDING AGENT unbound;
 * BL + export ref + routing + cargo when bound (hblDemoLeftover wipes pin demo).
 * Org chrome lives ONLY in FORWARDING AGENT + logo — never under-logo invent.
 * Pin has BY + AGENT FOR THE CARRIER labels only (no For/By org).
 */
export function stampHblDraftFormat109BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat109Code(face.code)) return;

  put(page, fonts, frame, FORMAT_109_FORWARDING_AGENT_LABEL, '7. FORWARDING AGENT', false);
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  wipe(page, EXPORT_REF_WIPE.x, EXPORT_REF_WIPE.y, EXPORT_REF_WIPE.width, EXPORT_REF_WIPE.height, frame);
  // Wipe pin POINT OF ORIGIN demo (CHENNAI) — restamp when bound.
  wipe(page, 300, 630, 270, 14, frame);

  if (!data.entityBound) return;

  const hbl = printable(values.hblNo || data.hblNo || '');
  if (hbl) put(page, fonts, frame, BL_VALUE, hbl.slice(0, 28), true);

  const exportRef = printable(
    values.referenceNo || data.referenceNo || values.jobNumber || data.jobNumber || '',
  );
  if (exportRef) put(page, fonts, frame, EXPORT_REF, exportRef.slice(0, 40), false);

  const pol = printable(
    data.portOfLoading ||
      values.portOfLoading ||
      data.departure ||
      values.departure ||
      values.pol ||
      '',
  );
  const receipt = printable(
    data.placeOfReceipt || values.placeOfReceipt || data.departure || values.departure || pol || '',
  );
  if (receipt) put(page, fonts, frame, PLACE_RECEIPT, receipt.slice(0, 32), false);
  if (receipt || pol) {
    put(page, fonts, frame, POINT_ORIGIN, (receipt || pol).slice(0, 40), false);
  }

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

  // Cargo — pin demo glyphs skipped when bound; restamp into cells.
  const marks = printable(values.marks || data.marks || '');
  const containerJoined = printable(values.containerNo || data.containerNo || '');
  const sealSplit = containerJoined.match(/^(.*?)\s*\/\s*SEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const containerRaw = printable(sealSplit ? sealSplit[1] : containerJoined);
  const seal = printable(values.sealNo || data.sealNo || (sealSplit ? sealSplit[2] : ''));
  const pieces = printable(values.pieces || data.pieces || '');
  const gw = formatKg(values.grossWeight || data.grossWeight || '');

  if (marks) put(page, fonts, frame, MARKS_1, marks.slice(0, 28), false);
  if (containerRaw) put(page, fonts, frame, MARKS_2, containerRaw.slice(0, 28), false);
  if (seal) put(page, fonts, frame, MARKS_3, seal.slice(0, 28), false);

  if (pieces) {
    const pkg = /pkg|package/i.test(pieces) ? pieces : `${pieces} PACKAGES`;
    put(page, fonts, frame, PACKAGES, pkg.slice(0, 16), false);
  }

  const commodity = printable(
    values.nature || data.nature || values.handling || data.handling || values.commodity || '',
  );
  if (commodity) {
    const withStc = /^STC:/i.test(commodity) ? commodity : `STC: ${commodity}`;
    put(page, fonts, frame, COMMODITY, withStc.slice(0, 48), false);
  }

  // Catalog maps LIVE.incoterm → prepaidMark (see generateCatalogLayoutPdf).
  const inco = printable(
    values.prepaidMark || data.prepaidMark || values.incoterm || data.incoterm || '',
  );
  if (inco) {
    // Prefer freight prepaid notes when mapped; else stamp short token.
    if (/FREIGHT|DESTINATION|PREPAID|COLLECT/i.test(inco)) {
      const parts = inco.split(/\s*\/\s*|\n/).map((p) => p.trim()).filter(Boolean);
      if (parts[0]) put(page, fonts, frame, FREIGHT_NOTE_1, parts[0].slice(0, 42), false);
      if (parts[1]) put(page, fonts, frame, FREIGHT_NOTE_2, parts[1].slice(0, 42), false);
    } else {
      put(page, fonts, frame, FREIGHT_NOTE_1, inco.slice(0, 28), false);
    }
  }

  if (gw) put(page, fonts, frame, GROSS, gw.slice(0, 16), false);

  const cbm = formatCbm(
    values.chargeableWeight || data.chargeableWeight || values.measurement || '',
  );
  if (cbm) put(page, fonts, frame, CBM, cbm.slice(0, 12), false);
}
