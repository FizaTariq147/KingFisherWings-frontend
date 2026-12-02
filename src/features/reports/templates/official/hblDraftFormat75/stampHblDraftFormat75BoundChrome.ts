import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat75Code } from './hblDraftFormat75.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_962 logo under B/L chips (primary IMG cm; pin also paints a duplicate). */
export const FORMAT_75_LOGO_BOX = {
  x: 388,
  y: 714,
  width: 111.9,
  height: 54,
};

/** Pin DESTINATION AGENT label — restamp if agent wipes nick it. */
export const FORMAT_75_DESTINATION_AGENT_LABEL = {
  x: 303,
  y: 635.8,
  size: 8,
  maxW: 160,
};

/** Pin "As Agency" under logo / above Destination Agent. */
const AS_AGENCY = { x: 490, y: 648.4, size: 10, maxW: 80 };

/** SHIPPERS REFERENCE value (pin blank under label @789.2). */
const REF_VALUE = { x: 302, y: 775.2, size: 8, maxW: 125 };
const REF_WIPE = { x: 301, y: 772, width: 130, height: 12 };

/** B/L-NO. value (pin PLMAAJEA… @440,775.2). */
const BL_VALUE = { x: 440, y: 775.2, size: 8, maxW: 125 };
const BL_WIPE = { x: 439, y: 772, width: 130, height: 12 };

/** Routing clamps. */
const PLACE_RECEIPT = { x: 22, y: 550.5, size: 8, maxW: 270 };
const VESSEL = { x: 22, y: 522.5, size: 8, maxW: 130 };
const VOYAGE = { x: 163, y: 522.5, size: 8, maxW: 120 };
const POL = { x: 22, y: 494.4, size: 8, maxW: 130 };
const POD = { x: 162, y: 494.4, size: 8, maxW: 130 };
const POD_DELIVERY = { x: 302, y: 494.4, size: 8, maxW: 260 };

/** Cargo band (pin rpm_ref_962). */
const MARKS = { x: 23, y: 458.4, size: 8, maxW: 200 };
const PACKAGES = { x: 232, y: 458.4, size: 8, maxW: 210 };
const GROSS_WT = { x: 456.6, y: 458.4, size: 8, maxW: 115 };
const STC = { x: 232, y: 447.7, size: 8, maxW: 210 };
const CBM = { x: 504.6, y: 444.4, size: 8, maxW: 65 };
const CONTAINER = { x: 23, y: 415.6, size: 8, maxW: 200 };
const SEAL = { x: 23, y: 404.9, size: 8, maxW: 200 };
const FREIGHT_TERMS_1 = { x: 232, y: 426.3, size: 8, maxW: 210 };
const FREIGHT_TERMS_2 = { x: 232, y: 415.6, size: 8, maxW: 210 };
const FREIGHT_TERMS_3 = { x: 232, y: 404.9, size: 8, maxW: 210 };
/** Freight column value under FREIGHT: (pin FREIGHT PREPAID @161,167.4). */
const FREIGHT_PREPAID = { x: 161, y: 167.4, size: 8, maxW: 130 };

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
    return /kgs?/i.test(cleaned) ? cleaned : `GR.WT : ${cleaned} KGS`;
  }
  return `GR.WT : ${num.toLocaleString('en-US', {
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
 * FORMAT_75: DESTINATION AGENT + As Agency unbound; BL/Ref + routing + cargo when bound.
 */
export function stampHblDraftFormat75BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat75Code(face.code)) return;

  put(page, fonts, frame, AS_AGENCY, 'As Agency', false);
  put(
    page,
    fonts,
    frame,
    FORMAT_75_DESTINATION_AGENT_LABEL,
    'DESTINATION AGENT:',
    false,
  );
  wipe(page, REF_WIPE.x, REF_WIPE.y, REF_WIPE.width, REF_WIPE.height, frame);
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);

  if (!data.entityBound) return;

  const ref = printable(
    values.referenceNo || data.referenceNo || values.jobNumber || data.jobNumber || '',
  );
  if (ref) put(page, fonts, frame, REF_VALUE, ref.slice(0, 28), true);

  const hbl = printable(values.hblNo || data.hblNo || '');
  if (hbl) put(page, fonts, frame, BL_VALUE, hbl.slice(0, 24), true);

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
    put(page, fonts, frame, POD_DELIVERY, pod, false);
  }

  const vesselRaw = printable(
    data.flightDate ||
      values.flightDate ||
      data.carrier ||
      values.carrier ||
      data.byCarrier ||
      '',
  );
  if (vesselRaw) {
    // Pin splits "CMA CGM" / "9887" — try vessel before slash, voyage after.
    const slash = vesselRaw.indexOf('/');
    if (slash > 0) {
      put(page, fonts, frame, VESSEL, vesselRaw.slice(0, slash).trim().slice(0, 28), false);
      put(page, fonts, frame, VOYAGE, vesselRaw.slice(slash + 1).trim().slice(0, 16), false);
    } else {
      put(page, fonts, frame, VESSEL, vesselRaw.slice(0, 28), false);
    }
  }

  // Cargo / freight terms — pin demo glyphs are skipped when bound; restamp into cells.
  const marks = printable(values.marks || data.marks || '');
  if (marks) put(page, fonts, frame, MARKS, marks.slice(0, 36), false);

  const pieces = printable(values.pieces || data.pieces || '');
  if (pieces) {
    const pkg = /package/i.test(pieces) ? pieces : `${pieces} PACKAGES`;
    put(page, fonts, frame, PACKAGES, pkg.slice(0, 28), false);
  }

  const gw = formatGrossWeight(values.grossWeight || data.grossWeight || '');
  if (gw) put(page, fonts, frame, GROSS_WT, gw.slice(0, 28), false);

  const commodity = printable(
    values.nature || data.nature || values.handling || data.handling || '',
  );
  if (commodity) {
    const stc = /^STC:/i.test(commodity) ? commodity : `STC: ${commodity}`;
    put(page, fonts, frame, STC, stc.slice(0, 42), false);
  }

  const cbm = formatCbm(values.chargeableWeight || data.chargeableWeight || '');
  if (cbm) put(page, fonts, frame, CBM, cbm.slice(0, 16), false);

  // Catalog mapper may join "container / SEAL NO. : seal" — pin shows two rows.
  const containerRaw = printable(values.containerNo || data.containerNo || '');
  const sealSplit = containerRaw.match(/^(.*?)\s*\/\s*SEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const container = printable(sealSplit ? sealSplit[1] : containerRaw);
  const sealOnly = printable(sealSplit ? sealSplit[2] : values.sealNo || '');
  if (container) put(page, fonts, frame, CONTAINER, container.slice(0, 36), false);
  if (sealOnly) put(page, fonts, frame, SEAL, sealOnly.slice(0, 28), false);

  const freightTerms = printable(values.prepaidMark || data.prepaidMark || '');
  if (freightTerms) {
    // Pin stacks FREIGHT PREPAID / ALL DESTINATION… / ACCOUNT across 3 rows.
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
