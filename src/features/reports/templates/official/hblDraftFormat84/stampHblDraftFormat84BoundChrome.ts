import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat84Code } from './hblDraftFormat84.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_1019 logo fills CARRIER cell (IMG cm). */
export const FORMAT_84_LOGO_BOX = {
  x: 343,
  y: 662,
  width: 184.36,
  height: 89,
};

/** Pin "DESTINATION AGENT -" — restamp if agent wipes nick it. */
export const FORMAT_84_DESTINATION_AGENT_LABEL = {
  x: 302,
  y: 646.5,
  size: 7,
  maxW: 160,
};

/** Pin "(as agents on behalf of carrier)" — pin has no For/By org line. */
const AS_AGENTS = {
  x: 254,
  y: 26.5,
  size: 7,
  maxW: 200,
};

/** SHIPPPER'S REFERENCE value (pin blank under label @795.5). */
const REF_VALUE = { x: 303, y: 780.5, size: 7, maxW: 125 };
const REF_WIPE = { x: 302, y: 776, width: 130, height: 12 };

/** B/L -NO. value (pin PLMAAJEA… @449,780.5). */
const BL_VALUE = { x: 449, y: 780.5, size: 7, maxW: 115 };
const BL_WIPE = { x: 448, y: 776, width: 120, height: 12 };

/** Routing clamps (pin rpm_ref_1019). */
const VESSEL = { x: 30, y: 527.5, size: 7, maxW: 120 };
const VOYAGE = { x: 162, y: 527.5, size: 7, maxW: 120 };
const PLACE_DELIVERY = { x: 311, y: 526.5, size: 7, maxW: 250 };
const POL = { x: 30, y: 498.5, size: 7, maxW: 120 };
const POD = { x: 162, y: 498.5, size: 7, maxW: 130 };
const FREIGHT_TERMS = { x: 317, y: 498.5, size: 7, maxW: 120 };

/** Cargo band. */
const CONTAINER = { x: 30, y: 464.5, size: 7, maxW: 120 };
const SEAL = { x: 30, y: 455.1, size: 7, maxW: 120 };
const MARKS = { x: 30, y: 408.2, size: 7, maxW: 120 };
const PACKAGES = { x: 163, y: 464.5, size: 7, maxW: 60 };
const STC = { x: 232, y: 464.5, size: 7, maxW: 200 };
const GROSS_WT = { x: 438, y: 464.5, size: 7, maxW: 60 };
const CBM = { x: 502, y: 464.5, size: 7, maxW: 55 };
const FREIGHT_TERMS_1 = { x: 232, y: 445.8, size: 7, maxW: 200 };
const FREIGHT_TERMS_2 = { x: 232, y: 436.4, size: 7, maxW: 200 };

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
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  })} CBM`;
}

/**
 * FORMAT_84: DESTINATION AGENT + as-agents unbound;
 * BL/Ref + routing + cargo when bound (hblDemoLeftover wipes pin cargo).
 */
export function stampHblDraftFormat84BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat84Code(face.code)) return;

  put(
    page,
    fonts,
    frame,
    FORMAT_84_DESTINATION_AGENT_LABEL,
    'DESTINATION AGENT -',
    true,
  );
  put(page, fonts, frame, AS_AGENTS, '(as agents on behalf of carrier)', false);
  wipe(page, REF_WIPE.x, REF_WIPE.y, REF_WIPE.width, REF_WIPE.height, frame);
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);

  if (!data.entityBound) return;

  const ref = printable(
    values.referenceNo || data.referenceNo || values.jobNumber || data.jobNumber || '',
  );
  if (ref) put(page, fonts, frame, REF_VALUE, ref.slice(0, 28), true);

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
    if (slash > 0) {
      put(page, fonts, frame, VESSEL, vesselRaw.slice(0, slash).trim().slice(0, 28), false);
      put(page, fonts, frame, VOYAGE, vesselRaw.slice(slash + 1).trim().slice(0, 16), false);
    } else {
      put(page, fonts, frame, VESSEL, vesselRaw.slice(0, 28), false);
    }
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

  // Cargo / freight terms — pin demo glyphs skipped when bound; restamp into cells.
  const marks = printable(values.marks || data.marks || '');
  if (marks) put(page, fonts, frame, MARKS, marks.slice(0, 36), false);

  const pieces = printable(values.pieces || data.pieces || '');
  if (pieces) {
    const pkg = /package/i.test(pieces) ? pieces : `${pieces} PACKAGES`;
    put(page, fonts, frame, PACKAGES, pkg.slice(0, 20), false);
  }

  const gw = formatGrossWeight(values.grossWeight || data.grossWeight || '');
  if (gw) put(page, fonts, frame, GROSS_WT, gw.slice(0, 20), false);

  const commodity = printable(
    values.nature || data.nature || values.handling || data.handling || '',
  );
  if (commodity) {
    const stc = /^STC:/i.test(commodity) ? commodity : `STC: ${commodity}`;
    put(page, fonts, frame, STC, stc.slice(0, 42), false);
  }

  const cbm = formatCbm(values.chargeableWeight || data.chargeableWeight || '');
  if (cbm) put(page, fonts, frame, CBM, cbm.slice(0, 14), false);

  const containerRaw = printable(values.containerNo || data.containerNo || '');
  const sealSplit = containerRaw.match(/^(.*?)\s*\/\s*SEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const container = printable(sealSplit ? sealSplit[1] : containerRaw);
  const sealOnly = printable(sealSplit ? sealSplit[2] : values.sealNo || '');
  if (container) put(page, fonts, frame, CONTAINER, container.slice(0, 36), false);
  if (sealOnly) {
    const sealLine = /^Actual Seal|^Seal/i.test(sealOnly)
      ? sealOnly
      : `Actual Seal : ${sealOnly}`;
    put(page, fonts, frame, SEAL, sealLine.slice(0, 36), false);
  }

  const freightTerms = printable(values.prepaidMark || data.prepaidMark || '');
  if (freightTerms) {
    const parts = freightTerms
      .split(/\s*\/\s*|\n/)
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length >= 2) {
      put(page, fonts, frame, FREIGHT_TERMS_1, parts[0].slice(0, 40), false);
      put(page, fonts, frame, FREIGHT_TERMS_2, parts.slice(1).join(' ').slice(0, 48), false);
    } else {
      put(page, fonts, frame, FREIGHT_TERMS_1, freightTerms.slice(0, 40), false);
    }
    if (/prepaid/i.test(freightTerms)) {
      put(page, fonts, frame, FREIGHT_TERMS, 'PREPAID', false);
    }
  }
}
