import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat118Code } from './hblDraftFormat118.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Pin rpm_ref_1203 logo region inside mid-right letterhead (form underlay).
 * Measured from PNG orange/blue logo ink ~304.7×627.1 243×80 — use a tighter
 * box so company/contact fit under logo above H 586.3.
 */
export const FORMAT_118_LOGO_BOX = {
  x: 340,
  y: 655,
  width: 180,
  height: 52,
};

/** Pin Delivery Agent label — bottom-left under freight (empty values on pin). */
export const FORMAT_118_DELIVERY_AGENT_LABEL = {
  x: 32,
  y: 148,
  size: 8,
  maxW: 120,
};

/** MTD Number value (pin NSAJED… @391,743.4). */
const BL_VALUE = { x: 391, y: 743.4, size: 9, maxW: 160 };
const BL_WIPE = { x: 388, y: 736, width: 170, height: 16 };

/** Shipment reference value (pin BOM/EXP… @391,718.4). */
const REF_VALUE = { x: 391, y: 718.4, size: 9, maxW: 160 };
const REF_WIPE = { x: 388, y: 711, width: 170, height: 16 };

/** Party value cells (pin demo @37). */
const CONSIGNOR = { x: 37, y: 736.5, size: 8, maxW: 250 };
const CONSIGNEE = { x: 37, y: 668.5, size: 8, maxW: 250 };
const NOTIFY = { x: 37, y: 610, size: 8, maxW: 250 };

/** Routing value cells (pin rpm_ref_1203). */
const PLACE_ACCEPTANCE = { x: 186, y: 533.5, size: 8, maxW: 100 };
const POD = { x: 37, y: 500.4, size: 8, maxW: 140 };
/** Pin cell to Mode V ~309 — widen so JEBEL ALI, UNITED ARAB EMIRATES fits. */
const PLACE_DELIVERY = { x: 186, y: 500.4, size: 8, maxW: 140 };
const VESSEL = { x: 37, y: 471.4, size: 8, maxW: 250 };
const MODE = { x: 309, y: 471.4, size: 8, maxW: 80 };

/** Cargo particulars (pin values @413.4 under header H 463). */
const MARKS = { x: 37, y: 413.4, size: 8, maxW: 170 };
const COMMODITY = { x: 215, y: 413.4, size: 8, maxW: 180 };
const GROSS = { x: 408, y: 413.4, size: 8, maxW: 85 };
const MEASUREMENT = { x: 502, y: 413.4, size: 8, maxW: 60 };

/** Freight payable / originals (pin @159.4). */
const FREIGHT_PAYABLE = { x: 172, y: 159.4, size: 8, maxW: 100 };
const ORIGINALS = { x: 309, y: 159.4, size: 8, maxW: 100 };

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

/** Pin gross style "22,700.000 KGS" — always 3 fraction digits when numeric. */
function formatKg(raw: string): string {
  const cleaned = printable(raw).replace(/,/g, '');
  if (!cleaned) return '';
  if (/kgs?/i.test(cleaned)) {
    // Normalize bare "18000 KGS" → pin-like decimals when numeric.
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

/** Pin measurement cell is bare "22700" (no CBM); keep CBM when live already has it. */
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

/** Pin originals style "3 (THREE)" — never packages/pieces. */
function formatOriginals(raw: string): string {
  const cleaned = printable(raw);
  if (!cleaned) return '';
  if (/\(\s*[A-Z]+\s*\)/i.test(cleaned)) return cleaned.slice(0, 16);
  const num = Number(cleaned.replace(/[^\d]/g, ''));
  if (!Number.isFinite(num) || num < 0) return cleaned.slice(0, 16);
  const word = ORIGINAL_WORDS[num];
  return word ? `${num} (${word})` : String(num);
}

/**
 * Mode cell is FCL/LCL (pin FCL) — never incoterm/FREIGHT PREPAID.
 * Prefer explicit mode/movement/containerType; else infer FCL from container size.
 */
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
  // Container size like 20' DC / 40' FLAT → FCL; do not invent LCL without data.
  if (containerRaw && /\b\d{2}'?\s*(?:DC|HC|OT|FL|RF|FLAT|GP|HQ|DV|RH)?\b/i.test(containerRaw)) {
    return 'FCL';
  }
  if (explicit && !/\b(PREPAID|COLLECT|FREIGHT|FOB|CIF|CFR|EXW|FCA|CPT|CIP|DAP|DPU|DDP)\b/i.test(explicit)) {
    return explicit.slice(0, 8);
  }
  return '';
}

/**
 * Restamp MTD + Ref after logo / section restroke (page-loop has `data` only).
 */
export function stampHblDraftFormat118BlValue(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values?: Record<string, string> | null,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat118Code(face.code) || !data.entityBound) return;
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
 * FORMAT_118: wipe Magnitude letterhead + For line; Delivery Agent unbound;
 * MTD/Ref + parties + routing + cargo when bound. Org chrome lives ONLY in
 * mid-right letterhead (logo + name + Tel/Email) — never Delivery Agent /
 * MULTIMODAL title / MTD chips. Pin has "For Magnitude…" signature
 * (branding signatureBy) — no invented Printed By.
 */
export function stampHblDraftFormat118BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat118Code(face.code)) return;

  // Letterhead + For wipes happen before applyBrandingSlots (page loop) so org
  // chrome is not erased. Bound chrome only restamps labels + live cells.
  // MTD/Ref: wipe only here — late stampHblDraftFormat118BlValue restamps once
  // after section-grid restroke (avoids extractable double-stamp at same xy).
  put(page, fonts, frame, FORMAT_118_DELIVERY_AGENT_LABEL, 'Delivery Agent', false);
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  wipe(page, REF_WIPE.x, REF_WIPE.y, REF_WIPE.width, REF_WIPE.height, frame);

  if (!data.entityBound) return;

  // Parties — form underlay still has DEMO-SHIPPER / DEMO STEEL; wipe+restamp.
  putLines(
    page,
    fonts,
    frame,
    CONSIGNOR,
    data.shipperLines || [],
    3,
    714,
  );
  putLines(
    page,
    fonts,
    frame,
    CONSIGNEE,
    data.consigneeLines || [],
    4,
    628,
  );
  // Notify empty on pin — fixed y0 guard above H 586 / routing.
  putLines(
    page,
    fonts,
    frame,
    NOTIFY,
    data.notifyLines || [],
    3,
    590,
  );

  // Wipe pin routing demo (NHAVA / JEDDAH / CAP SAN…) when bound, then restamp.
  wipe(page, PLACE_ACCEPTANCE.x - 1, PLACE_ACCEPTANCE.y - 1, PLACE_ACCEPTANCE.maxW + 2, PLACE_ACCEPTANCE.size + 3, frame);
  wipe(page, POD.x - 1, POD.y - 1, POD.maxW + 2, POD.size + 3, frame);
  wipe(page, PLACE_DELIVERY.x - 1, PLACE_DELIVERY.y - 1, PLACE_DELIVERY.maxW + 2, PLACE_DELIVERY.size + 3, frame);
  wipe(page, VESSEL.x - 1, VESSEL.y - 1, VESSEL.maxW + 2, VESSEL.size + 3, frame);

  const acceptance = printable(
    data.placeOfReceipt ||
      values.placeOfReceipt ||
      data.portOfLoading ||
      values.portOfLoading ||
      data.departure ||
      values.departure ||
      values.pol ||
      '',
  );
  if (acceptance) put(page, fonts, frame, PLACE_ACCEPTANCE, acceptance.slice(0, 36), false);

  const vesselRaw = printable(
    data.flightDate ||
      values.flightDate ||
      data.carrier ||
      values.carrier ||
      data.byCarrier ||
      values.vesselFlight ||
      '',
  );
  if (vesselRaw) put(page, fonts, frame, VESSEL, vesselRaw.slice(0, 40), false);

  const pod = printable(
    data.portOfDischarge ||
      values.portOfDischarge ||
      data.destination ||
      values.destination ||
      values.pod ||
      '',
  );
  const delivery = printable(
    data.placeOfDelivery || values.placeOfDelivery || pod || '',
  );
  if (pod) put(page, fonts, frame, POD, pod.slice(0, 40), false);
  if (delivery) put(page, fonts, frame, PLACE_DELIVERY, delivery.slice(0, 42), false);

  // Cargo identity first — Mode/Marks need container before Mode resolve.
  const marks = printable(values.marks || data.marks || '');
  const containerJoined = printable(values.containerNo || data.containerNo || '');
  const sealSplit = containerJoined.match(/^(.*?)\s*\/\s*SEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const containerRaw = printable(sealSplit ? sealSplit[1] : containerJoined);
  const seal = printable(
    values.sealNo ||
      (data as { sealNo?: string }).sealNo ||
      (sealSplit ? sealSplit[2] : ''),
  );

  // Mode — wipe pin FCL leftover when bound; never stamp PREPAID/incoterm here.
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

  // Marks/Container — pin prefers "TTNU… - 40' FLAT"; seal next line; marks NIL if separate.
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
    putLines(page, fonts, frame, MARKS, markLines, 3, 380);
  } else {
    // Wipe pin container demo when bound with no mapped marks/container.
    wipe(page, MARKS.x - 1, MARKS.y - 1, MARKS.maxW + 2, MARKS.size + 3, frame);
  }

  // Wipe pin cargo demo (GENERAL CARGO / 22700 KGS) when bound, then restamp.
  wipe(page, COMMODITY.x - 1, COMMODITY.y - 1, COMMODITY.maxW + 2, COMMODITY.size + 3, frame);
  wipe(page, GROSS.x - 1, GROSS.y - 1, GROSS.maxW + 2, GROSS.size + 3, frame);
  wipe(page, MEASUREMENT.x - 1, MEASUREMENT.y - 1, MEASUREMENT.maxW + 2, MEASUREMENT.size + 3, frame);
  if (commodity) put(page, fonts, frame, COMMODITY, commodity.slice(0, 36), false);
  if (gw) put(page, fonts, frame, GROSS, gw.slice(0, 18), false);
  if (measurement) put(page, fonts, frame, MEASUREMENT, measurement.slice(0, 12), false);

  wipe(page, FREIGHT_PAYABLE.x - 1, FREIGHT_PAYABLE.y - 1, FREIGHT_PAYABLE.maxW + 2, FREIGHT_PAYABLE.size + 3, frame);
  const freightAt = printable(
    values.freightPayableAt ||
      (data as { freightPayableAt?: string }).freightPayableAt ||
      data.placeOfDelivery ||
      values.placeOfDelivery ||
      pod ||
      '',
  );
  if (freightAt) {
    const short = freightAt.split(',')[0] || freightAt;
    put(page, fonts, frame, FREIGHT_PAYABLE, short.slice(0, 24), false);
  }

  // Delivery Agent values — pin empty; stamp only when live deliveryAgent* exists.
  const agentLines = (
    (data as { deliveryAgentLines?: string[] }).deliveryAgentLines ||
    [
      (data as { deliveryAgentName?: string }).deliveryAgentName,
      (data as { deliveryAgentAddress?: string }).deliveryAgentAddress,
      (data as { deliveryAgentPhone?: string }).deliveryAgentPhone,
    ]
  )
    .map((l) => printable(String(l || '')))
    .filter(Boolean);
  if (agentLines.length) {
    putLines(
      page,
      fonts,
      frame,
      { x: 32, y: 136, size: 7, maxW: 120 },
      agentLines,
      3,
      100,
    );
  }

  // No. of Originals — pin "3 (THREE)"; NEVER pieces/packages. Wipe pin demo when unbound.
  wipe(page, ORIGINALS.x - 1, ORIGINALS.y - 1, ORIGINALS.maxW + 2, ORIGINALS.size + 3, frame);
  const originalsRaw = printable(
    values.numberOfBls ||
      data.numberOfBls ||
      values.noOfOriginals ||
      values.blOriginals ||
      values.originals ||
      (data as { noOfOriginals?: string; blOriginals?: string; originals?: string }).noOfOriginals ||
      (data as { blOriginals?: string }).blOriginals ||
      (data as { originals?: string }).originals ||
      '',
  );
  if (originalsRaw) {
    put(page, fonts, frame, ORIGINALS, formatOriginals(originalsRaw).slice(0, 16), false);
  }

  // Place / date of issue when mapped (pin empty on rpm_ref_1203 — do not invent).
  const issuePlace = printable(
    values.placeOfIssue ||
      values.executedAt ||
      data.executedAt ||
      (data as { placeOfIssue?: string }).placeOfIssue ||
      '',
  );
  const issueDate = printable(
    values.issueDate || values.executedOn || data.executedOn || '',
  );
  if (issuePlace || issueDate) {
    const issueLine = [issuePlace, issueDate].filter(Boolean).join(' / ').slice(0, 36);
    // Freight band left of payable — pin has no extractable issue glyph; park under freight row.
    put(page, fonts, frame, { x: 37, y: 159.4, size: 8, maxW: 120 }, issueLine, false);
  }
}
