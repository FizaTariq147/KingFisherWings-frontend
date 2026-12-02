import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat96Code } from './hblDraftFormat96.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_1077 logo (IMG cm @301×614.21 273×131.79) mid-right above For delivery. */
export const FORMAT_96_LOGO_BOX = {
  x: 301,
  y: 614.21,
  width: 273,
  height: 131.79,
};

/** Pin "For delivery please contact" — restamp if agent wipes nick it. */
export const FORMAT_96_DELIVERY_CONTACT_LABEL = {
  x: 304,
  y: 566.5,
  size: 8,
  maxW: 268,
};

/** Pin DRAFT watermark bottom-left of cargo/signature band. */
const DRAFT_MARK = { x: 88, y: 32.2, size: 12, maxW: 80 };

/**
 * Excess Value cell (H 116.5→92.5, left of V 214.5). Pin Arial spills past the
 * divider — restamp shrunk/wrapped so V 214.5 restroke cannot cut the line.
 */
const EXCESS_WIPE = { x: 21, y: 94, width: 192, height: 22 };
const EXCESS_MAX_W = 188;
const EXCESS_LINE_1 = 'Excess Value Description:Refer to Clause 6(5)(B)+(C)';
const EXCESS_LINE_2 = 'on reverse side';

/** Pin "By:" under Signed on behalf of the Carrier. */
const BY_LABEL = { x: 376, y: 81.5, size: 8, maxW: 40 };

/** B/L Number value (pin PLMAAJEA… @364,791.5). */
const BL_VALUE = { x: 364, y: 791.5, size: 8, maxW: 200 };
const BL_WIPE = { x: 360, y: 787, width: 210, height: 14 };

/** Left routing value cells (pin rpm_ref_1077). */
const PLACE_RECEIPT = { x: 164, y: 553.5, size: 8, maxW: 130 };
const VESSEL = { x: 22, y: 526.5, size: 7, maxW: 130 };
const POL = { x: 164, y: 524.5, size: 8, maxW: 130 };
const POD = { x: 22, y: 497.4, size: 8, maxW: 130 };
const PLACE_DELIVERY = { x: 164, y: 497.4, size: 8, maxW: 130 };

/** Cargo band (pin rpm_ref_1077). */
const MARKS = { x: 20, y: 458.4, size: 8, maxW: 95 };
const PACKAGES = { x: 123, y: 458.4, size: 8, maxW: 85 };
const STC_HEADER = { x: 216, y: 459.5, size: 7, maxW: 210 };
const STC = { x: 216, y: 447.4, size: 8, maxW: 210 };
const GROSS_TOP = { x: 471.7, y: 458.4, size: 8, maxW: 55 };
const CBM_TOP = { x: 542.1, y: 458.4, size: 8, maxW: 40 };
const SEAL = { x: 20, y: 447.7, size: 8, maxW: 95 };
const FREIGHT_TERMS_1 = { x: 216, y: 426, size: 8, maxW: 210 };
const FREIGHT_TERMS_2 = { x: 216, y: 415.3, size: 8, maxW: 210 };
const FREIGHT_TERMS_3 = { x: 216, y: 404.6, size: 8, maxW: 210 };
const LEFT_PKGS = { x: 20, y: 437, size: 8, maxW: 95 };
const LEFT_GW = { x: 20, y: 426.3, size: 8, maxW: 95 };
const LEFT_CBM = { x: 20, y: 415.6, size: 8, maxW: 95 };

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

/** Fit Excess Value into H 116.5→92.5 / left of V 214.5 (pin 2-line layout, shrink). */
function stampFormat96ExcessValue(
  page: PDFPage,
  fonts: FaceFonts,
  frame?: PageFrame | null,
): void {
  wipe(page, EXCESS_WIPE.x, EXCESS_WIPE.y, EXCESS_WIPE.width, EXCESS_WIPE.height, frame);
  let size = 7;
  while (
    size > 5.5 &&
    fonts.latin.widthOfTextAtSize(EXCESS_LINE_1, size) > EXCESS_MAX_W
  ) {
    size -= 0.25;
  }
  const lines = [
    { text: EXCESS_LINE_1, y: 108.5 },
    { text: EXCESS_LINE_2, y: 99.1 },
  ];
  for (const line of lines) {
    let draw = line.text;
    let drawSize = size;
    while (
      drawSize > 5.5 &&
      fonts.latin.widthOfTextAtSize(draw, drawSize) > EXCESS_MAX_W
    ) {
      drawSize -= 0.25;
    }
    while (
      draw.length > 1 &&
      fonts.latin.widthOfTextAtSize(draw, drawSize) > EXCESS_MAX_W
    ) {
      draw = draw.slice(0, -1);
    }
    page.drawText(draw, {
      x: 23,
      y: line.y,
      size: drawSize,
      font: fonts.latin,
      color: INK,
    });
  }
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
  const cleaned = printable(raw).replace(/,/g, '').replace(/\s*KGS?/i, '').replace(/\s*CBM/i, '');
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
export function stampHblDraftFormat96BlValue(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values?: Record<string, string> | null,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat96Code(face.code) || !data.entityBound) return;
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  const hbl = printable(values?.hblNo || data.hblNo || '');
  if (hbl) put(page, fonts, frame, BL_VALUE, hbl.slice(0, 28), true);
}

/**
 * FORMAT_96: For delivery label + By + DRAFT unbound;
 * BL + routing + cargo when bound (hblDemoLeftover wipes pin demo).
 * Org chrome lives ONLY under For delivery please contact — never in logo cell.
 */
export function stampHblDraftFormat96BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat96Code(face.code)) return;

  put(
    page,
    fonts,
    frame,
    FORMAT_96_DELIVERY_CONTACT_LABEL,
    'For delivery please contact',
    false,
  );
  put(page, fonts, frame, BY_LABEL, 'By:', false);
  put(page, fonts, frame, DRAFT_MARK, 'DRAFT', true);
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);

  // Excess Value — always restamp inside cell (pin spills past V 214.5).
  stampFormat96ExcessValue(page, fonts, frame);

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
    put(page, fonts, frame, VESSEL, vesselRaw.slice(0, 28), false);
  }

  const pol = printable(
    data.portOfLoading || values.portOfLoading || data.departure || values.departure || values.pol || '',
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

  // Cargo / freight — pin demo glyphs skipped when bound; restamp into cells.
  const containerJoined = printable(values.containerNo || data.containerNo || '');
  const sealSplit = containerJoined.match(/^(.*?)\s*\/\s*SEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const containerRaw = printable(sealSplit ? sealSplit[1] : containerJoined);
  const sealOnly = printable(sealSplit ? sealSplit[2] : values.sealNo || '');
  if (containerRaw) put(page, fonts, frame, MARKS, containerRaw.slice(0, 24), false);
  if (sealOnly) put(page, fonts, frame, SEAL, `Seal No : ${sealOnly}`.slice(0, 28), false);

  const pieces = printable(values.pieces || data.pieces || '');
  if (pieces) {
    const pkg = /package/i.test(pieces) ? pieces : `${pieces} PACKAGES`;
    put(page, fonts, frame, PACKAGES, pkg.slice(0, 18), false);
    put(page, fonts, frame, LEFT_PKGS, pkg.slice(0, 18), false);
  }

  put(page, fonts, frame, STC_HEADER, 'SAID TO CONTAIN / WEIGHT & MEASURE', false);
  const commodity = printable(
    values.nature || data.nature || values.handling || data.handling || values.commodity || '',
  );
  if (commodity) {
    const stc = /^STC:/i.test(commodity) ? commodity : `STC: ${commodity}`;
    put(page, fonts, frame, STC, stc.slice(0, 42), false);
  }

  const gw = formatKg(values.grossWeight || data.grossWeight || '');
  if (gw) put(page, fonts, frame, GROSS_TOP, gw.slice(0, 16), false);

  const cbm = formatCbm(
    values.chargeableWeight || data.chargeableWeight || values.measurement || '',
  );
  if (cbm) put(page, fonts, frame, CBM_TOP, cbm.slice(0, 12), false);

  const gwPlain = formatPlainNumber(values.grossWeight || data.grossWeight || '', 3);
  if (gwPlain) put(page, fonts, frame, LEFT_GW, `${gwPlain} KGS`.slice(0, 18), false);

  const volPlain = formatPlainNumber(
    values.chargeableWeight || data.chargeableWeight || values.measurement || '',
    3,
  );
  if (volPlain) put(page, fonts, frame, LEFT_CBM, `${volPlain} CBM`.slice(0, 16), false);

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
      put(page, fonts, frame, FREIGHT_TERMS_2, words.slice(0, mid).join(' ').slice(0, 36), false);
      const tail = words.slice(mid).join(' ');
      if (tail) put(page, fonts, frame, FREIGHT_TERMS_3, tail.slice(0, 36), false);
    } else {
      put(page, fonts, frame, FREIGHT_TERMS_1, freightTerms.slice(0, 36), false);
    }
  }
}
