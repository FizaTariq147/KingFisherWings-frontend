import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat139Code } from './hblDraftFormat139.types';
import { isFormat139LegalGlyph } from './stampHblDraftFormat139Legal';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };
type Slot = { x: number; y: number; size: number; maxW: number };

/** Pin strokes and text are pure black. */
const INK = rgb(0, 0, 0);

/**
 * BL/MTD Number value (pin NSAJED… @422,788.7 size 7; label "BL/MTD Number" @332.8 stays) and
 * Shipment Reference Number value (pin BOM/EXP… @422,768.7 size 7; label @313.7 stays). Both
 * sit inside the two right-top chips (V 420 / V 571).
 */
export const FORMAT_139_MTD_VALUE: Slot = { x: 422, y: 788.7, size: 7, maxW: 145 };
export const FORMAT_139_REF_VALUE: Slot = { x: 422, y: 768.7, size: 7, maxW: 145 };
const MTD_WIPE = { x: 423, y: 785.5, width: 145, height: 12 };
const REF_WIPE = { x: 423, y: 762, width: 145, height: 19 };

/**
 * "FMC Reg No. : null" @423.3,649.4 size 9 — the pin value is the literal "null" (and the MTO
 * number above it @406.8,662.4 is Fresa identity). Both runs are dropped in the face loop; only
 * the label is restamped (value stays blank — never "null").
 */
export const FORMAT_139_FMC_LABEL: Slot = { x: 423.3, y: 649.4, size: 9, maxW: 120 };

/** Party value cells (pin 7pt @23, ~9.4pt leading). */
const PARTY_STEP = 9.4;
const SHIPPER: Slot = { x: 23, y: 779.5, size: 7, maxW: 270 };
const CONSIGNEE: Slot = { x: 23, y: 695.5, size: 7, maxW: 270 };
/** Pin Notify cell is EMPTY — first value row sits under its label @624.5. */
const NOTIFY: Slot = { x: 23, y: 610, size: 7, maxW: 270 };
/** Lowest allowed baseline per party (cell floors H 716.5 / H 632.5 / H 549.5). */
const SHIPPER_FLOOR = 720;
const CONSIGNEE_FLOOR = 638;
const NOTIFY_FLOOR = 555;

/** Routing value rows (pin @528.5 / @499.5 / @469.5). */
const PLACE_ACCEPTANCE: Slot = { x: 23, y: 528.5, size: 7, maxW: 130 };
const POL: Slot = { x: 162, y: 528.5, size: 7, maxW: 130 };
const POD: Slot = { x: 23, y: 499.5, size: 7, maxW: 130 };
const PLACE_DELIVERY: Slot = { x: 163, y: 499.5, size: 7, maxW: 130 };
const VESSEL: Slot = { x: 22, y: 469.5, size: 7, maxW: 270 };
const MODE: Slot = { x: 303, y: 469.5, size: 7, maxW: 130 };
const ROUTE: Slot = { x: 442, y: 469.5, size: 7, maxW: 125 };

/** Cargo body (below H 434.5): container | packages + description | gross | measurement. */
const CARGO_STEP = 9.4;
const CARGO_FLOOR = 130;
const CONTAINER: Slot = { x: 23, y: 426.5, size: 7, maxW: 130 };
const SEAL: Slot = { x: 23, y: 416.1, size: 7, maxW: 130 };
const MARKS: Slot = { x: 23, y: 406.7, size: 7, maxW: 130 };
const PACKAGES: Slot = { x: 163, y: 425.5, size: 7, maxW: 250 };
/** Commodity lines start on the pin "GENERAL CARGO" baseline @163,416.1. */
const DESCRIPTION: Slot = { x: 163, y: 416.1, size: 7, maxW: 270 };
/** Right edge stays left of the outer V 575. */
const GROSS: Slot = { x: 441, y: 426.5, size: 7, maxW: 70 };
const MEASUREMENT: Slot = { x: 520, y: 426.5, size: 7, maxW: 52 };

/** Freight row (pin @94.2 / @94.7, labels @119.5 above). */
const FREIGHT_AMOUNT: Slot = { x: 23, y: 94.2, size: 7, maxW: 95 };
const FREIGHT_PAYABLE: Slot = { x: 123, y: 94.2, size: 7, maxW: 170 };
const ORIGINALS: Slot = { x: 303, y: 94.2, size: 7, maxW: 120 };
const PLACE_DATE_ISSUE: Slot = { x: 433, y: 94.7, size: 7, maxW: 130 };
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
 * (`isFormat139PinDemoGlyph`), so no white wipe is needed — wiping could nick rules.
 */
function put(
  page: PDFPage,
  fonts: FaceFonts,
  slot: Slot,
  text: string,
  bold = false,
): void {
  const cleaned = printable(text).slice(0, 120);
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
): void {
  let y = slot.y;
  for (const raw of lines) {
    const line = printable(raw);
    if (!line) continue;
    if (y < floorY) break;
    put(page, fonts, { ...slot, y }, line.slice(0, 96));
    y -= step;
  }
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

/** Pin figures are bare 3-decimal numbers ("22,700.000") — unit lives in the header. */
function formatNumber3(raw: string): string {
  const num = parseNumber(raw);
  if (num === null) return printable(raw);
  return num.toLocaleString('en-US', {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  });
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

/** Pin style "3 (THREE)". */
function formatOriginals(raw: string): string {
  const cleaned = printable(raw);
  if (!cleaned) return '';
  if (/\(\s*[A-Z]+\s*\)/i.test(cleaned)) return cleaned.slice(0, 20);
  const num = Number(cleaned.replace(/[^\d]/g, ''));
  if (!Number.isFinite(num) || num < 0) return cleaned.slice(0, 20);
  const word = ORIGINAL_WORDS[num];
  return word ? `${num} (${word})` : String(num);
}

/** Pin Mode / Means cell is "FCL" — explicit FCL/LCL, else FCL when a container is present. */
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

function resolveMtd(data: OfficialFaceData, values?: Record<string, string> | null): string {
  return printable(values?.hblNo || data.hblNo || '');
}

function resolveRef(data: OfficialFaceData, values?: Record<string, string> | null): string {
  return printable(
    values?.referenceNo || data.referenceNo || values?.jobNumber || data.jobNumber || '',
  );
}

/**
 * Restamp the BL/MTD Number + Shipment Reference values after logo / section restroke
 * (page-loop has `data` only). BoundChrome only wipes these two chip value cells so each
 * value is stamped exactly once.
 */
export function stampHblDraftFormat139BlValue(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values?: Record<string, string> | null,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat139Code(face.code) || !data.entityBound) return;
  wipe(page, MTD_WIPE.x, MTD_WIPE.y, MTD_WIPE.width, MTD_WIPE.height, frame);
  wipe(page, REF_WIPE.x, REF_WIPE.y, REF_WIPE.width, REF_WIPE.height, frame);
  const mtd = resolveMtd(data, values);
  if (mtd) put(page, fonts, FORMAT_139_MTD_VALUE, mtd.slice(0, 40));
  const ref = resolveRef(data, values);
  if (ref) put(page, fonts, FORMAT_139_REF_VALUE, ref.slice(0, 40));
}

/**
 * Pin face glyphs that must NOT be painted from the face for FORMAT_139.
 *
 * Always (bound or not): the Fresa letterhead stack right of the logo (company / MUMBAI--1111 /
 * INDIA / Phone / support@), the MTO number + "FMC Reg No. : null" rows (Fresa identity / null —
 * FMC label restamped blank), every pin DEMO VALUE (BL, ref, consignor, consignee, routing,
 * cargo, freight row) and the "For FRESA DEMO INDIA PVT LTD" signature — Fresa demo data is
 * never copied; the cell stays empty when there is no record.
 * Pin static labels (titles, Consignor / Consignee / Notify Address, BL/MTD Number / Shipment
 * Reference Number, To Obtain Delivery Contact, routing + cargo headers, freight labels,
 * Authorised Signatory, TERMS CONTINUED…) and the Taken-in-charge legal are never matched here.
 */
export function isFormat139PinDemoGlyph(
  x: number,
  y: number,
  size: number,
  text: string,
): boolean {
  const t = String(text || '').trim();
  if (!t) return false;
  // Legal cell is kept as-is.
  if (isFormat139LegalGlyph(x, y, size)) return false;
  // Letterhead stack right of the logo (company / MUMBAI--1111 / INDIA / Phone / support@).
  if (x >= 300 && y >= 690 && y <= 745 && size >= 8) return true;
  // MTO @662.4 + "FMC Reg No. : null" @649.4 — Fresa identity / literal null.
  if (x >= 300 && y >= 645 && y <= 668 && size >= 8) return true;
  // BL/MTD value (label "BL/MTD Number" @332.8 is x<420).
  if (x >= 420 && y >= 785 && y <= 792) return true;
  // Ref value (label "Shipment Reference Number" @313.7 is x<420).
  if (x >= 420 && y >= 765 && y <= 772) return true;
  // Consignor values (label @791.5 stays).
  if (x < 298 && y >= 720 && y <= 785) return true;
  // Consignee values (label @707.5 stays).
  if (x < 298 && y >= 650 && y <= 700) return true;
  // Notify values if any (label @624.5 stays).
  if (x < 298 && y >= 580 && y <= 620) return true;
  // Routing value rows (labels @541.5 / @513.5 / @482.5 stay).
  if (y >= 525 && y <= 532) return true;
  if (y >= 496 && y <= 503) return true;
  if (y >= 466 && y <= 473) return true;
  // Cargo body (headers @448.5 / @439.1 stay).
  if (y >= 412 && y <= 430) return true;
  // Freight row values @94.2 / @94.7 (labels @119.5 stay).
  if (y >= 91 && y <= 98) return true;
  // For FRESA DEMO INDIA PVT LTD @352,66.5 (Authorised Signatory @21.9 stays).
  if (x >= 300 && y >= 63 && y <= 70) return true;
  return false;
}

/**
 * FORMAT_139: every pin demo cell is dropped (see `isFormat139PinDemoGlyph`); live values
 * stamp only when the record is bound. Notify, Route and To Obtain Delivery Contact are EMPTY
 * on the pin — explicit live values only for notify / route; the delivery contact is NEVER
 * stamped (never invent an agent). No Printed By. `For {org}` is stamped by the generic
 * signatureBy slot (single stamp).
 */
export function stampHblDraftFormat139BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat139Code(face.code)) return;

  // FMC label always (pin "FMC Reg No. : null" dropped); value stays blank — never "null".
  put(page, fonts, FORMAT_139_FMC_LABEL, 'FMC Reg No. :');

  // Chip value cells: wipe only here, values are stamped once by `stampHblDraftFormat139BlValue`.
  wipe(page, MTD_WIPE.x, MTD_WIPE.y, MTD_WIPE.width, MTD_WIPE.height, frame);
  wipe(page, REF_WIPE.x, REF_WIPE.y, REF_WIPE.width, REF_WIPE.height, frame);

  if (!data.entityBound) return;

  putLines(page, fonts, SHIPPER, data.shipperLines || [], SHIPPER_FLOOR);
  putLines(page, fonts, CONSIGNEE, data.consigneeLines || [], CONSIGNEE_FLOOR);
  putLines(page, fonts, NOTIFY, data.notifyLines || [], NOTIFY_FLOOR);

  // Routing.
  const acceptance = printable(data.placeOfReceipt || values.placeOfReceipt || '');
  if (acceptance) put(page, fonts, PLACE_ACCEPTANCE, acceptance.slice(0, 48));

  const pol = printable(
    data.portOfLoading ||
      values.portOfLoading ||
      data.departure ||
      values.departure ||
      values.pol ||
      '',
  );
  if (pol) put(page, fonts, POL, pol.slice(0, 48));

  const pod = printable(
    data.portOfDischarge ||
      values.portOfDischarge ||
      data.destination ||
      values.destination ||
      values.pod ||
      '',
  );
  if (pod) put(page, fonts, POD, pod.slice(0, 48));

  const delivery = printable(data.placeOfDelivery || values.placeOfDelivery || '');
  if (delivery) put(page, fonts, PLACE_DELIVERY, delivery.slice(0, 48));

  // Vessel / Voyage: pin cell is "/" when empty.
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
  put(page, fonts, VESSEL, (vessel || '/').slice(0, 48));

  const containerJoined = printable(values.containerNo || data.containerNo || '');
  const sealSplit = containerJoined.match(/^(.*?)\s*\/\s*SEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const containerRaw = printable(sealSplit ? sealSplit[1] : containerJoined);
  const mode = resolveMode(values, data, containerRaw);
  if (mode) put(page, fonts, MODE, mode.slice(0, 12));

  // Route / Place of Transshipment: explicit only (pin cell is empty).
  const route = printable(
    values.transhipment ||
      values.transshipment ||
      values.routePlace ||
      (data as { transhipment?: string }).transhipment ||
      (data as { transshipment?: string }).transshipment ||
      '',
  );
  if (route) put(page, fonts, ROUTE, route.slice(0, 32));

  // Cargo: container (+ seal, marks) | packages + description | gross kgs | measurement.
  const seal = printable(
    values.sealNo || (data as { sealNo?: string }).sealNo || (sealSplit ? sealSplit[2] : ''),
  );
  const pieces = printable(values.pieces || data.pieces || '');
  const packages = pieces ? formatPackages(pieces).slice(0, 24) : '';
  const grossFigure = formatNumber3(values.grossWeight || data.grossWeight || '');
  if (containerRaw) put(page, fonts, CONTAINER, containerRaw.slice(0, 48));
  if (seal) put(page, fonts, SEAL, `SEAL NO.: ${seal}`.slice(0, 40));
  if (packages) put(page, fonts, PACKAGES, packages);
  if (grossFigure) put(page, fonts, GROSS, `${grossFigure} KGS`.slice(0, 28));

  const marks = printable(values.marks || data.marks || '');
  if (marks && marks.toLowerCase() !== containerRaw.toLowerCase()) {
    putLines(
      page,
      fonts,
      MARKS,
      wrapWords(fonts.latin, marks.slice(0, 200), MARKS.size, MARKS.maxW),
      CARGO_FLOOR,
      CARGO_STEP,
    );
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
  if (commodity) {
    putLines(
      page,
      fonts,
      DESCRIPTION,
      wrapWords(fonts.latin, commodity.slice(0, 400), DESCRIPTION.size, DESCRIPTION.maxW),
      CARGO_FLOOR,
      CARGO_STEP,
    );
  }

  const measurement = formatNumber3(
    values.measurement || (data as { measurement?: string }).measurement || '',
  );
  if (measurement) put(page, fonts, MEASUREMENT, `${measurement} CBM`.slice(0, 20));

  // Freight terms: explicit prepaid / collect only.
  const terms = resolveFreightTerms(values, data);
  if (terms) put(page, fonts, FREIGHT_AMOUNT, terms);

  // Freight Payable at: explicit only (pin JEDDAH = demo; never derived from POD).
  const payable = printable(
    values.freightPayableAt || (data as { freightPayableAt?: string }).freightPayableAt || '',
  );
  if (payable) put(page, fonts, FREIGHT_PAYABLE, payable.slice(0, 32));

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

  // Place and date of issue.
  const issuePlace = printable(values.executedAt || data.executedAt || '');
  const issueDate = printable(
    values.dateOfIssue || values.issueDate || data.executedOn || values.executedOn || '',
  );
  const issue = [issuePlace, issueDate].filter(Boolean).join(' ');
  if (issue) put(page, fonts, PLACE_DATE_ISSUE, issue.slice(0, 48));
}