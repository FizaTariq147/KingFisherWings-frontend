import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat137Code } from './hblDraftFormat137.types';
import { stampHblDraftFormat137ReceivedLegal } from './stampHblDraftFormat137Legal';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };
type Slot = { x: number; y: number; size: number; maxW: number };

/** Pin strokes and text are pure black. */
const INK = rgb(0, 0, 0);

/**
 * Bill of Lading No. value (pin PLMAAJEA… @302,735.7 size 7; label @302,748.2 stays) and
 * Booking No. value (pin B/EXP/… @450,735.7; label @450,748.2 stays). Both sit between
 * H 757.5 and H 731.5, split by V 446.5 (y 732→757).
 */
export const FORMAT_137_BL_VALUE: Slot = { x: 302, y: 735.7, size: 7, maxW: 140 };
export const FORMAT_137_BOOKING_VALUE: Slot = { x: 450, y: 735.7, size: 7, maxW: 118 };
/** Wipes stay inside the cells: clear of H 731.5 (y<733), V 300.5 (x>=302), V 446.5. */
const BL_WIPE = { x: 302, y: 733, width: 142, height: 9 };
const BOOKING_WIPE = { x: 448, y: 733, width: 124, height: 9 };

/** Party value cells (pin 7pt @24, 9.35pt leading). */
const PARTY_STEP = 9.35;
const SHIPPER: Slot = { x: 24, y: 738.5, size: 7, maxW: 270 };
const CONSIGNEE: Slot = { x: 24, y: 653.5, size: 7, maxW: 270 };
const NOTIFY: Slot = { x: 24, y: 575.5, size: 7, maxW: 270 };
/** Lowest allowed baseline per party (cell floors H 674.5 / H 596.5 / H 520.5). */
const SHIPPER_FLOOR = 678;
const CONSIGNEE_FLOOR = 600;
const NOTIFY_FLOOR = 525;

/** Point and Country of Origin of Goods value (pin @302,603.5, label @616.5 stays). */
const ORIGIN: Slot = { x: 302, y: 603.5, size: 7, maxW: 260 };

/** Routing value rows (pin @499.5 / @472.5 / @445.5, size 7). */
const PRE_CARRIAGE: Slot = { x: 25, y: 499.5, size: 7, maxW: 135 };
const PLACE_RECEIPT: Slot = { x: 166, y: 499.5, size: 7, maxW: 130 };
const TRANSSHIP: Slot = { x: 302, y: 499.5, size: 7, maxW: 260 };
const VESSEL: Slot = { x: 25, y: 472.5, size: 7, maxW: 135 };
const POL: Slot = { x: 166, y: 472.5, size: 7, maxW: 130 };
const PIER: Slot = { x: 302, y: 472.5, size: 7, maxW: 260 };
const POD: Slot = { x: 25, y: 445.5, size: 7, maxW: 135 };
const PLACE_DELIVERY: Slot = { x: 166, y: 445.5, size: 7, maxW: 130 };
const ORIGINALS: Slot = { x: 302, y: 445.5, size: 7, maxW: 260 };

/** Cargo body (pin @409.5 under header H 429 / labels @421.5). */
const CARGO_Y = 409.5;
const CARGO_STEP = 9.35;
const CARGO_FLOOR = 212;
const MARKS: Slot = { x: 26, y: CARGO_Y, size: 7, maxW: 110 };
const PACKAGES: Slot = { x: 140, y: CARGO_Y, size: 7, maxW: 80 };
const DESCRIPTION: Slot = { x: 228, y: CARGO_Y, size: 7, maxW: 205 };
const GROSS: Slot = { x: 442, y: CARGO_Y, size: 7, maxW: 65 };
const MEASUREMENT: Slot = { x: 511, y: CARGO_Y, size: 7, maxW: 55 };
/** Container / seal·packages / weight·measure lines under the marks (pin @400.1 / 390.8 / 381.4). */
const CONTAINER_LINES: Slot[] = [
  { x: 26, y: 400.1, size: 7, maxW: 112 },
  { x: 26, y: 390.8, size: 7, maxW: 112 },
  { x: 26, y: 381.4, size: 7, maxW: 112 },
];
/** Freight terms under the description (pin FREIGHT PREPAID @228,390.8). */
const TERMS_Y = 390.8;

/** Freight table: PREPAID demo mark @363,150.7 (prepaid column) / collect column x 464.5→573. */
const FREIGHT_PREPAID_COL: Slot = { x: 363, y: 150.7, size: 7, maxW: 95 };
const FREIGHT_COLLECT_COL: Slot = { x: 467, y: 150.7, size: 7, maxW: 100 };

/** Bottom-right DATED block: AT value (378→469 underline) / ON value (486→571 underline). */
const PLACE_AT: Slot = { x: 380, y: 41.5, size: 7, maxW: 86 };
const ISSUE_ON_X = 538.5;
const ISSUE_ON_RIGHT = 571;
const ISSUE_ON: Slot = { x: ISSUE_ON_X, y: 41.5, size: 7, maxW: 83 };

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
  let wy = Math.max(0, y);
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

function fitSize(font: PDFFont, text: string, size: number, maxW: number): number {
  let fit = size;
  while (fit > 4.5 && font.widthOfTextAtSize(text, fit) > maxW) fit -= 0.25;
  return fit;
}

function fitText(font: PDFFont, text: string, size: number, maxW: number): string {
  let draw = text;
  while (draw.length > 1 && font.widthOfTextAtSize(draw, size) > maxW) {
    draw = draw.slice(0, -1);
  }
  return draw;
}

/**
 * One value run. Pin demo glyphs under it are skipped in the face loop
 * (`isFormat137PinDemoGlyph`), so no white wipe is needed — wiping could nick rules.
 */
function put(
  page: PDFPage,
  fonts: FaceFonts,
  slot: Slot,
  text: string,
  bold = false,
): void {
  const cleaned = printable(text).slice(0, 140);
  if (!cleaned) return;
  const font = bold && fonts.latinBold ? fonts.latinBold : fonts.latin;
  const size = fitSize(font, cleaned, slot.size, slot.maxW);
  const draw = fitText(font, cleaned, size, slot.maxW);
  page.drawText(draw, { x: slot.x, y: slot.y, size, font, color: INK });
}

/** Multi-line cell, clipped above `floorY` so it never crosses the cell floor. */
function putLines(
  page: PDFPage,
  fonts: FaceFonts,
  slot: Slot,
  lines: string[],
  floorY: number,
  step = PARTY_STEP,
): number {
  let y = slot.y;
  let last = slot.y + step;
  for (const raw of lines) {
    const line = printable(raw);
    if (!line) continue;
    if (y < floorY) break;
    put(page, fonts, { ...slot, y }, line.slice(0, 110));
    last = y;
    y -= step;
  }
  return last;
}

/** Word-wrap one paragraph to maxW at the slot size. */
function wrapWords(font: PDFFont, text: string, size: number, maxW: number): string[] {
  const out: string[] = [];
  let line = '';
  for (const word of text.split(' ').filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (!line || font.widthOfTextAtSize(next, size) <= maxW) {
      line = next;
    } else {
      out.push(line);
      line = word;
    }
  }
  if (line) out.push(line);
  return out;
}

function parseNumber(raw: string): number | null {
  const cleaned = printable(raw)
    .replace(/\s*(kgs?|cbm|m3)\s*$/i, '')
    .replace(/,/g, '')
    .trim();
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

/** Pin figures are bare 3-decimal numbers without grouping ("18000.000"). */
function formatNumber3(raw: string): string {
  const num = parseNumber(raw);
  if (num === null) return printable(raw).replace(/\s*(kgs?|cbm|m3)\s*$/i, '');
  return num.toFixed(3);
}

function formatPackages(raw: string): string {
  const cleaned = printable(raw);
  if (!cleaned) return '';
  return /\b(PACKAGES?|PKGS?|CTNS?|CARTONS?|PALLETS?|PCS|PIECES?)\b/i.test(cleaned)
    ? cleaned
    : `${cleaned} PACKAGES`;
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

/** Pin style "0 (ZERO)". */
function formatOriginals(raw: string): string {
  const cleaned = printable(raw);
  if (!cleaned) return '';
  if (/\(\s*[A-Z]+\s*\)/i.test(cleaned)) return cleaned.slice(0, 20);
  const num = Number(cleaned.replace(/[^\d]/g, ''));
  if (!Number.isFinite(num) || num < 0) return cleaned.slice(0, 20);
  const word = ORIGINAL_WORDS[num];
  return word ? `${num} (${word})` : String(num);
}

/** Pin Loading Pier / Terminal cell is "FCL" — explicit FCL/LCL, else FCL when a container is present. */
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

/** Explicit freight terms only (live prepaidMark / incoterm) — never invented. */
function resolveFreightTerms(
  values: Record<string, string> | null | undefined,
  data: OfficialFaceData,
): string {
  const raw = printable(
    values?.prepaidMark || data.prepaidMark || values?.incoterm || values?.freightTerms || '',
  );
  if (/COLLECT/i.test(raw)) return 'FREIGHT COLLECT';
  if (/PREPAID/i.test(raw)) return 'FREIGHT PREPAID';
  return '';
}

function resolveBl(data: OfficialFaceData, values?: Record<string, string> | null): string {
  return printable(values?.hblNo || data.hblNo || '');
}

function resolveBooking(data: OfficialFaceData, values?: Record<string, string> | null): string {
  return printable(
    values?.referenceNo ||
      data.referenceNo ||
      values?.jobNumber ||
      data.jobNumber ||
      values?.bookingNo ||
      (data as { bookingNo?: string }).bookingNo ||
      '',
  );
}

function wipeBlAndBooking(page: PDFPage, frame?: PageFrame | null): void {
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  wipe(page, BOOKING_WIPE.x, BOOKING_WIPE.y, BOOKING_WIPE.width, BOOKING_WIPE.height, frame);
}

/**
 * Restamp the Bill of Lading No. + Booking No. values after logo / section restroke
 * (page-loop has `data` only). BoundChrome only wipes these two cells so each value is
 * stamped exactly once.
 */
export function stampHblDraftFormat137BlValue(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values?: Record<string, string> | null,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat137Code(face.code) || !data.entityBound) return;
  wipeBlAndBooking(page, frame);
  const bl = resolveBl(data, values);
  if (bl) put(page, fonts, FORMAT_137_BL_VALUE, bl.slice(0, 40));
  const booking = resolveBooking(data, values);
  if (booking) put(page, fonts, FORMAT_137_BOOKING_VALUE, booking.slice(0, 40));
}

/**
 * Pin face glyphs that must NOT be painted from the face for FORMAT_137.
 *
 * Always (bound or not): every pin DEMO VALUE — shipper / consignee / notify party stacks,
 * B/L + Booking numbers, origin, FOR DELIVERY Fresa stack (FRESA DEMO DUBAI UAE LLC / DUBAI UAE /
 * TEL+EMAIL), routing values, the cargo row + container lines + freight terms, the demo PREPAID
 * mark, the "FRESA DEMO INDIA PVT LTD" signature and the 28-JAN-19 issue date. Fresa demo data is
 * never copied; cells stay empty when there is no record.
 * Pin static labels (title, DRAFT, every cell label, TRANSSHIPMENT PORT / NUMBER OF ORIGINALS,
 * cargo + freight headers, For notification purpose, Page 1 of 1, BY / DATED / AT / ON,
 * SHIPPERS DECLARED VALUE) and both legals are never matched here.
 */
export function isFormat137PinDemoGlyph(
  x: number,
  y: number,
  size: number,
  text: string,
): boolean {
  const t = String(text || '').trim();
  if (!t) return false;
  void size;
  // Shipper values (label @750.5 stays).
  if (x < 300 && y >= 718 && y <= 742) return true;
  // Consignee values (label @665.5 stays).
  if (x < 300 && y >= 630 && y <= 658) return true;
  // Notify values (label @587.5 stays).
  if (x < 300 && y >= 550 && y <= 580) return true;
  // B/L value (label @748.2 stays).
  if (x >= 300 && x < 446 && y >= 732 && y <= 740) return true;
  // Booking value.
  if (x >= 446 && y >= 732 && y <= 740) return true;
  // Origin of goods value (label @616.5 stays).
  if (x >= 300 && y >= 600 && y <= 608) return true;
  // FOR DELIVERY PLEASE APPLY TO: Fresa Dubai stack (label @587.5 stays).
  if (x >= 300 && y >= 550 && y <= 580) return true;
  // Routing value rows (labels @511.5 / @484.5 / @458.6 stay).
  if (y >= 496 && y <= 502) return true;
  if (y >= 468 && y <= 476) return true;
  if (y >= 441 && y <= 448) return true;
  // Cargo row + container lines + freight terms (headers @421.5 / @422.6 stay).
  if (y >= 378 && y <= 412) return true;
  // FRESA DEMO INDIA PVT LTD beside the BY label (BY @363,27.7 stays).
  if (x >= 380 && y >= 25 && y <= 31) return true;
  // ON date 28-JAN-19 (ON label @471,40.7 stays).
  if (x >= 500 && y >= 38 && y <= 45) return true;
  // Demo PREPAID mark in the charge row (header PREPAID @395.6,165.5 / TOTAL PREPAID stay).
  if (x >= 360 && x < 400 && y >= 148 && y <= 153 && /^PREPAID$/i.test(t)) return true;
  return false;
}

/** The static "BY" label @363,27.7 — the generic `^By$` ocean skip must NOT drop it. */
export function isFormat137ByLabelGlyph(x: number, y: number, text: string): boolean {
  return /^BY$/i.test(String(text || '').trim()) && x >= 360 && x <= 372 && y >= 24 && y <= 32;
}

/** Static freight-table COLLECT column header @499.9,165.5 — not a demo mark. */
export function isFormat137FreightCollectHeader(x: number, y: number, text: string): boolean {
  return /^COLLECT$/i.test(String(text || '').trim()) && x >= 490 && y >= 160 && y <= 172;
}

/**
 * FORMAT_137: every pin demo cell is dropped (see `isFormat137PinDemoGlyph`); live values
 * stamp only when the record is bound. Forwarding Agent / Export References / Pre-carriage /
 * Transshipment are EMPTY on the pin — explicit live values only. The FOR DELIVERY cell is
 * owned by the branding slots (company / hub / TEL+EMAIL) — never double-stamped here. No
 * Printed By. The BY org is stamped by the generic signatureBy slot (org name only).
 */
export function stampHblDraftFormat137BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat137Code(face.code)) return;

  // RECEIVED legal: face runs are cut at 120 glyphs — restamp the full pin lines (always).
  stampHblDraftFormat137ReceivedLegal(page, fonts);

  // B/L + Booking cells: wipe only here, values stamped once by `stampHblDraftFormat137BlValue`.
  wipeBlAndBooking(page, frame);

  if (!data.entityBound) return;

  putLines(page, fonts, SHIPPER, data.shipperLines || [], SHIPPER_FLOOR);
  putLines(page, fonts, CONSIGNEE, data.consigneeLines || [], CONSIGNEE_FLOOR);
  putLines(page, fonts, NOTIFY, data.notifyLines || [], NOTIFY_FLOOR);

  const pol = printable(
    data.portOfLoading ||
      values.portOfLoading ||
      data.departure ||
      values.departure ||
      values.pol ||
      '',
  );
  const pod = printable(
    data.portOfDischarge ||
      values.portOfDischarge ||
      data.destination ||
      values.destination ||
      values.pod ||
      '',
  );
  const receipt = printable(data.placeOfReceipt || values.placeOfReceipt || pol || '');

  // Point and Country of Origin of Goods.
  if (receipt) put(page, fonts, ORIGIN, receipt.slice(0, 64));

  // Routing.
  const preCarriage = printable(
    values.preCarriage || (data as { preCarriage?: string }).preCarriage || '',
  );
  if (preCarriage) put(page, fonts, PRE_CARRIAGE, preCarriage.slice(0, 48));
  if (receipt) put(page, fonts, PLACE_RECEIPT, receipt.slice(0, 48));

  const transship = printable(
    values.transhipment ||
      values.transshipment ||
      values.routePlace ||
      (data as { transhipment?: string }).transhipment ||
      (data as { transshipment?: string }).transshipment ||
      '',
  );
  if (transship) put(page, fonts, TRANSSHIP, transship.slice(0, 48));

  const vessel = printable(
    data.flightDate ||
      values.flightDate ||
      data.carrier ||
      values.carrier ||
      data.byCarrier ||
      values.byCarrier ||
      values.vesselFlight ||
      '',
  );
  if (vessel) put(page, fonts, VESSEL, vessel.slice(0, 48));
  if (pol) put(page, fonts, POL, pol.slice(0, 48));

  const containerJoined = printable(values.containerNo || data.containerNo || '');
  const sealSplit = containerJoined.match(/^(.*?)\s*\/\s*SEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const containerRaw = printable(sealSplit ? sealSplit[1] : containerJoined);
  const mode = resolveMode(values, data, containerRaw);
  if (mode) put(page, fonts, PIER, mode.slice(0, 12));

  if (pod) put(page, fonts, POD, pod.slice(0, 48));
  const delivery = printable(data.placeOfDelivery || values.placeOfDelivery || pod || '');
  if (delivery) put(page, fonts, PLACE_DELIVERY, delivery.slice(0, 48));

  const originalsRaw = printable(
    values.numberOfBls ||
      data.numberOfBls ||
      values.noOfOriginals ||
      values.blOriginals ||
      values.originals ||
      (data as { noOfOriginals?: string }).noOfOriginals ||
      '',
  );
  const originals = formatOriginals(originalsRaw);
  if (originals) put(page, fonts, ORIGINALS, originals);

  // Cargo row.
  const seal = printable(
    values.sealNo || (data as { sealNo?: string }).sealNo || (sealSplit ? sealSplit[2] : ''),
  );
  const pieces = printable(values.pieces || data.pieces || '');
  const packages = pieces ? formatPackages(pieces).slice(0, 24) : '';
  const grossFigure = formatNumber3(values.grossWeight || data.grossWeight || '');
  const measurementFigure = formatNumber3(
    values.measurement || (data as { measurement?: string }).measurement || '',
  );
  const grossText = grossFigure ? `${grossFigure} KGS` : '';
  const measurementText = measurementFigure ? `${measurementFigure} CBM` : '';

  const marks = printable(values.marks || data.marks || '');
  if (marks && marks.toLowerCase() !== containerRaw.toLowerCase()) {
    put(page, fonts, MARKS, marks.slice(0, 80));
  }
  if (packages) put(page, fonts, PACKAGES, packages);
  if (grossText) put(page, fonts, GROSS, grossText.slice(0, 24));
  if (measurementText) put(page, fonts, MEASUREMENT, measurementText.slice(0, 24));

  // Container / seal · packages / weight · measure lines under the marks.
  const containerLine = containerRaw
    ? `${containerRaw.replace(/\s+[-\u2013]\s+/g, ' / ')} /`
    : '';
  const sealLine = [seal, packages].filter(Boolean).join(' / ');
  const weightLine = [grossText, measurementText].filter(Boolean).join(' / ');
  const containerBlock = [containerLine, sealLine ? `${sealLine} /` : '', weightLine];
  containerBlock.forEach((line, index) => {
    if (line) put(page, fonts, CONTAINER_LINES[index], line.slice(0, 80));
  });

  // Description (STC: prefix) + explicit freight terms line.
  const commodity = printable(
    values.nature ||
      data.nature ||
      values.handling ||
      data.handling ||
      values.commodity ||
      (data as { commodity?: string }).commodity ||
      '',
  );
  let lastDescY = DESCRIPTION.y + CARGO_STEP;
  if (commodity) {
    const withPrefix = /^STC\s*:/i.test(commodity) ? commodity : `STC: ${commodity}`;
    lastDescY = putLines(
      page,
      fonts,
      DESCRIPTION,
      wrapWords(fonts.latin, withPrefix.slice(0, 400), DESCRIPTION.size, DESCRIPTION.maxW),
      CARGO_FLOOR,
      CARGO_STEP,
    );
  }
  const terms = resolveFreightTerms(values, data);
  if (terms) {
    const termsY = Math.min(TERMS_Y, lastDescY - CARGO_STEP);
    put(page, fonts, { ...DESCRIPTION, y: termsY }, terms);
    // Charge row: mark the matching column (pin PREPAID @363,150.7).
    if (terms === 'FREIGHT PREPAID') put(page, fonts, FREIGHT_PREPAID_COL, 'PREPAID');
    else put(page, fonts, FREIGHT_COLLECT_COL, 'COLLECT');
  }

  // DATED block: place (AT) + date (ON), explicit only.
  const issuePlace = printable(values.executedAt || data.executedAt || '');
  if (issuePlace) put(page, fonts, PLACE_AT, issuePlace.slice(0, 40));
  const issueDate = printable(
    values.dateOfIssue || values.issueDate || data.executedOn || values.executedOn || '',
  );
  if (issueDate) {
    const text = issueDate.slice(0, 24);
    const size = fitSize(fonts.latin, text, ISSUE_ON.size, ISSUE_ON.maxW);
    const width = fonts.latin.widthOfTextAtSize(text, size);
    const x = Math.min(ISSUE_ON_X, ISSUE_ON_RIGHT - width);
    put(page, fonts, { ...ISSUE_ON, x, size, maxW: ISSUE_ON_RIGHT - x + 1 }, text);
  }
}
