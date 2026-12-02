import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat122Code } from './hblDraftFormat122.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Pin rpm_ref_1221 logo region mid-right letterhead (below BL chips / above
 * AGENT DETAILS). Vector page-1 — no PNG underlay.
 */
export const FORMAT_122_LOGO_BOX = {
  x: 380,
  y: 725,
  width: 130,
  height: 48,
};

/** Pin AGENT DETAILS label slot (also drawn by static labels). */
export const FORMAT_122_AGENT_DETAILS_LABEL = {
  x: 310,
  y: 688,
  size: 7,
  maxW: 140,
};

const BL_VALUE = { x: 302, y: 766.4, size: 9, maxW: 160 };
/** Inset from party|agent V 300 — wipe must not erase the BL cell left border. */
const BL_WIPE = { x: 301, y: 758, width: 169, height: 16 };
const ORIGINALS = { x: 475, y: 766.4, size: 9, maxW: 90 };
const ORIGINALS_WIPE = { x: 470, y: 758, width: 100, height: 16 };
const FORMAT_122_BLUE = rgb(0.0078, 0.4314, 0.6863);

const SHIPPER = { x: 37, y: 771.5, size: 8, maxW: 250 };
const CONSIGNEE = { x: 37, y: 694.5, size: 8, maxW: 250 };
const NOTIFY = { x: 37, y: 620, size: 8, maxW: 250 };

/** Routing cells: V 20/148/280/420/575 × H 560/535/505 — maxW stays inside column. */
const VESSEL = { x: 24, y: 538, size: 8, maxW: 120 };
const VOYAGE = { x: 152, y: 538, size: 8, maxW: 124 };
const PRE_CARRIAGE = { x: 284, y: 538, size: 8, maxW: 132 };
const PLACE_RECEIPT = { x: 424, y: 538, size: 8, maxW: 147 };
const POL = { x: 24, y: 509.5, size: 8, maxW: 120 };
const POD = { x: 152, y: 509.5, size: 8, maxW: 124 };
const PLACE_DELIVERY = { x: 284, y: 509.5, size: 8, maxW: 132 };
const COUNTRY_ORIGIN = { x: 424, y: 509.5, size: 8, maxW: 147 };

const PACKAGES = { x: 152, y: 452.4, size: 8, maxW: 60 };
const KIND = { x: 218, y: 452.4, size: 8, maxW: 180 };
const GROSS = { x: 430, y: 452.4, size: 8, maxW: 90 };
const MEASUREMENT = { x: 509, y: 452.4, size: 8, maxW: 55 };
const MARKS = { x: 37, y: 420, size: 8, maxW: 160 };
const DESC_GOODS = { x: 302, y: 292.4, size: 8, maxW: 200 };

const FREIGHT_PAYABLE = { x: 101, y: 113.5, size: 8, maxW: 100 };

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
  opts?: { minSize?: number; wipePadY?: number; labelCeiling?: number },
): void {
  const cleaned = printable(text).slice(0, 72);
  if (!cleaned) return;
  const minSize = opts?.minSize ?? 5;
  const wipePadY = opts?.wipePadY ?? 3;
  // Keep wipe under routing labels (labelCeiling) so "Vessel"/"POL" tops stay intact.
  const wipeY = opts?.labelCeiling != null
    ? Math.min(slot.y - 1, opts.labelCeiling - 0.5)
    : slot.y - 1;
  const wipeTop = slot.y + slot.size + wipePadY;
  wipe(page, slot.x - 1, wipeY, slot.maxW + 2, Math.max(4, wipeTop - wipeY), frame);
  let size = slot.size;
  let draw = cleaned;
  while (size > minSize && fonts.latin.widthOfTextAtSize(draw, size) > slot.maxW) {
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

function putRouting(
  page: PDFPage,
  fonts: FaceFonts,
  frame: PageFrame | null | undefined,
  slot: { x: number; y: number; size: number; maxW: number },
  text: string,
  labelCeiling: number,
): void {
  put(page, fonts, frame, slot, text, false, {
    minSize: 4,
    wipePadY: 1,
    labelCeiling,
  });
}

function putLines(
  page: PDFPage,
  fonts: FaceFonts,
  frame: PageFrame | null | undefined,
  slot: { x: number; y: number; size: number; maxW: number },
  lines: string[],
  maxLines: number,
  floorY: number,
): void {
  const live = lines.map((l) => printable(l)).filter(Boolean);
  if (!live.length) return;
  const lineStep = slot.size + 2;
  const wipeH = Math.min(lineStep * maxLines + 4, slot.y - floorY + slot.size + 4);
  wipe(page, slot.x - 1, Math.max(floorY, slot.y - wipeH + slot.size), slot.maxW + 2, wipeH, frame);
  let y = slot.y;
  let drawn = 0;
  for (const line of live) {
    if (drawn >= maxLines || y < floorY) break;
    let size = slot.size;
    let draw = line.slice(0, 64);
    while (size > 5 && fonts.latin.widthOfTextAtSize(draw, size) > slot.maxW) size -= 0.25;
    while (draw.length > 1 && fonts.latin.widthOfTextAtSize(draw, size) > slot.maxW) {
      draw = draw.slice(0, -1);
    }
    page.drawText(draw, {
      x: slot.x,
      y,
      size,
      font: fonts.latin,
      color: INK,
    });
    y -= lineStep;
    drawn += 1;
  }
}

function formatKg(raw: string): string {
  const cleaned = printable(raw).replace(/,/g, '');
  if (!cleaned) return '';
  if (/kgs?/i.test(cleaned)) {
    const numPart = cleaned.replace(/\s*kgs?\s*$/i, '').replace(/,/g, '').trim();
    const num = Number(numPart);
    if (!Number.isFinite(num)) return cleaned;
    return `${num.toLocaleString('en-US', {
      minimumFractionDigits: 3,
      maximumFractionDigits: 3,
    })} KGS`;
  }
  const num = Number(cleaned);
  if (!Number.isFinite(num)) return cleaned;
  return `${num.toLocaleString('en-US', {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  })} KGS`;
}

function formatMeasurement(raw: string): string {
  const cleaned = printable(raw);
  if (!cleaned) return '';
  if (/cbm/i.test(cleaned)) return cleaned.slice(0, 12);
  const num = Number(cleaned.replace(/,/g, '').replace(/\s*KGS?/i, ''));
  if (!Number.isFinite(num)) return cleaned.slice(0, 12);
  if (Number.isInteger(num)) return String(num);
  return num.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  });
}

const ORIGINAL_WORDS = [
  'ZERO',
  'ONE',
  'TWO',
  'THREE',
  'FOUR',
  'FIVE',
  'SIX',
  'SEVEN',
  'EIGHT',
  'NINE',
  'TEN',
];

function formatOriginals(raw: string): string {
  const cleaned = printable(raw);
  if (!cleaned) return '';
  if (/\(\s*[A-Z]+\s*\)/i.test(cleaned)) {
    const m = cleaned.match(/(\d+)\s*\/?\s*\(\s*([A-Z]+)\s*\)/i);
    if (m) return `${m[1]} (${m[2].toUpperCase()})`;
    return cleaned.slice(0, 16);
  }
  const num = Number(cleaned.replace(/[^\d]/g, ''));
  if (!Number.isFinite(num) || num < 0) return cleaned.slice(0, 16);
  const word = ORIGINAL_WORDS[num];
  return word ? `${num} (${word})` : String(num);
}

/**
 * Pin rpm_ref_1221 sample values for unbound catalog preview (vector page-1
 * has no form_background PNG to carry demo). Live generate uses record data.
 */
const PIN_SAMPLE = {
  hblNo: 'NSAJED85630124277',
  numberOfBls: '3',
  shipperLines: ['DEMO-SHIPPER ENGG COMPANY'],
  consigneeLines: [
    'DEMO STEEL FACTORY CO. LTD.',
    'P.O BOX 11700, 8100 UNIT NO 2 JEDDAH SAUDI ARABIA SAUDI',
    'ARABIA21463',
    'TEL: +966',
  ],
  notifyLines: [] as string[],
  vesselFlight: 'CAP SAN JUAN / 310W',
  placeOfReceipt: 'INMAA-CHENNAI',
  pol: 'NHAVA SHEVA, INDIA',
  pod: 'JEDDAH, SAUDI ARABIA',
  placeOfDelivery: 'JEDDAH SAUDI ARABIA',
  pieces: '3 PACKAGES',
  kindLines: [
    "1X40' FLAT",
    'SAID TO CONTAIN',
    'CARGO DESCRIPTION',
    'AS PER ANNEXURE ATTACHED',
  ],
  marksLines: [
    'CONTR NO / SIZE / SEAL NO / PKGS / GR WT / VOLUME',
    'AS PER ANNEXURE ATTACHED',
  ],
  grossWeight: '22700',
  measurement: 'CBM',
  commodity: 'GENERAL CARGO',
  freightPayableAt: 'JEDDAH',
};

/**
 * Restamp BL + Originals after section restroke (page-loop has `data` only).
 * Unbound catalog preview uses pin sample so the form is not empty.
 */
export function stampHblDraftFormat122BlValue(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values?: Record<string, string> | null,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat122Code(face.code)) return;
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  wipe(page, ORIGINALS_WIPE.x, ORIGINALS_WIPE.y, ORIGINALS_WIPE.width, ORIGINALS_WIPE.height, frame);
  const hbl = printable(
    data.entityBound
      ? values?.hblNo || data.hblNo || ''
      : values?.hblNo || data.hblNo || PIN_SAMPLE.hblNo,
  );
  if (hbl) put(page, fonts, frame, BL_VALUE, hbl.slice(0, 28), true);
  const originalsRaw = printable(
    data.entityBound
      ? values?.numberOfBls ||
          data.numberOfBls ||
          values?.noOfOriginals ||
          values?.blOriginals ||
          values?.originals ||
          (data as { noOfOriginals?: string }).noOfOriginals ||
          (data as { blOriginals?: string }).blOriginals ||
          (data as { originals?: string }).originals ||
          ''
      : values?.numberOfBls ||
          data.numberOfBls ||
          PIN_SAMPLE.numberOfBls,
  );
  if (originalsRaw) {
    put(page, fonts, frame, ORIGINALS, formatOriginals(originalsRaw).slice(0, 16), false);
  }
  // BL wipe sits against party|agent divider — restroke V 300 through chip band.
  page.drawLine({
    start: { x: 300, y: 755 },
    end: { x: 300, y: 790 },
    thickness: 0.55,
    color: FORMAT_122_BLUE,
  });
}

/**
 * FORMAT_122 vector page-1: stamp parties / routing / cargo / freight.
 * Bound → live record. Unbound catalog preview → pin rpm_ref_1221 sample
 * (replaces former form_background demo raster). Static labels stay in chrome.
 */
export function stampHblDraftFormat122BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat122Code(face.code)) return;

  // BL/Originals: wipe-only — late BlValue stamps once after grid restroke.
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  wipe(page, ORIGINALS_WIPE.x, ORIGINALS_WIPE.y, ORIGINALS_WIPE.width, ORIGINALS_WIPE.height, frame);

  const bound = Boolean(data.entityBound);
  const shipperLines = bound
    ? data.shipperLines || []
    : data.shipperLines?.length
      ? data.shipperLines
      : PIN_SAMPLE.shipperLines;
  const consigneeLines = bound
    ? data.consigneeLines || []
    : data.consigneeLines?.length
      ? data.consigneeLines
      : PIN_SAMPLE.consigneeLines;
  const notifyLines = bound
    ? data.notifyLines || []
    : data.notifyLines?.length
      ? data.notifyLines
      : PIN_SAMPLE.notifyLines;

  putLines(page, fonts, frame, SHIPPER, shipperLines, 3, 722);
  putLines(page, fonts, frame, CONSIGNEE, consigneeLines, 4, 648);
  putLines(page, fonts, frame, NOTIFY, notifyLines, 3, 562);

  const vesselRaw = printable(
    bound
      ? data.flightDate ||
          values.flightDate ||
          data.carrier ||
          values.carrier ||
          data.byCarrier ||
          values.vesselFlight ||
          ''
      : values.vesselFlight ||
          data.flightDate ||
          data.carrier ||
          PIN_SAMPLE.vesselFlight,
  );
  const vesselParts = vesselRaw.split(/\s*\/\s*/);
  if (vesselParts[0]) putRouting(page, fonts, frame, VESSEL, vesselParts[0].slice(0, 36), 551);
  if (vesselParts[1]) putRouting(page, fonts, frame, VOYAGE, vesselParts[1].slice(0, 20), 551);

  const preCarriage = printable(
    bound
      ? data.preCarriage || values.preCarriage || ''
      : values.preCarriage || data.preCarriage || '',
  );
  if (preCarriage) putRouting(page, fonts, frame, PRE_CARRIAGE, preCarriage.slice(0, 40), 551);

  // Bound: only explicit placeOfReceipt (do not mirror POL into Pier cell).
  const receipt = printable(
    bound
      ? data.placeOfReceipt || values.placeOfReceipt || ''
      : values.placeOfReceipt || PIN_SAMPLE.placeOfReceipt,
  );
  if (receipt) putRouting(page, fonts, frame, PLACE_RECEIPT, receipt.slice(0, 40), 551);

  const pol = printable(
    bound
      ? data.portOfLoading || values.portOfLoading || data.departure || values.departure || values.pol || ''
      : values.pol || data.portOfLoading || PIN_SAMPLE.pol,
  );
  const pod = printable(
    bound
      ? data.portOfDischarge ||
          values.portOfDischarge ||
          data.destination ||
          values.destination ||
          values.pod ||
          ''
      : values.pod || data.portOfDischarge || PIN_SAMPLE.pod,
  );
  const delivery = printable(
    bound
      ? data.placeOfDelivery || values.placeOfDelivery || pod || ''
      : values.placeOfDelivery || PIN_SAMPLE.placeOfDelivery || pod,
  );
  if (pol) putRouting(page, fonts, frame, POL, pol.slice(0, 42), 524);
  if (pod) putRouting(page, fonts, frame, POD, pod.slice(0, 42), 524);
  if (delivery) putRouting(page, fonts, frame, PLACE_DELIVERY, delivery.slice(0, 42), 524);

  const countryOrigin = printable(
    bound
      ? values.countryOfOrigin ||
          (data as { countryOfOrigin?: string }).countryOfOrigin ||
          ''
      : values.countryOfOrigin ||
          (data as { countryOfOrigin?: string }).countryOfOrigin ||
          '',
  );
  if (countryOrigin) {
    putRouting(page, fonts, frame, COUNTRY_ORIGIN, countryOrigin.slice(0, 40), 524);
  }

  const marks = printable(values.marks || data.marks || '');
  const containerJoined = printable(values.containerNo || data.containerNo || '');
  const sealSplit = containerJoined.match(/^(.*?)\s*\/\s*SEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const containerRaw = printable(sealSplit ? sealSplit[1] : containerJoined);
  const seal = printable(
    values.sealNo ||
      (data as { sealNo?: string }).sealNo ||
      (sealSplit ? sealSplit[2] : ''),
  );

  const commodity = printable(
    bound
      ? values.nature ||
          data.nature ||
          values.handling ||
          data.handling ||
          values.commodity ||
          (data as { commodity?: string }).commodity ||
          ''
      : values.commodity ||
          data.nature ||
          PIN_SAMPLE.commodity,
  );
  const gw = formatKg(
    bound
      ? values.grossWeight || data.grossWeight || ''
      : values.grossWeight || data.grossWeight || PIN_SAMPLE.grossWeight,
  );
  const measurement = formatMeasurement(
    bound
      ? values.measurement ||
          (data as { measurement?: string }).measurement ||
          values.chargeableWeight ||
          data.chargeableWeight ||
          ''
      : values.measurement ||
          data.chargeableWeight ||
          PIN_SAMPLE.measurement,
  );
  const pieces = printable(
    bound
      ? values.pieces || data.pieces || ''
      : values.pieces || data.pieces || PIN_SAMPLE.pieces,
  );

  if (pieces) {
    const pkg = /\bPACKAGES?\b/i.test(pieces) ? pieces : `${pieces} PACKAGES`;
    put(page, fonts, frame, PACKAGES, pkg.slice(0, 18), false);
  }

  const kindLines: string[] = [];
  if (bound) {
    if (commodity) {
      kindLines.push('SAID TO CONTAIN');
      kindLines.push(commodity.slice(0, 40));
    }
  } else if (PIN_SAMPLE.kindLines.length) {
    kindLines.push(...PIN_SAMPLE.kindLines);
  }
  if (kindLines.length) putLines(page, fonts, frame, KIND, kindLines, 4, 360);
  if (gw) put(page, fonts, frame, GROSS, gw.slice(0, 18), false);
  if (measurement) put(page, fonts, frame, MEASUREMENT, measurement.slice(0, 12), false);

  const markLines: string[] = [];
  if (bound) {
    if (containerRaw) markLines.push(containerRaw.slice(0, 36));
    if (seal) markLines.push(`SEAL: ${seal}`.slice(0, 36));
    if (
      marks &&
      markLines.length < 3 &&
      printable(marks).toLowerCase() !== printable(containerRaw).toLowerCase()
    ) {
      markLines.push(marks.slice(0, 36));
    }
  } else {
    markLines.push(...PIN_SAMPLE.marksLines);
  }
  if (markLines.length) putLines(page, fonts, frame, MARKS, markLines, 3, 340);
  if (commodity) put(page, fonts, frame, DESC_GOODS, commodity.slice(0, 40), false);

  const freightAt = printable(
    bound
      ? values.freightPayableAt ||
          (data as { freightPayableAt?: string }).freightPayableAt ||
          data.placeOfDelivery ||
          values.placeOfDelivery ||
          pod ||
          ''
      : values.freightPayableAt || PIN_SAMPLE.freightPayableAt || pod,
  );
  if (freightAt) {
    const short = freightAt.split(',')[0] || freightAt;
    put(page, fonts, frame, FREIGHT_PAYABLE, short.slice(0, 24), false);
  }
}
