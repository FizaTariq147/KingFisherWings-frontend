import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat86Code } from './hblDraftFormat86.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/** Pin rpm_ref_1022 logo (IMG cm @324×686 248.57×120) mid-right above legal. */
export const FORMAT_86_LOGO_BOX = {
  x: 324,
  y: 686,
  width: 248.57,
  height: 120,
};

/** Pin "Party to contact for cargo release" — restamp if agent wipes nick it. */
export const FORMAT_86_PARTY_CONTACT_LABEL = {
  x: 325,
  y: 586.5,
  size: 7,
  maxW: 245,
};

/** Pin Authorised Signature under For line. */
const AUTHORISED = { x: 505.7, y: 27.5, size: 7, maxW: 90 };

/** BL value overlaid in logo cell (pin PLMAAJEA… @464,777.5) — restamp after logo. */
const BL_VALUE = { x: 464, y: 777.5, size: 7, maxW: 105 };
const BL_WIPE = { x: 460, y: 773, width: 112, height: 12 };

/** Routing clamps (pin rpm_ref_1022). */
const PLACE_RECEIPT = { x: 194, y: 567.5, size: 7, maxW: 120 };
const VESSEL = { x: 63, y: 535.5, size: 7, maxW: 120 };
const POL = { x: 194, y: 535.5, size: 7, maxW: 120 };
const POD = { x: 63, y: 502.5, size: 7, maxW: 120 };
const PLACE_DELIVERY = { x: 194, y: 502.5, size: 7, maxW: 120 };
const FINAL_DEST = { x: 324, y: 502.5, size: 7, maxW: 240 };

/** Cargo band (pin rpm_ref_1022). */
const CONTAINER = { x: 63, y: 447.5, size: 7, maxW: 125 };
const CONTAINER_TYPE = { x: 63, y: 438.1, size: 7, maxW: 120 };
const PACKAGES = { x: 194, y: 447.5, size: 7, maxW: 70 };
const STC = { x: 267, y: 447.5, size: 7, maxW: 190 };
const GROSS_WT = { x: 463, y: 438.1, size: 7, maxW: 70 };
const CBM = { x: 530, y: 438.1, size: 7, maxW: 50 };
const FREIGHT_TERMS_1 = { x: 267, y: 428.8, size: 7, maxW: 190 };
const FREIGHT_TERMS_2 = { x: 267, y: 419.4, size: 7, maxW: 190 };
const FREIGHT_TERMS_3 = { x: 267, y: 410, size: 7, maxW: 190 };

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

/** Restamp BL after logo cell wipe/paint (pin BL sits inside logo cm box). */
export function stampHblDraftFormat86BlValue(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values?: Record<string, string> | null,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat86Code(face.code) || !data.entityBound) return;
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  const hbl = printable(values?.hblNo || data.hblNo || '');
  if (hbl) put(page, fonts, frame, BL_VALUE, hbl.slice(0, 24), true);
}

/**
 * FORMAT_86: Party-to-contact label + Authorised unbound;
 * BL + routing + cargo when bound (hblDemoLeftover wipes pin demo).
 */
export function stampHblDraftFormat86BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat86Code(face.code)) return;

  put(
    page,
    fonts,
    frame,
    FORMAT_86_PARTY_CONTACT_LABEL,
    'Party to contact for cargo release',
    false,
  );
  put(page, fonts, frame, AUTHORISED, 'Authorised Signature', false);
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);

  if (!data.entityBound) return;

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
    const vesselLine = voyage ? `${vessel} / ${voyage}` : vessel;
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
    put(page, fonts, frame, FINAL_DEST, delivery, false);
  }

  // Cargo / freight terms — pin demo glyphs skipped when bound; restamp into cells.
  const containerRaw = printable(values.containerNo || data.containerNo || '');
  const sealSplit = containerRaw.match(/^(.*?)\s*\/\s*SEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const container = printable(sealSplit ? sealSplit[1] : containerRaw);
  const sealOnly = printable(sealSplit ? sealSplit[2] : values.sealNo || '');
  if (container || sealOnly) {
    const typeMatch = container.match(/\b(\d{2}'\s*DC|\d{2}'\s*HC|\d{2}'\s*[A-Z]{2})\b/i);
    const contBase = container
      .replace(/\b(\d{2}'\s*DC|\d{2}'\s*HC|\d{2}'\s*[A-Z]{2})\b/i, '')
      .replace(/\s*-\s*$/, '')
      .trim();
    const contLine = sealOnly
      ? `${contBase || container} - SEAL NO : ${sealOnly}`.slice(0, 40)
      : (contBase || container).slice(0, 40);
    put(page, fonts, frame, CONTAINER, contLine, false);
    if (typeMatch) {
      put(page, fonts, frame, CONTAINER_TYPE, typeMatch[1], false);
    }
  }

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
    put(page, fonts, frame, STC, stc.slice(0, 42), false);
  }

  const gw = formatGrossWeight(values.grossWeight || data.grossWeight || '');
  if (gw) put(page, fonts, frame, GROSS_WT, gw.slice(0, 18), false);

  const cbm = formatCbm(values.chargeableWeight || data.chargeableWeight || '');
  if (cbm) put(page, fonts, frame, CBM, cbm.slice(0, 14), false);

  const freightTerms = printable(values.prepaidMark || data.prepaidMark || '');
  if (freightTerms) {
    const parts = freightTerms
      .split(/\s*\/\s*|\n/)
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length >= 2) {
      put(page, fonts, frame, FREIGHT_TERMS_1, parts[0].slice(0, 40), false);
      const rest = parts.slice(1).join(' ');
      const words = rest.split(/\s+/);
      const mid = Math.ceil(words.length / 2);
      put(
        page,
        fonts,
        frame,
        FREIGHT_TERMS_2,
        words.slice(0, mid).join(' ').slice(0, 40),
        false,
      );
      const tail = words.slice(mid).join(' ');
      if (tail) put(page, fonts, frame, FREIGHT_TERMS_3, tail.slice(0, 40), false);
    } else {
      put(page, fonts, frame, FREIGHT_TERMS_1, freightTerms.slice(0, 40), false);
    }
  }
}
