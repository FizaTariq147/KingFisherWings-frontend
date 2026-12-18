import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { hblFitWholeWords, hblPrintable, hblRealMarksOnly, hblSplitContainerNumbers } from '../hblShared/hblBoundText';
import { isHblDraftFormat89Code } from './hblDraftFormat89.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_1027 logo (IMG cm @369×702 134.64×65) mid-right above legal. */
export const FORMAT_89_LOGO_BOX = {
  x: 369,
  y: 702,
  width: 134.64,
  height: 65,
};

/** Pin "To Obtain Delivery Contact" — restamp if agent wipes nick it. */
export const FORMAT_89_DELIVERY_CONTACT_LABEL = {
  x: 301,
  y: 567.5,
  size: 8,
  maxW: 250,
};

/** Pin DRAFT watermark beside Particulars / above freight (rpm_ref_1027). */
const DRAFT_MARK = { x: 477, y: 169.2, size: 12, maxW: 70 };

/** Pin Authorised Signatory under For line. */
const AUTHORISED = { x: 440.4, y: 46.5, size: 8, maxW: 120 };

/** MTD No. value (pin PLMAAJEA… @351,781.5). */
const MTD_VALUE = { x: 351, y: 781.5, size: 8, maxW: 100 };
const MTD_WIPE = { x: 349, y: 778, width: 105, height: 12 };

/** FMC No. demo wipe (no live field — leave empty). */
const FMC_WIPE = { x: 349, y: 767, width: 105, height: 12 };

/** Routing value clamps (pin rpm_ref_1027). */
const PLACE_ACCEPTANCE = { x: 22, y: 556.5, size: 8, maxW: 85 };
const PLACE_ACCEPTANCE_2 = { x: 22, y: 545.7, size: 8, maxW: 85 };
const POL = { x: 204, y: 556.5, size: 8, maxW: 90 };
const POL_2 = { x: 204, y: 545.7, size: 8, maxW: 90 };
const POD = { x: 22, y: 522.5, size: 8, maxW: 130 };
const POD_2 = { x: 22, y: 511.7, size: 8, maxW: 130 };
const PLACE_DELIVERY = { x: 163, y: 522.5, size: 8, maxW: 130 };
const PLACE_DELIVERY_2 = { x: 163, y: 511.7, size: 8, maxW: 130 };
const VESSEL = { x: 22, y: 489.5, size: 7, maxW: 150 };

/** Cargo band (pin rpm_ref_1027). */
const CONTAINER = { x: 23, y: 440.4, size: 8, maxW: 95 };
const MARKS = { x: 123, y: 440.4, size: 8, maxW: 85 };
const STC = { x: 216, y: 440.4, size: 8, maxW: 210 };
const GROSS_TOP = { x: 466.7, y: 440.4, size: 8, maxW: 70 };
const CBM_TOP = { x: 544.1, y: 440.4, size: 8, maxW: 45 };
const SEAL = { x: 23, y: 429.7, size: 8, maxW: 95 };
const FREIGHT_TERMS_1 = { x: 216, y: 419, size: 8, maxW: 210 };
const FREIGHT_TERMS_2 = { x: 216, y: 408.3, size: 8, maxW: 210 };
const FREIGHT_TERMS_3 = { x: 216, y: 397.6, size: 8, maxW: 210 };

const printable = hblPrintable;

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
  const cleaned = printable(text);
  if (!cleaned) return;
  let size = slot.size;
  let line = hblFitWholeWords(fonts.latin, cleaned, size, slot.maxW);
  while (size > 5.5 && fonts.latin.widthOfTextAtSize(line, size) > slot.maxW) {
    size -= 0.25;
    line = hblFitWholeWords(fonts.latin, cleaned, size, slot.maxW);
  }
  if (!line) return;
  wipe(page, slot.x - 1, slot.y - 1, slot.maxW + 2, slot.size + 3, frame);
  page.drawText(line, {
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

function splitTwoLinePort(
  raw: string,
): { line1: string; line2: string } {
  const cleaned = printable(raw);
  if (!cleaned) return { line1: '', line2: '' };
  // Pin wraps "CHENNAI (EX" / "MADRAS), INDIA" and "JEBEL ALI, UNITED ARAB" / "EMIRATES".
  const madras = cleaned.match(/^(.*?)\s*\(\s*EX\s+(.*)$/i);
  if (madras) {
    return {
      line1: `${madras[1].trim()} (EX`.slice(0, 22),
      line2: madras[2].trim(),
    };
  }
  const arab = cleaned.match(/^(.*?UNITED ARAB)\s+(EMIRATES.*)$/i);
  if (arab) {
    return { line1: arab[1].slice(0, 28), line2: arab[2].slice(0, 22) };
  }
  if (cleaned.length <= 22) return { line1: cleaned, line2: '' };
  const cut = cleaned.lastIndexOf(' ', 22);
  const at = cut > 8 ? cut : 22;
  return {
    line1: cleaned.slice(0, at).trim(),
    line2: cleaned.slice(at).trim(),
  };
}

/**
 * Restamp MTD after logo / section restroke (page-loop has `data` only).
 */
export function stampHblDraftFormat89BlValue(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values?: Record<string, string> | null,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat89Code(face.code) || !data.entityBound) return;
  wipe(page, MTD_WIPE.x, MTD_WIPE.y, MTD_WIPE.width, MTD_WIPE.height, frame);
  wipe(page, FMC_WIPE.x, FMC_WIPE.y, FMC_WIPE.width, FMC_WIPE.height, frame);
  const mtd = printable(values?.hblNo || data.hblNo || '');
  if (mtd) put(page, fonts, frame, MTD_VALUE, mtd, true);
}

/**
 * FORMAT_89: DRAFT + To Obtain Delivery + Authorised unbound;
 * MTD + routing + cargo when bound (pin HAS logo).
 */
export function stampHblDraftFormat89BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat89Code(face.code)) return;

  put(page, fonts, frame, DRAFT_MARK, 'DRAFT', true);
  put(
    page,
    fonts,
    frame,
    FORMAT_89_DELIVERY_CONTACT_LABEL,
    'To Obtain Delivery Contact',
    true,
  );
  put(page, fonts, frame, AUTHORISED, '(Authorised signatory)', false);
  wipe(page, MTD_WIPE.x, MTD_WIPE.y, MTD_WIPE.width, MTD_WIPE.height, frame);
  wipe(page, FMC_WIPE.x, FMC_WIPE.y, FMC_WIPE.width, FMC_WIPE.height, frame);

  if (!data.entityBound) return;

  const mtd = printable(values.hblNo || data.hblNo || '');
  if (mtd) put(page, fonts, frame, MTD_VALUE, mtd, true);

  const vesselRaw = printable(
    data.flightDate ||
      values.flightDate ||
      data.carrier ||
      values.carrier ||
      data.byCarrier ||
      '',
  );
  if (vesselRaw) {
    put(page, fonts, frame, VESSEL, vesselRaw, false);
  }

  const pol = printable(
    data.portOfLoading || values.portOfLoading || data.departure || values.departure || '',
  );
  if (pol) {
    const { line1, line2 } = splitTwoLinePort(pol);
    if (line1) put(page, fonts, frame, POL, line1, false);
    if (line2) put(page, fonts, frame, POL_2, line2, false);
    // Place of Acceptance mirrors POL on pin when no separate receipt field.
    const acceptance = printable(data.placeOfReceipt || values.placeOfReceipt || pol);
    const acc = splitTwoLinePort(acceptance);
    if (acc.line1) put(page, fonts, frame, PLACE_ACCEPTANCE, acc.line1, false);
    if (acc.line2) put(page, fonts, frame, PLACE_ACCEPTANCE_2, acc.line2, false);
  }

  const pod = printable(
    data.portOfDischarge ||
      values.portOfDischarge ||
      data.destination ||
      values.destination ||
      '',
  );
  if (pod) {
    const { line1, line2 } = splitTwoLinePort(pod);
    if (line1) put(page, fonts, frame, POD, line1, false);
    if (line2) put(page, fonts, frame, POD_2, line2, false);
    const delivery = printable(data.placeOfDelivery || values.placeOfDelivery || pod);
    const del = splitTwoLinePort(delivery);
    if (del.line1) put(page, fonts, frame, PLACE_DELIVERY, del.line1, false);
    if (del.line2) put(page, fonts, frame, PLACE_DELIVERY_2, del.line2, false);
  }

  // Cargo / freight — pin demo glyphs skipped when bound; restamp into cells.
  const containerRaw = printable(values.containerNo || data.containerNo || '');
  const sealSplit = containerRaw.match(/^(.*?)\s*\/\s*SEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const container = printable(sealSplit ? sealSplit[1] : containerRaw);
  const sealOnly = printable(sealSplit ? sealSplit[2] : values.sealNo || '');
  if (container) put(page, fonts, frame, CONTAINER, container, false);
  if (sealOnly) {
    const sealLine = /^Actual Seal|^Seal/i.test(sealOnly)
      ? sealOnly
      : `Actual Seal : ${sealOnly}`;
    put(page, fonts, frame, SEAL, sealLine, false);
  }

  const containerNos = hblSplitContainerNumbers(values.containerNo || data.containerNo || '');
  const marks = hblRealMarksOnly(values.marks || data.marks || '', containerNos);
  if (marks) put(page, fonts, frame, MARKS, marks, false);

  const commodity = printable(
    values.nature || data.nature || values.handling || data.handling || '',
  );
  if (commodity) {
    const stc = /^STC:/i.test(commodity) ? commodity : `STC: ${commodity}`;
    put(page, fonts, frame, STC, stc, false);
  }

  const gw = formatKg(values.grossWeight || data.grossWeight || '');
  if (gw) put(page, fonts, frame, GROSS_TOP, gw, false);

  const cbm = formatCbm(values.chargeableWeight || data.chargeableWeight || '');
  if (cbm) put(page, fonts, frame, CBM_TOP, cbm, false);

  const freightTerms = printable(values.prepaidMark || data.prepaidMark || '');
  if (freightTerms) {
    const parts = freightTerms
      .split(/\s*\/\s*|\n/)
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length >= 2) {
      put(page, fonts, frame, FREIGHT_TERMS_1, parts[0], false);
      const rest = parts.slice(1).join(' ');
      const words = rest.split(/\s+/);
      const mid = Math.ceil(words.length / 2);
      put(page, fonts, frame, FREIGHT_TERMS_2, words.slice(0, mid).join(' '), false);
      const tail = words.slice(mid).join(' ');
      if (tail) put(page, fonts, frame, FREIGHT_TERMS_3, tail, false);
    } else {
      put(page, fonts, frame, FREIGHT_TERMS_1, freightTerms, false);
    }
  }
}
