import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat136Code } from './hblDraftFormat136.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };
type Slot = { x: number; y: number; size: number; maxW: number };

/** Pin strokes and text are pure black. */
const INK = rgb(0, 0, 0);

/**
 * MTD Number value (pin NSAJED… @457.3,791.5 size 9; label "MTD Number" @367,790.4 stays)
 * and Shipment Reference value (pin BOM/EXP… @454.4,776.5 size 8; label @335.7 stays).
 * Both sit inside the two right-top chips (V 426 / V 571).
 */
export const FORMAT_136_MTD_VALUE: Slot = { x: 457.3, y: 791.5, size: 9, maxW: 110 };
export const FORMAT_136_REF_VALUE: Slot = { x: 454.4, y: 776.5, size: 8, maxW: 110 };
const MTD_WIPE = { x: 430, y: 786.5, width: 138, height: 12 };
const REF_WIPE = { x: 430, y: 771.5, width: 138, height: 12 };

/**
 * "Registration No. :" — pin is ONE run "Registration No. : MTO/DGS/1544/MAR/2022" @354.9,658.3
 * size 8. The MTO number is Fresa identity: the whole run is dropped in the face loop and only
 * the label is restamped (value stays blank).
 */
export const FORMAT_136_REGISTRATION_LABEL: Slot = { x: 354.9, y: 658.3, size: 8, maxW: 120 };

/** Party value cells (pin 8pt @23, 10.75pt leading). */
const PARTY_STEP = 10.75;
const SHIPPER: Slot = { x: 23, y: 780.5, size: 8, maxW: 270 };
const CONSIGNEE: Slot = { x: 23, y: 705.5, size: 8, maxW: 270 };
/** Pin Notify cell is EMPTY — first value row sits under its label @645.5. */
const NOTIFY: Slot = { x: 23, y: 632, size: 8, maxW: 270 };
/** Lowest allowed baseline per party (cell floors H 730.5 / H 654.5 / H 576.5). */
const SHIPPER_FLOOR = 733;
const CONSIGNEE_FLOOR = 658;
const NOTIFY_FLOOR = 580;

/** Routing value rows (pin @553.5 / @526.5 / @524.5 / @497.4). */
const PLACE_ACCEPTANCE: Slot = { x: 22, y: 554, size: 7, maxW: 140 };
const POL: Slot = { x: 166, y: 553.5, size: 7, maxW: 130 };
const POD: Slot = { x: 22, y: 526.5, size: 7, maxW: 140 };
const PLACE_DELIVERY: Slot = { x: 166, y: 524.5, size: 7, maxW: 130 };
const VESSEL: Slot = { x: 22, y: 497.4, size: 7, maxW: 140 };
const PERIOD: Slot = { x: 166, y: 497.4, size: 7, maxW: 130 };
const MODE: Slot = { x: 304, y: 497.4, size: 7, maxW: 125 };
const ROUTE: Slot = { x: 438, y: 497.4, size: 7, maxW: 130 };

/** Cargo body (below header H 467): container | marks | description | gross | measurement. */
const CARGO_STEP = 10.7;
const CARGO_FLOOR = 160;
const CONTAINER: Slot = { x: 20, y: 458.4, size: 8, maxW: 95 };
const PACKAGES: Slot = { x: 20, y: 447.7, size: 8, maxW: 95 };
const GROSS_KGS: Slot = { x: 20, y: 437, size: 8, maxW: 95 };
const SEAL: Slot = { x: 20, y: 426.3, size: 8, maxW: 95 };
const MARKS: Slot = { x: 133, y: 458.4, size: 8, maxW: 85 };
/** Pin "SAID TO CONTAIN / WEIGHT & MEASURE" lead line @257.4,459.5 size 7. */
const SAID_TO_CONTAIN: Slot = { x: 257.4, y: 459.5, size: 7, maxW: 175 };
/** Commodity lines start on the pin "GENERAL CARGO" baseline @222,444.4. */
const DESCRIPTION: Slot = { x: 222, y: 444.4, size: 8, maxW: 210 };
/** Right edge stays left of V 510.5. */
const GROSS: Slot = { x: 468, y: 458.4, size: 8, maxW: 41 };
const MEASUREMENT: Slot = { x: 517, y: 458.4, size: 8, maxW: 50 };

/** Freight row (pin @126.5, labels @141.4 above). */
const FREIGHT_AMOUNT: Slot = { x: 52, y: 126.5, size: 8, maxW: 100 };
const FREIGHT_PAYABLE: Slot = { x: 212, y: 126.5, size: 8, maxW: 84 };
const ORIGINALS: Slot = { x: 348, y: 126.5, size: 8, maxW: 80 };
const PLACE_DATE_ISSUE: Slot = { x: 441, y: 126.5, size: 8, maxW: 120 };
/** Mid FREIGHT COLLECT (pin @252.9,174.3 size 8) above "Particulars above furnished…". */
const FREIGHT_MID: Slot = { x: 252.9, y: 174.3, size: 8, maxW: 120 };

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
 * (`isFormat136PinDemoGlyph`), so no white wipe is needed — wiping could nick rules.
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
 * Restamp the MTD Number + Shipment Reference values after logo / section restroke
 * (page-loop has `data` only). BoundChrome only wipes these two chip value cells so each
 * value is stamped exactly once.
 */
export function stampHblDraftFormat136BlValue(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values?: Record<string, string> | null,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat136Code(face.code) || !data.entityBound) return;
  wipe(page, MTD_WIPE.x, MTD_WIPE.y, MTD_WIPE.width, MTD_WIPE.height, frame);
  wipe(page, REF_WIPE.x, REF_WIPE.y, REF_WIPE.width, REF_WIPE.height, frame);
  const mtd = resolveMtd(data, values);
  // Pin: MTD value regular, Shipment Reference value bold.
  if (mtd) put(page, fonts, FORMAT_136_MTD_VALUE, mtd.slice(0, 40));
  const ref = resolveRef(data, values);
  if (ref) put(page, fonts, FORMAT_136_REF_VALUE, ref.slice(0, 40), true);
}

/**
 * Pin face glyphs that must NOT be painted from the face for FORMAT_136.
 *
 * Always (bound or not): the Fresa letterhead stack under the logo (company / MUMBAI--1111 /
 * INDIA / Phone+Email), the Registration No. run (Fresa MTO identity — label restamped blank),
 * every pin DEMO VALUE (MTD, ref, consignor, consignee, routing, cargo, freight) and the
 * "FOR FRESA DEMO INDIA PVT LTD" signature — Fresa demo data is never copied; the cell stays
 * empty when there is no record.
 * Pin static labels (title, Consignor / Consignee / Notify Address, MTD Number / Shipment
 * Reference No, Delivery Agent, routing + cargo headers, Authorised Signatory, Particulars
 * above…, TERMS CONTINUED…) and the Taken-in-charge legal are never matched here.
 */
export function isFormat136PinDemoGlyph(
  x: number,
  y: number,
  size: number,
  text: string,
): boolean {
  const t = String(text || '').trim();
  if (!t) return false;
  // Letterhead stack under the logo (company 9 / hub 7 / INDIA 7 / Phone+Email 7).
  if (x >= 300 && y >= 675 && y <= 715 && size >= 6.5) return true;
  // Registration No. : MTO/… run (one glyph run) — Fresa identity.
  if (y >= 655 && y <= 662 && x >= 320) return true;
  // MTD value (label "MTD Number" @367 is x<450).
  if (x >= 450 && y >= 788 && y <= 795) return true;
  // Ref value (label "Shipment Reference No" @335.7 is x<450).
  if (x >= 450 && y >= 773 && y <= 780) return true;
  // Consignor values (label @794.5 stays).
  if (x < 298 && y >= 732 && y <= 788) return true;
  // Consignee values (label @720.5 stays).
  if (x < 298 && y >= 658 && y <= 715) return true;
  // Notify values if any (label @645.5 stays).
  if (x < 298 && y >= 580 && y <= 640) return true;
  // Routing value rows (labels @567.5 / @538.5 / @510.4 stay).
  if (y >= 550 && y <= 556) return true;
  if (y >= 521 && y <= 528) return true;
  if (y >= 494 && y <= 500) return true;
  // Cargo body (headers @483.4 / @472.7 stay).
  if (y >= 434 && y <= 462) return true;
  // Mid FREIGHT COLLECT @174.3 ("Particulars above furnished…" @157.5 stays).
  if (y >= 171 && y <= 177) return true;
  // Freight row values @126.5 (labels @141.4 stay).
  if (y >= 123 && y <= 130) return true;
  // FOR FRESA DEMO INDIA PVT LTD @439.5,108.5 (Authorised Signatory @33.5 stays).
  if (x >= 430 && y >= 105 && y <= 112) return true;
  return false;
}

/**
 * FORMAT_136: every pin demo cell is dropped (see `isFormat136PinDemoGlyph`); live values
 * stamp only when the record is bound. Notify, Date&Place of acceptance, Date of Period and
 * Route are EMPTY on the pin — explicit live values only; Delivery Agent is NEVER stamped
 * (org chrome lives under the logo only). No Printed By. `For {org}` is stamped by the
 * generic signatureBy slot (single stamp).
 */
export function stampHblDraftFormat136BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat136Code(face.code)) return;

  // Registration label always (pin run dropped); value stays blank — never restamp MTO.
  put(page, fonts, FORMAT_136_REGISTRATION_LABEL, 'Registration No. :');

  // Chip value cells: wipe only here, values are stamped once by `stampHblDraftFormat136BlValue`.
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

  // Date of Period of Delivery: explicit only (pin cell is empty).
  const period = printable(
    values.periodOfDelivery ||
      values.deliveryPeriod ||
      (data as { periodOfDelivery?: string }).periodOfDelivery ||
      '',
  );
  if (period) put(page, fonts, PERIOD, period.slice(0, 32));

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

  // Cargo: container | packages | gross kgs | seal under the Container No.(s) header.
  const seal = printable(
    values.sealNo || (data as { sealNo?: string }).sealNo || (sealSplit ? sealSplit[2] : ''),
  );
  const pieces = printable(values.pieces || data.pieces || '');
  const packages = pieces ? formatPackages(pieces).slice(0, 24) : '';
  const grossFigure = formatNumber3(values.grossWeight || data.grossWeight || '');
  if (containerRaw) put(page, fonts, CONTAINER, containerRaw.slice(0, 48));
  if (packages) put(page, fonts, PACKAGES, packages);
  if (grossFigure) put(page, fonts, GROSS_KGS, `${grossFigure} KGS`.slice(0, 28));
  if (seal) put(page, fonts, SEAL, `SEAL NO.: ${seal}`.slice(0, 40));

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
  if (commodity || packages) {
    put(page, fonts, SAID_TO_CONTAIN, 'SAID TO CONTAIN / WEIGHT & MEASURE');
  }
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

  if (grossFigure) put(page, fonts, GROSS, grossFigure.slice(0, 16));
  const measurement = formatNumber3(
    values.measurement || (data as { measurement?: string }).measurement || '',
  );
  if (measurement) put(page, fonts, MEASUREMENT, measurement.slice(0, 16));

  // Freight terms: explicit prepaid / collect only (mid + Freight & Charges Amount).
  const terms = resolveFreightTerms(values, data);
  if (terms) {
    put(page, fonts, FREIGHT_MID, terms);
    put(page, fonts, FREIGHT_AMOUNT, terms);
  }

  // Freight Payable at: explicit only (pin JEDDAH = demo; never derived from POD).
  const payable = printable(
    values.freightPayableAt || (data as { freightPayableAt?: string }).freightPayableAt || '',
  );
  if (payable) put(page, fonts, FREIGHT_PAYABLE, payable.slice(0, 24));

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
