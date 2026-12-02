import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat127Code } from './hblDraftFormat127.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Pin rpm_ref_1251 logo region mid-right letterhead (below MTD/Ref chips /
 * above MTO strip). Form underlay carries OHCL mark until wiped.
 */
/** Logo under MTD/Ref chips — top stays ≤720 so wipe cannot nick H 722.5. */
export const FORMAT_127_LOGO_BOX = {
  x: 355,
  y: 680,
  width: 160,
  height: 38,
};

/**
 * Pin Delivery Agent label lives on the form underlay inside the left cell
 * (~x≥46). Do not restamp outside the green box (old x=32 sat in the margin).
 */
export const FORMAT_127_DELIVERY_AGENT_LABEL = {
  x: 49,
  y: 132,
  size: 8,
  maxW: 120,
};

/**
 * MTD Number value (pin NSAJED… @408,753.4). Wipe stays inside chip value cell
 * V 404→536 / H 749→768 — never nick chip borders.
 */
const BL_VALUE = { x: 408, y: 753.4, size: 9, maxW: 120 };
const BL_WIPE = { x: 406, y: 751, width: 128, height: 14 };

/**
 * Shipment reference value (pin BOM/EXP… @408,736.4). Wipe inside
 * V 404→536 / H 730→749.
 */
const REF_VALUE = { x: 408, y: 736.4, size: 9, maxW: 120 };
const REF_WIPE = { x: 406, y: 732, width: 128, height: 14 };

/** Party value cells (pin demo @49). */
const CONSIGNOR = { x: 49, y: 758.5, size: 8, maxW: 240 };
const CONSIGNEE = { x: 49, y: 688.5, size: 8, maxW: 240 };
const NOTIFY = { x: 49, y: 620, size: 8, maxW: 240 };

/** Routing value cells (pin rpm_ref_1251) — baselines clear of cell floors. */
const PLACE_RECEIPT = { x: 174, y: 548, size: 7.5, maxW: 160 };
const VESSEL = { x: 49, y: 515, size: 7.5, maxW: 85 };
const VOYAGE = { x: 140, y: 515, size: 7.5, maxW: 30 };
const POL = { x: 174, y: 515, size: 7.5, maxW: 160 };
const POD = { x: 49, y: 491, size: 7.5, maxW: 115 };
const PLACE_DELIVERY = { x: 174, y: 491, size: 7.5, maxW: 120 };
const MODE = { x: 304, y: 491, size: 7.5, maxW: 50 };

/** Cargo particulars — Measurement stays left of green outer ~547.5. */
const MARKS = { x: 49, y: 433.4, size: 8, maxW: 155 };
const COMMODITY = { x: 212, y: 433.4, size: 8, maxW: 195 };
const GROSS = { x: 420, y: 433.4, size: 8, maxW: 90 };
const MEASUREMENT = { x: 515, y: 433.4, size: 8, maxW: 28 };

/** Freight payable / originals. */
const FREIGHT_PAYABLE = { x: 177, y: 152.4, size: 8, maxW: 100 };
const ORIGINALS = { x: 336, y: 152.4, size: 8, maxW: 100 };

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
  if (/\(\s*[A-Z]+\s*\)/i.test(cleaned)) return cleaned.slice(0, 16);
  const num = Number(cleaned.replace(/[^\d]/g, ''));
  if (!Number.isFinite(num) || num < 0) return cleaned.slice(0, 16);
  const word = ORIGINAL_WORDS[num];
  return word ? `${num} (${word})` : String(num);
}

function resolveMode(
  values: Record<string, string>,
  data: OfficialFaceData,
  containerRaw: string,
): string {
  const explicit = printable(
    values.mode ||
      (data as { mode?: string }).mode ||
      values.movement ||
      values.serviceType ||
      values.containerType ||
      data.containerType ||
      '',
  );
  const fromExplicit = explicit.match(/\b(FCL|LCL)\b/i)?.[1];
  if (fromExplicit) return fromExplicit.toUpperCase();
  if (containerRaw && /\b\d{2}'?\s*(?:DC|HC|OT|FL|RF|FLAT|GP|HQ|DV|RH)?\b/i.test(containerRaw)) {
    return 'FCL';
  }
  if (
    explicit &&
    !/\b(PREPAID|COLLECT|FREIGHT|FOB|CIF|CFR|EXW|FCA|CPT|CIP|DAP|DPU|DDP)\b/i.test(explicit)
  ) {
    return explicit.slice(0, 8);
  }
  return '';
}

/**
 * Restamp MTD + Ref after logo / section restroke (page-loop has `data` only).
 */
export function stampHblDraftFormat127BlValue(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values?: Record<string, string> | null,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat127Code(face.code) || !data.entityBound) return;
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  wipe(page, REF_WIPE.x, REF_WIPE.y, REF_WIPE.width, REF_WIPE.height, frame);
  const hbl = printable(values?.hblNo || data.hblNo || '');
  if (hbl) put(page, fonts, frame, BL_VALUE, hbl.slice(0, 28), true);
  const ref = printable(
    values?.referenceNo || data.referenceNo || values?.jobNumber || data.jobNumber || '',
  );
  if (ref) put(page, fonts, frame, REF_VALUE, ref.slice(0, 28), false);
}

/**
 * FORMAT_127: wipe IFE letterhead + For line; Delivery Agent unbound;
 * MTD/Ref + parties + routing + cargo when bound. Org chrome lives ONLY in
 * mid-right letterhead (logo + name + Tel/Email). Pin "For IFE…" wiped; org
 * company name only via signatureBy — Delivery Agent label stays on underlay
 * inside the left cell (do not restamp in the left margin).
 */
export function stampHblDraftFormat127BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat127Code(face.code)) return;

  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  wipe(page, REF_WIPE.x, REF_WIPE.y, REF_WIPE.width, REF_WIPE.height, frame);

  if (!data.entityBound) return;

  putLines(page, fonts, frame, CONSIGNOR, data.shipperLines || [], 3, 724);
  putLines(page, fonts, frame, CONSIGNEE, data.consigneeLines || [], 4, 640);
  putLines(page, fonts, frame, NOTIFY, data.notifyLines || [], 3, 565);

  wipe(page, PLACE_RECEIPT.x - 1, PLACE_RECEIPT.y - 1, PLACE_RECEIPT.maxW + 2, PLACE_RECEIPT.size + 3, frame);
  wipe(page, VESSEL.x - 1, VESSEL.y - 1, 260, VESSEL.size + 3, frame);
  wipe(page, POD.x - 1, POD.y - 1, 300, POD.size + 3, frame);

  const receipt = printable(
    data.placeOfReceipt ||
      values.placeOfReceipt ||
      data.portOfLoading ||
      values.portOfLoading ||
      data.departure ||
      values.departure ||
      values.pol ||
      '',
  );
  if (receipt) put(page, fonts, frame, PLACE_RECEIPT, receipt.slice(0, 40), false);

  const vesselRaw = printable(
    data.flightDate ||
      values.flightDate ||
      data.carrier ||
      values.carrier ||
      data.byCarrier ||
      values.vesselFlight ||
      '',
  );
  const vesselParts = vesselRaw.split(/\s*\/\s*/);
  if (vesselParts[0]) put(page, fonts, frame, VESSEL, vesselParts[0].slice(0, 24), false);
  if (vesselParts[1]) put(page, fonts, frame, VOYAGE, vesselParts[1].slice(0, 10), false);

  const pol = printable(
    data.portOfLoading || values.portOfLoading || data.departure || values.departure || values.pol || '',
  );
  if (pol) put(page, fonts, frame, POL, pol.slice(0, 40), false);

  const pod = printable(
    data.portOfDischarge ||
      values.portOfDischarge ||
      data.destination ||
      values.destination ||
      values.pod ||
      '',
  );
  const delivery = printable(data.placeOfDelivery || values.placeOfDelivery || pod || '');
  if (pod) put(page, fonts, frame, POD, pod.slice(0, 36), false);
  if (delivery) put(page, fonts, frame, PLACE_DELIVERY, delivery.slice(0, 36), false);

  const marks = printable(values.marks || data.marks || '');
  const containerJoined = printable(values.containerNo || data.containerNo || '');
  const sealSplit = containerJoined.match(/^(.*?)\s*\/\s*SEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const containerRaw = printable(sealSplit ? sealSplit[1] : containerJoined);
  const seal = printable(
    values.sealNo ||
      (data as { sealNo?: string }).sealNo ||
      (sealSplit ? sealSplit[2] : ''),
  );

  wipe(page, MODE.x - 1, MODE.y - 1, MODE.maxW + 2, MODE.size + 3, frame);
  const modeShort = resolveMode(values, data, containerRaw);
  if (modeShort) put(page, fonts, frame, MODE, modeShort.slice(0, 8), false);

  const commodity = printable(
    values.nature ||
      data.nature ||
      values.handling ||
      data.handling ||
      values.commodity ||
      (data as { commodity?: string }).commodity ||
      '',
  );
  const gw = formatKg(values.grossWeight || data.grossWeight || '');
  const measurement = formatMeasurement(
    values.measurement ||
      (data as { measurement?: string }).measurement ||
      values.chargeableWeight ||
      data.chargeableWeight ||
      '',
  );
  const pieces = printable(values.pieces || data.pieces || '');

  const markLines: string[] = [];
  if (containerRaw) markLines.push(containerRaw.slice(0, 36));
  if (seal) markLines.push(`SEAL: ${seal}`.slice(0, 36));
  if (
    marks &&
    markLines.length < 3 &&
    printable(marks).toLowerCase() !== printable(containerRaw).toLowerCase()
  ) {
    markLines.push(marks.slice(0, 36));
  }
  if (markLines.length) {
    putLines(page, fonts, frame, MARKS, markLines, 3, 400);
  } else {
    wipe(page, MARKS.x - 1, MARKS.y - 1, MARKS.maxW + 2, MARKS.size + 3, frame);
  }

  const kindLines: string[] = [];
  if (pieces) {
    kindLines.push(/\bPACKAGES?\b/i.test(pieces) ? pieces : `${pieces} PACKAGES`);
  }
  if (commodity) kindLines.push(commodity.slice(0, 40));
  if (kindLines.length) {
    putLines(page, fonts, frame, COMMODITY, kindLines, 3, 400);
  } else {
    wipe(page, COMMODITY.x - 1, COMMODITY.y - 1, COMMODITY.maxW + 2, 24, frame);
  }

  if (gw) put(page, fonts, frame, GROSS, gw.slice(0, 18), false);
  else wipe(page, GROSS.x - 1, GROSS.y - 1, GROSS.maxW + 2, GROSS.size + 3, frame);
  if (measurement) put(page, fonts, frame, MEASUREMENT, measurement.slice(0, 12), false);

  const freightAt = printable(
    values.freightPayableAt ||
      (data as { freightPayableAt?: string }).freightPayableAt ||
      pod.split(',')[0] ||
      '',
  );
  if (freightAt) put(page, fonts, frame, FREIGHT_PAYABLE, freightAt.slice(0, 24), false);
  else wipe(page, FREIGHT_PAYABLE.x - 1, FREIGHT_PAYABLE.y - 1, FREIGHT_PAYABLE.maxW + 2, FREIGHT_PAYABLE.size + 3, frame);

  const originalsRaw = printable(
    values.numberOfBls ||
      data.numberOfBls ||
      values.noOfOriginals ||
      values.blOriginals ||
      values.originals ||
      (data as { noOfOriginals?: string }).noOfOriginals ||
      '',
  );
  if (originalsRaw) {
    put(page, fonts, frame, ORIGINALS, formatOriginals(originalsRaw).slice(0, 16), false);
  } else {
    wipe(page, ORIGINALS.x - 1, ORIGINALS.y - 1, ORIGINALS.maxW + 2, ORIGINALS.size + 3, frame);
  }
}
