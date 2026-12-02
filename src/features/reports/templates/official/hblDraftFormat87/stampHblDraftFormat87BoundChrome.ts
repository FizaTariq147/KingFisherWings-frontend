import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat87Code } from './hblDraftFormat87.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_1025 logo (IMG cm @362×702 149.14×72) mid-right above Delivery Agent. */
export const FORMAT_87_LOGO_BOX = {
  x: 362,
  y: 702,
  width: 149.14,
  height: 72,
};

/** Pin "DELIVERY AGENT" — restamp if agent wipes nick it. */
export const FORMAT_87_DELIVERY_AGENT_LABEL = {
  x: 302,
  y: 542.5,
  size: 7,
  maxW: 250,
};

/** DOCUMENTS NO. / BILL OF LADING NO. values under labels @793.2. */
const DOC_VALUE = { x: 302, y: 780.2, size: 7, maxW: 125 };
const DOC_WIPE = { x: 300, y: 776, width: 130, height: 12 };
const BL_VALUE = { x: 438, y: 780.2, size: 7, maxW: 125 };
const BL_WIPE = { x: 436, y: 776, width: 130, height: 12 };

/** Routing clamps (pin rpm_ref_1025). */
const PLACE_RECEIPT = { x: 163, y: 531.5, size: 7, maxW: 125 };
const VESSEL = { x: 24, y: 496.5, size: 7, maxW: 125 };
const POL = { x: 164, y: 496.5, size: 7, maxW: 125 };
const POD = { x: 24, y: 461.5, size: 7, maxW: 125 };
const PLACE_DELIVERY = { x: 164, y: 461.5, size: 7, maxW: 125 };

/** Cargo band (pin rpm_ref_1025). */
const MARKS = { x: 23, y: 418.5, size: 7, maxW: 100 };
const PACKAGES = { x: 133, y: 418.5, size: 7, maxW: 65 };
const STC = { x: 203, y: 407.5, size: 7, maxW: 230 };
const GROSS_WT = { x: 454, y: 407.5, size: 7, maxW: 70 };
const CBM = { x: 534, y: 407.5, size: 7, maxW: 40 };
const CONTAINER = { x: 23, y: 390.4, size: 7, maxW: 165 };
const CONTAINER_TYPE = { x: 23, y: 381, size: 7, maxW: 100 };
const SEAL = { x: 23, y: 371.6, size: 7, maxW: 165 };
const FREIGHT_TERMS_1 = { x: 203, y: 388.8, size: 7, maxW: 230 };
const FREIGHT_TERMS_2 = { x: 203, y: 379.4, size: 7, maxW: 230 };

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
 * FORMAT_87: Delivery Agent label unbound; Doc/BL + routing + cargo when bound
 * (hblDemoLeftover wipes pin demo).
 */
export function stampHblDraftFormat87BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat87Code(face.code)) return;

  put(
    page,
    fonts,
    frame,
    FORMAT_87_DELIVERY_AGENT_LABEL,
    'DELIVERY AGENT',
    false,
  );
  wipe(page, DOC_WIPE.x, DOC_WIPE.y, DOC_WIPE.width, DOC_WIPE.height, frame);
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);

  if (!data.entityBound) return;

  const doc = printable(
    values.referenceNo ||
      data.referenceNo ||
      values.jobNumber ||
      data.jobNumber ||
      '',
  );
  if (doc) put(page, fonts, frame, DOC_VALUE, doc.slice(0, 28), true);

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

  const placeReceipt = printable(
    data.placeOfReceipt || values.placeOfReceipt || '',
  );
  if (placeReceipt) put(page, fonts, frame, PLACE_RECEIPT, placeReceipt, false);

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

  // Cargo / freight terms — pin demo glyphs skipped when bound; restamp into cells.
  const marks = printable(values.marks || data.marks || '');
  if (marks) put(page, fonts, frame, MARKS, marks.slice(0, 36), false);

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
    put(page, fonts, frame, STC, stc.slice(0, 48), false);
  }

  const gw = formatGrossWeight(values.grossWeight || data.grossWeight || '');
  if (gw) put(page, fonts, frame, GROSS_WT, gw.slice(0, 18), false);

  const cbm = formatCbm(values.chargeableWeight || data.chargeableWeight || '');
  if (cbm) put(page, fonts, frame, CBM, cbm.slice(0, 14), false);

  const containerRaw = printable(values.containerNo || data.containerNo || '');
  const sealSplit = containerRaw.match(/^(.*?)\s*\/\s*SEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const container = printable(sealSplit ? sealSplit[1] : containerRaw);
  const sealOnly = printable(sealSplit ? sealSplit[2] : values.sealNo || '');
  if (container) {
    const typeMatch = container.match(/\b(\d{2}'\s*DC|\d{2}'\s*HC|\d{2}'\s*[A-Z]{2})\b/i);
    const contBase = container
      .replace(/\b(\d{2}'\s*DC|\d{2}'\s*HC|\d{2}'\s*[A-Z]{2})\b/i, '')
      .replace(/\s*-\s*$/, '')
      .replace(/\s*\/\s*$/, '')
      .trim();
    const contLine = contBase
      ? `CNTR NO: ${contBase}${typeMatch ? ` / ${typeMatch[1]}` : ''}`.slice(0, 42)
      : container.slice(0, 42);
    put(page, fonts, frame, CONTAINER, contLine, false);
    if (typeMatch && /\/\s*\d{2}'/i.test(contLine) === false) {
      put(page, fonts, frame, CONTAINER_TYPE, typeMatch[1], false);
    } else if (typeMatch && /DC$/i.test(typeMatch[1])) {
      // Pin splits "20' DC" across two baselines when long — keep type crumb if needed.
      put(page, fonts, frame, CONTAINER_TYPE, 'DC', false);
    }
  }
  if (sealOnly) {
    const sealLine = /^A\/SEAL|^Seal|^SEAL/i.test(sealOnly)
      ? sealOnly
      : `A/SEAL NO:${sealOnly}`;
    put(page, fonts, frame, SEAL, sealLine.slice(0, 36), false);
  }

  const freightTerms = printable(values.prepaidMark || data.prepaidMark || '');
  if (freightTerms) {
    const parts = freightTerms
      .split(/\s*\/\s*|\n/)
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length >= 2) {
      put(page, fonts, frame, FREIGHT_TERMS_1, parts[0].slice(0, 42), false);
      put(page, fonts, frame, FREIGHT_TERMS_2, parts.slice(1).join(' ').slice(0, 48), false);
    } else {
      put(page, fonts, frame, FREIGHT_TERMS_1, freightTerms.slice(0, 42), false);
    }
  }
}
