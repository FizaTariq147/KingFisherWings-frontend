import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat130Code } from './hblDraftFormat130.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };
type Rect = { x: number; y: number; width: number; height: number };
type Slot = { x: number; y: number; size: number; maxW: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Pin rpm_ref_1261 logo (TIGERS mark) top-centre, PNG probe x 281→389 /
 * y 775→816. Org logo takes the same box. Top stays ≤816 — MTD/BL chip
 * (x≥462) is to the right, nothing sits above.
 */
export const FORMAT_130_LOGO_BOX = {
  x: 282,
  y: 775,
  width: 108,
  height: 41,
};

/**
 * Pin value cells (pdfjs _pin-texts-p1.json). Baselines are the pin baselines;
 * x is nudged right of a column rule only where the pin glyph sat ON the rule
 * (Place of Acceptance / Port of Discharge @202 → 205).
 */
const MTD_VALUE: Slot = { x: 464, y: 799.2, size: 8, maxW: 103 };
const REF_VALUE: Slot = { x: 408, y: 732.2, size: 8, maxW: 156 };

const PARTY_X = 27;
const PARTY_MAX_W = 238;
const PARTY_STEP = 10.75;
const SHIPPER: Slot = { x: PARTY_X, y: 757.5, size: 8, maxW: PARTY_MAX_W };
const CONSIGNEE: Slot = { x: PARTY_X, y: 697.5, size: 8, maxW: PARTY_MAX_W };
/** Pin Notify cell is EMPTY (label only) — first value baseline under the label. */
const NOTIFY: Slot = { x: PARTY_X, y: 624.5, size: 8, maxW: PARTY_MAX_W };

const VESSEL: Slot = { x: 27, y: 553.5, size: 8, maxW: 94 };
const VOYAGE: Slot = { x: 124, y: 553.5, size: 8, maxW: 74 };
const PLACE_ACCEPTANCE: Slot = { x: 205, y: 553.5, size: 8, maxW: 101 };
const MODE: Slot = { x: 447, y: 553.5, size: 8, maxW: 100 };
const POL: Slot = { x: 27, y: 525.5, size: 8, maxW: 172 };
const POD: Slot = { x: 205, y: 525.5, size: 8, maxW: 101 };
const PLACE_DELIVERY: Slot = { x: 312, y: 525.5, size: 8, maxW: 100 };
const ROUTE: Slot = { x: 447, y: 525.5, size: 8, maxW: 100 };

const MARKS: Slot = { x: 27, y: 453.4, size: 8, maxW: 93 };
const PACKAGES: Slot = { x: 137, y: 453.4, size: 8, maxW: 77 };
const DESCRIPTION: Slot = { x: 260, y: 453.4, size: 8, maxW: 228 };
const GROSS: Slot = { x: 506.9, y: 453.4, size: 8, maxW: 60 };
const CARGO_FLOOR = 215;
const CARGO_STEP = 10.75;

const FREIGHT_PAYABLE: Slot = { x: 432, y: 172.4, size: 8, maxW: 40 };
const ORIGINALS: Slot = { x: 500.5, y: 172.4, size: 8, maxW: 66 };

/**
 * Value-area wipes: every pin DEMO value is rasterised in the underlay (PNG is
 * a full-page render), so each cell is cleared before live values are stamped.
 * All rects sit strictly inside the black grid (probed rules: H 788.0 / 742.5 /
 * 729 / 715 / 643 / 583 / 546 / 515 / 478 / 187 / 167; V 24 / 122 / 217 / 268 /
 * 279.5 / 202.3 / 309.3 / 416 / 492.5 / 372 / 473.3 / 569.3) and below each
 * label's lowest glyph.
 */
const MTD_WIPE: Rect = { x: 463.6, y: 794.5, width: 104.4, height: 11.5 };
const REF_WIPE: Rect = { x: 406, y: 730.4, width: 160, height: 11 };
const VALUE_WIPES: Rect[] = [
  // Parties.
  { x: 26, y: 716.8, width: 240, height: 47.6 },
  // Pin consignee address run ("…SAUDI") ends at x≈267.3, touching the party V 267.8.
  { x: 26, y: 644.4, width: 241.3, height: 60.4 },
  { x: 26, y: 584.2, width: 240, height: 47.6 },
  // Ocean Vessel / Voyage | Place of Acceptance | Modes.
  { x: 26, y: 547.6, width: 175, height: 13.2 },
  { x: 203.4, y: 547.6, width: 104.6, height: 13.2 },
  { x: 418, y: 547.6, width: 148, height: 13.2 },
  // Port of Loading | Port of Discharge | Place of Delivery | Route.
  { x: 26, y: 516.6, width: 175, height: 15.4 },
  { x: 203.4, y: 516.6, width: 104.6, height: 15.4 },
  { x: 310.8, y: 516.6, width: 103.7, height: 15.4 },
  { x: 418, y: 516.6, width: 148, height: 15.4 },
  // Cargo first row (Marks | Packages | Description | Gross Weight).
  { x: 26, y: 450, width: 95.3, height: 13 },
  { x: 123.2, y: 450, width: 92.4, height: 13 },
  { x: 217.8, y: 450, width: 273.6, height: 13 },
  { x: 493.8, y: 450, width: 74.2, height: 13 },
  // Freight Payable at | Number of Originals.
  // Pin JEDDAH glyph tops reach ~179 (they overlap the "Payable at:" label baseline);
  // wipe only the value glyph columns (x 430→468) so the label stays whole.
  { x: 430, y: 168.6, width: 38, height: 10.7 },
  { x: 475.2, y: 168.6, width: 92.8, height: 9.8 },
];

function printable(text: string): string {
  return String(text || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function wipeRect(page: PDFPage, r: Rect, frame?: PageFrame | null): void {
  let { x, y, width, height } = r;
  if (frame) {
    const right = Math.min(frame.right, x + width);
    const top = Math.min(frame.top, y + height);
    x = Math.max(frame.left, x);
    y = Math.max(frame.bottom, y);
    width = Math.max(1, right - x);
    height = Math.max(1, top - y);
  }
  page.drawRectangle({ x, y, width, height, color: rgb(1, 1, 1), borderWidth: 0 });
}

function fit(fonts: FaceFonts, text: string, size: number, maxW: number): { text: string; size: number } {
  let s = size;
  let draw = text;
  while (s > 5 && fonts.latin.widthOfTextAtSize(draw, s) > maxW) s -= 0.25;
  while (draw.length > 1 && fonts.latin.widthOfTextAtSize(draw, s) > maxW) {
    draw = draw.slice(0, -1);
  }
  return { text: draw, size: s };
}

/** Stamp one value (areas are pre-wiped by `wipeValueAreas`). */
function put(page: PDFPage, fonts: FaceFonts, slot: Slot, text: string): void {
  const cleaned = printable(text).slice(0, 72);
  if (!cleaned) return;
  const f = fit(fonts, cleaned, slot.size, slot.maxW);
  page.drawText(f.text, { x: slot.x, y: slot.y, size: f.size, font: fonts.latin, color: INK });
}

function putLines(
  page: PDFPage,
  fonts: FaceFonts,
  slot: Slot,
  lines: string[],
  maxLines: number,
  floorY: number,
  step: number,
): void {
  const live = lines.map((l) => printable(l)).filter(Boolean);
  let y = slot.y;
  let drawn = 0;
  for (const line of live) {
    if (drawn >= maxLines || y < floorY) break;
    const f = fit(fonts, line.slice(0, 64), slot.size, slot.maxW);
    page.drawText(f.text, { x: slot.x, y, size: f.size, font: fonts.latin, color: INK });
    y -= step;
    drawn += 1;
  }
}

function formatKg(raw: string): string {
  const cleaned = printable(raw).replace(/,/g, '');
  if (!cleaned) return '';
  const numPart = cleaned.replace(/\s*kgs?\s*$/i, '').trim();
  const num = Number(numPart);
  if (!Number.isFinite(num)) return printable(raw);
  return `${num.toLocaleString('en-US', {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  })} KGS`;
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

/** Clear every pin demo-value cell (underlay is a full-page render with demo text). */
function wipeValueAreas(page: PDFPage, frame?: PageFrame | null): void {
  wipeRect(page, MTD_WIPE, frame);
  wipeRect(page, REF_WIPE, frame);
  for (const r of VALUE_WIPES) wipeRect(page, r, frame);
}

/**
 * Restamp MTD/BL No. + Shipment Reference after late section nick-restore
 * (page-loop has `data` only). Wipes only the two value cells.
 */
export function stampHblDraftFormat130BlValue(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values?: Record<string, string> | null,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat130Code(face.code) || !data.entityBound) return;
  wipeRect(page, MTD_WIPE, frame);
  wipeRect(page, REF_WIPE, frame);
  const hbl = printable(values?.hblNo || data.hblNo || '');
  if (hbl) put(page, fonts, MTD_VALUE, hbl.slice(0, 28));
  const ref = printable(
    values?.referenceNo || data.referenceNo || values?.jobNumber || data.jobNumber || '',
  );
  if (ref) put(page, fonts, REF_VALUE, ref.slice(0, 28));
}

/**
 * FORMAT_130 (MULTIMODAL TRANSPORT DOCUMENT / rpm_ref_1261): pin demo cells are
 * wiped (always — never leak DEMO / Tigers values); live values stamp only when
 * the record is bound. Notify + Destination Delivery Agent are EMPTY on the pin
 * (labels stay on the underlay) — Notify takes live notify lines only, Agent is
 * never invented. No Printed By.
 */
export function stampHblDraftFormat130BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat130Code(face.code)) return;

  wipeValueAreas(page, frame);

  if (!data.entityBound) return;

  const hbl = printable(values.hblNo || data.hblNo || '');
  if (hbl) put(page, fonts, MTD_VALUE, hbl.slice(0, 28));
  const ref = printable(
    values.referenceNo || data.referenceNo || values.jobNumber || data.jobNumber || '',
  );
  if (ref) put(page, fonts, REF_VALUE, ref.slice(0, 28));

  putLines(page, fonts, SHIPPER, data.shipperLines || [], 4, 718, PARTY_STEP);
  putLines(page, fonts, CONSIGNEE, data.consigneeLines || [], 5, 646, PARTY_STEP);
  putLines(page, fonts, NOTIFY, data.notifyLines || [], 4, 586, PARTY_STEP);

  const vesselRaw = printable(
    data.flightDate ||
      values.flightDate ||
      data.carrier ||
      values.carrier ||
      data.byCarrier ||
      values.byCarrier ||
      values.vesselFlight ||
      '',
  );
  const vesselParts = vesselRaw.split(/\s*\/\s*/);
  if (vesselParts[0]) put(page, fonts, VESSEL, vesselParts[0].slice(0, 28));
  if (vesselParts[1]) put(page, fonts, VOYAGE, vesselParts[1].slice(0, 16));

  // Place of Acceptance: explicit place of receipt only (never invented from POL).
  const acceptance = printable(data.placeOfReceipt || values.placeOfReceipt || '');
  if (acceptance) put(page, fonts, PLACE_ACCEPTANCE, acceptance.slice(0, 40));

  const containerJoined = printable(values.containerNo || data.containerNo || '');
  const sealSplit = containerJoined.match(/^(.*?)\s*\/\s*SEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const containerRaw = printable(sealSplit ? sealSplit[1] : containerJoined);
  const modeShort = resolveMode(values, data, containerRaw);
  if (modeShort) put(page, fonts, MODE, modeShort.slice(0, 8));

  const pol = printable(
    data.portOfLoading ||
      values.portOfLoading ||
      data.departure ||
      values.departure ||
      values.pol ||
      '',
  );
  if (pol) put(page, fonts, POL, pol.slice(0, 40));

  const pod = printable(
    data.portOfDischarge ||
      values.portOfDischarge ||
      data.destination ||
      values.destination ||
      values.pod ||
      '',
  );
  if (pod) put(page, fonts, POD, pod.slice(0, 36));

  const delivery = printable(data.placeOfDelivery || values.placeOfDelivery || '');
  if (delivery) put(page, fonts, PLACE_DELIVERY, delivery.slice(0, 36));

  // Route / Place of Transshipment: explicit only (pin "FCL" there is demo).
  const route = printable(
    values.transhipment ||
      values.transshipment ||
      values.routePlace ||
      (data as { transhipment?: string }).transhipment ||
      (data as { transshipment?: string }).transshipment ||
      '',
  );
  if (route) put(page, fonts, ROUTE, route.slice(0, 32));

  // Cargo particulars.
  const marks = printable(values.marks || data.marks || '');
  const seal = printable(
    values.sealNo ||
      (data as { sealNo?: string }).sealNo ||
      (sealSplit ? sealSplit[2] : ''),
  );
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
  putLines(page, fonts, MARKS, markLines, 4, CARGO_FLOOR, CARGO_STEP);

  const pieces = printable(values.pieces || data.pieces || '');
  if (pieces) {
    put(page, fonts, PACKAGES, /\bPACKAGES?\b/i.test(pieces) ? pieces : `${pieces} PACKAGES`);
  }

  const commodity = printable(
    values.nature ||
      data.nature ||
      values.handling ||
      data.handling ||
      values.commodity ||
      (data as { commodity?: string }).commodity ||
      '',
  );
  if (commodity) put(page, fonts, DESCRIPTION, commodity.slice(0, 64));

  const gw = formatKg(values.grossWeight || data.grossWeight || '');
  if (gw) put(page, fonts, GROSS, gw.slice(0, 18));

  // Freight Payable at: explicit only (pin JEDDAH = demo; never derived from POD).
  const freightAt = printable(
    values.freightPayableAt || (data as { freightPayableAt?: string }).freightPayableAt || '',
  );
  if (freightAt) put(page, fonts, FREIGHT_PAYABLE, freightAt.slice(0, 24));

  const originalsRaw = printable(
    values.numberOfBls ||
      data.numberOfBls ||
      values.noOfOriginals ||
      values.blOriginals ||
      values.originals ||
      (data as { noOfOriginals?: string }).noOfOriginals ||
      '',
  );
  if (originalsRaw) put(page, fonts, ORIGINALS, formatOriginals(originalsRaw).slice(0, 16));
}
