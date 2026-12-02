import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat97Code } from './hblDraftFormat97.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_1079 logo (IMG cm @323×632 227.86×110) mid-right above Agents. */
export const FORMAT_97_LOGO_BOX = {
  x: 323,
  y: 632,
  width: 227.86,
  height: 110,
};

/** Pin "AGENTS AT PORT OF DISCHARGE" — restamp if agent wipes nick it. */
export const FORMAT_97_AGENTS_LABEL = {
  x: 304,
  y: 619.5,
  size: 8,
  maxW: 268,
};

/**
 * Excess Value header cell (H 202.5→94.5 right of V 304). Pin Arial spills past
 * outer V 575 — restamp shrunk/wrapped so restroke cannot cut the line.
 */
const EXCESS_WIPE = { x: 306, y: 188, width: 266, height: 14 };
const EXCESS_MAX_W = 258;
const EXCESS_LINE =
  'Excess Value Declaration: Refer to Clause 11 (4) & (5) on reverse side';

/** Pin "By:" under Signed on behalf of the Carrier — label only (no org on pin). */
const BY_LABEL = { x: 308, y: 25.4, size: 8, maxW: 40 };

/** Bill/Lading Number value (pin PLMAAJEA… @453,780.5). */
const BL_VALUE = { x: 453, y: 780.5, size: 8, maxW: 115 };
const BL_WIPE = { x: 450, y: 776, width: 120, height: 14 };

/** Shipper's Reference value (pin B/EXP… @453,750.5). */
const REF_VALUE = { x: 453, y: 750.5, size: 8, maxW: 115 };
const REF_WIPE = { x: 450, y: 746, width: 120, height: 14 };

/** Left routing value cells (pin rpm_ref_1079). */
const PLACE_RECEIPT = { x: 22, y: 526.5, size: 7, maxW: 130 };
const POL = { x: 164, y: 524.5, size: 8, maxW: 130 };
const FREIGHT_PAYABLE = { x: 303, y: 524.5, size: 8, maxW: 125 };
const VESSEL = { x: 22, y: 497.4, size: 8, maxW: 130 };
const POD = { x: 164, y: 497.4, size: 8, maxW: 130 };
const PLACE_DELIVERY = { x: 303, y: 497.4, size: 8, maxW: 125 };

/** Cargo band (pin rpm_ref_1079). */
const MARKS = { x: 21, y: 458.4, size: 8, maxW: 130 };
const STC = { x: 164, y: 458.4, size: 8, maxW: 260 };
const GROSS_TOP = { x: 464.7, y: 458.4, size: 8, maxW: 55 };
const CBM_TOP = { x: 542.1, y: 458.4, size: 8, maxW: 40 };
const CONTAINER = { x: 21, y: 437, size: 8, maxW: 130 };
const FREIGHT_TERMS_1 = { x: 164, y: 437, size: 8, maxW: 260 };
const SEAL = { x: 21, y: 426.3, size: 8, maxW: 130 };
const FREIGHT_TERMS_2 = { x: 164, y: 426.3, size: 8, maxW: 260 };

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

/** Fit Excess Value into right header cell left of V 575. */
function stampFormat97ExcessValue(
  page: PDFPage,
  fonts: FaceFonts,
  frame?: PageFrame | null,
): void {
  wipe(page, EXCESS_WIPE.x, EXCESS_WIPE.y, EXCESS_WIPE.width, EXCESS_WIPE.height, frame);
  let size = 6;
  let draw = EXCESS_LINE;
  while (size > 4.5 && fonts.latin.widthOfTextAtSize(draw, size) > EXCESS_MAX_W) {
    size -= 0.25;
  }
  // Two-line wrap if still too wide.
  if (fonts.latin.widthOfTextAtSize(draw, size) > EXCESS_MAX_W) {
    const words = EXCESS_LINE.split(/\s+/);
    let line1 = '';
    let line2 = '';
    for (const word of words) {
      const next = line1 ? `${line1} ${word}` : word;
      if (fonts.latin.widthOfTextAtSize(next, size) > EXCESS_MAX_W && line1) {
        line2 = words.slice(words.indexOf(word)).join(' ');
        break;
      }
      line1 = next;
    }
    if (!line2) {
      line1 = EXCESS_LINE.slice(0, 48);
      line2 = EXCESS_LINE.slice(48);
    }
    wipe(page, EXCESS_WIPE.x, 186, EXCESS_WIPE.width, 16, frame);
    page.drawText(line1, {
      x: 308,
      y: 196,
      size,
      font: fonts.latin,
      color: INK,
    });
    let draw2 = line2;
    while (
      draw2.length > 1 &&
      fonts.latin.widthOfTextAtSize(draw2, size) > EXCESS_MAX_W
    ) {
      draw2 = draw2.slice(0, -1);
    }
    page.drawText(draw2, {
      x: 308,
      y: 188.5,
      size,
      font: fonts.latin,
      color: INK,
    });
    return;
  }
  while (draw.length > 1 && fonts.latin.widthOfTextAtSize(draw, size) > EXCESS_MAX_W) {
    draw = draw.slice(0, -1);
  }
  page.drawText(draw, {
    x: 308,
    y: 194.6,
    size,
    font: fonts.latin,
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
export function stampHblDraftFormat97BlValue(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values?: Record<string, string> | null,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat97Code(face.code) || !data.entityBound) return;
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  const hbl = printable(values?.hblNo || data.hblNo || '');
  if (hbl) put(page, fonts, frame, BL_VALUE, hbl.slice(0, 28), true);
  wipe(page, REF_WIPE.x, REF_WIPE.y, REF_WIPE.width, REF_WIPE.height, frame);
  const ref = printable(values?.referenceNo || data.referenceNo || data.jobNumber || '');
  if (ref) put(page, fonts, frame, REF_VALUE, ref.slice(0, 28), false);
}

/**
 * FORMAT_97: Agents label + By unbound; Excess Value always;
 * BL + routing + cargo when bound (hblDemoLeftover wipes pin demo).
 * Org chrome lives ONLY under AGENTS AT PORT OF DISCHARGE — never in logo cell.
 */
export function stampHblDraftFormat97BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat97Code(face.code)) return;

  put(
    page,
    fonts,
    frame,
    FORMAT_97_AGENTS_LABEL,
    'AGENTS AT PORT OF DISCHARGE',
    false,
  );
  put(page, fonts, frame, BY_LABEL, 'By:', false);
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  wipe(page, REF_WIPE.x, REF_WIPE.y, REF_WIPE.width, REF_WIPE.height, frame);

  // Excess Value — always restamp inside cell (pin spills past V 575).
  stampFormat97ExcessValue(page, fonts, frame);

  if (!data.entityBound) return;

  const hbl = printable(values.hblNo || data.hblNo || '');
  if (hbl) put(page, fonts, frame, BL_VALUE, hbl.slice(0, 28), true);

  const ref = printable(values.referenceNo || data.referenceNo || data.jobNumber || '');
  if (ref) put(page, fonts, frame, REF_VALUE, ref.slice(0, 28), false);

  const receipt = printable(
    data.placeOfReceipt || values.placeOfReceipt || data.departure || values.departure || '',
  );
  if (receipt) put(page, fonts, frame, PLACE_RECEIPT, receipt.slice(0, 32), false);

  const pol = printable(
    data.portOfLoading || values.portOfLoading || data.departure || values.departure || values.pol || '',
  );
  if (pol) {
    put(page, fonts, frame, POL, pol.slice(0, 32), false);
    put(page, fonts, frame, FREIGHT_PAYABLE, pol.split(',')[0].slice(0, 24), false);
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
    put(page, fonts, frame, VESSEL, vesselRaw.slice(0, 28), false);
  }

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

  // Cargo / freight — pin demo glyphs skipped when bound; restamp into cells.
  const marks = printable(values.marks || data.marks || '');
  if (marks) put(page, fonts, frame, MARKS, marks.slice(0, 28), false);

  const containerJoined = printable(values.containerNo || data.containerNo || '');
  const sealSplit = containerJoined.match(/^(.*?)\s*\/\s*SEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const containerRaw = printable(sealSplit ? sealSplit[1] : containerJoined);
  const sealOnly = printable(sealSplit ? sealSplit[2] : values.sealNo || '');
  if (containerRaw) put(page, fonts, frame, CONTAINER, containerRaw.slice(0, 28), false);
  if (sealOnly) put(page, fonts, frame, SEAL, `Seal No : ${sealOnly}`.slice(0, 28), false);

  const commodity = printable(
    values.nature || data.nature || values.handling || data.handling || values.commodity || '',
  );
  if (commodity) {
    const stc = /^STC:/i.test(commodity) ? commodity : `STC: ${commodity}`;
    put(page, fonts, frame, STC, stc.slice(0, 48), false);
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
      put(page, fonts, frame, FREIGHT_TERMS_1, parts[0].slice(0, 48), false);
      put(page, fonts, frame, FREIGHT_TERMS_2, parts.slice(1).join(' ').slice(0, 48), false);
    } else {
      put(page, fonts, frame, FREIGHT_TERMS_1, freightTerms.slice(0, 48), false);
    }
  }
}
