import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat142Code } from './hblDraftFormat142.types';
import { isFormat142LegalGlyph, stampHblDraftFormat142Legal } from './stampHblDraftFormat142Legal';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };
type Slot = { x: number; y: number; size: number; maxW: number };

/** Pin strokes and text are pure black. */
const INK = rgb(0, 0, 0);

/**
 * MTD/ B/L Number value (pin PLMAAJEA00081 @387,788.7 size 7; label "MTD/ B/L Number" @302 and
 * ":" @376.5 stay) and the Reference value (pin empty; label "Reference" @302,773.7, ":" @376.5).
 */
export const FORMAT_142_BL_VALUE: Slot = { x: 387, y: 788.7, size: 7, maxW: 180 };
export const FORMAT_142_REF_VALUE: Slot = { x: 387, y: 773.7, size: 7, maxW: 180 };
const BL_WIPE = { x: 385, y: 786, width: 185, height: 10 };
const REF_WIPE = { x: 385, y: 771, width: 185, height: 11 };

/** Party value cells (pin 7pt @23, ~9.4pt leading). */
const PARTY_STEP = 9.4;
const SHIPPER: Slot = { x: 23, y: 779.5, size: 7, maxW: 270 };
const CONSIGNEE: Slot = { x: 23, y: 695.5, size: 7, maxW: 270 };
const NOTIFY: Slot = { x: 23, y: 612.5, size: 7, maxW: 270 };
/** Lowest allowed baseline per party (cell floors H 716.5 / H 632.5 / H 549.5). */
const SHIPPER_FLOOR = 720;
const CONSIGNEE_FLOOR = 635;
const NOTIFY_FLOOR = 555;

/** Routing row 1 (labels @541.5) — pin values are EMPTY; explicit data only. */
const PRE_CARRIAGE: Slot = { x: 22, y: 528.5, size: 7, maxW: 270 };
const PLACE_RECEIPT: Slot = { x: 303, y: 528.5, size: 7, maxW: 135 };
const DATE_RECEIPT: Slot = { x: 444, y: 528.5, size: 7, maxW: 128 };

/** Routing row 2 / 3 (pin @499.5 / @498.5 / @469.5). */
const POL: Slot = { x: 23, y: 499.5, size: 7, maxW: 270 };
const POD: Slot = { x: 303, y: 498.5, size: 7, maxW: 270 };
const VESSEL: Slot = { x: 22, y: 469.5, size: 7, maxW: 270 };
const PLACE_DELIVERY: Slot = { x: 303, y: 469.5, size: 7, maxW: 135 };
const DATE_DELIVERY: Slot = { x: 444, y: 469.5, size: 7, maxW: 128 };

/**
 * Cargo body (below H 434.5). Static headers (CNTR. NO. / SEAL NO. / TYPE @426.5, MARKS AND
 * NUMBERS @398.4, GR. WT (KGS) @426.5, NT. WT (KGS) @380.5) stay as pin glyphs.
 */
const CARGO_STEP = 9.4;
const CONTAINER: Slot = { x: 23, y: 417.1, size: 7, maxW: 165 };
const CONTAINER_FLOOR = 402;
const MARKS: Slot = { x: 23, y: 379.6, size: 7, maxW: 165 };
const MARKS_FLOOR = 210;
const PACKAGES: Slot = { x: 194, y: 425.5, size: 7, maxW: 240 };
const DESCRIPTION: Slot = { x: 194, y: 416.1, size: 7, maxW: 240 };
const DESCRIPTION_FLOOR = 402;
const FREIGHT_TERMS_BLOCK: Slot = { x: 194, y: 397.4, size: 7, maxW: 240 };
const FREIGHT_TERMS_NOTE: Slot = { x: 194, y: 388, size: 7, maxW: 240 };
const GROSS: Slot = { x: 441, y: 417.1, size: 7, maxW: 130 };
const NET: Slot = { x: 441, y: 371.1, size: 7, maxW: 130 };
const MEASUREMENT: Slot = { x: 534.1, y: 426.5, size: 7, maxW: 40 };

/** Mid freight terms + shipped on board (label "SHIPPED ON BOARD DATE :" @191 stays). */
const FREIGHT_TERMS_MID: Slot = { x: 23, y: 199.5, size: 7, maxW: 160 };
const SHIPPED_ON_BOARD: Slot = { x: 292, y: 199.5, size: 7, maxW: 120 };

/** Freight row (labels @118.5 above): payable / originals / place + date of issue @95.7. */
const FREIGHT_PAYABLE: Slot = { x: 123, y: 95.7, size: 7, maxW: 170 };
const ORIGINALS: Slot = { x: 304, y: 95.7, size: 7, maxW: 120 };
const PLACE_DATE_ISSUE: Slot = { x: 433, y: 95.7, size: 7, maxW: 130 };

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
  page.drawRectangle({ x: wx, y: wy, width: ww, height: wh, color: rgb(1, 1, 1), borderWidth: 0 });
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
 * (`isFormat142PinDemoGlyph`), so no white wipe is needed — wiping could nick rules.
 */
function put(page: PDFPage, fonts: FaceFonts, slot: Slot, text: string, bold = false): void {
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
    put(page, fonts, { ...slot, y }, line.slice(0, 120));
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

/** Pin figures are bare 3-decimal numbers ("18,000.000") — the unit lives in the header. */
function formatNumber3(raw: string): string {
  const num = parseNumber(raw);
  if (num === null) return printable(raw);
  return num.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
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

/** Explicit freight terms only (live prepaid / collect) — never invented. */
function resolveFreightTerms(
  values: Record<string, string> | null | undefined,
  data: OfficialFaceData,
): string {
  const raw = printable(
    values?.prepaidMark ||
      (data as { prepaidMark?: string }).prepaidMark ||
      values?.incoterm ||
      (data as { incoterm?: string }).incoterm ||
      values?.freightTerms ||
      '',
  );
  if (/COLLECT/i.test(raw)) return 'FREIGHT COLLECT';
  if (/PREPAID/i.test(raw)) return 'FREIGHT PREPAID';
  return '';
}

function resolveBl(data: OfficialFaceData, values?: Record<string, string> | null): string {
  return printable(values?.hblNo || data.hblNo || '');
}

/** Reference value is EMPTY on the pin — explicit reference only (never the job number). */
function resolveRef(data: OfficialFaceData, values?: Record<string, string> | null): string {
  return printable(values?.referenceNo || data.referenceNo || '');
}

/** Split "ABCU9877666 - 20' DC" into the container number and the container type remainder. */
function splitContainer(raw: string): { number: string; type: string } {
  const cleaned = printable(raw);
  const m = cleaned.match(/\b([A-Z]{4}\d{7})\b\s*[-–,/]?\s*(.*)$/i);
  if (!m) return { number: cleaned, type: '' };
  return { number: m[1].toUpperCase(), type: printable(m[2]).replace(/^[-–/,\s]+/, '') };
}

/**
 * Restamp the MTD/ B/L Number + Reference values after logo / section restroke (page-loop has
 * `data` only). BoundChrome only wipes the two chip value cells so each value is stamped
 * exactly once. Labels and ":" separators are pin glyphs and are never touched.
 */
export function stampHblDraftFormat142BlValue(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values?: Record<string, string> | null,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat142Code(face.code) || !data.entityBound) return;
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  wipe(page, REF_WIPE.x, REF_WIPE.y, REF_WIPE.width, REF_WIPE.height, frame);
  const bl = resolveBl(data, values);
  if (bl) put(page, fonts, FORMAT_142_BL_VALUE, bl.slice(0, 40));
  const ref = resolveRef(data, values);
  if (ref) put(page, fonts, FORMAT_142_REF_VALUE, ref.slice(0, 40));
}

/**
 * Pin face glyphs that must NOT be painted from the face for FORMAT_142.
 *
 * Always (bound or not): the Fresa letterhead stack UNDER the logo (company @650.2 / MUMBAI
 * @636.4 / INDIA @624.3 / Phone @612.3 / support@ @600.2, size >= 9), the MTO REGISTRATION
 * NUMBER row (@588.1, Fresa identity), every pin DEMO VALUE (BL, shipper, consignee, notify,
 * routing, cargo, freight prepaid, shipped-on-board date, freight row) and the
 * "For FRESA DEMO INDIA PVT LTD" signature — Fresa demo data is never copied.
 *
 * Kept (never matched here): titles, labels, Reference label, the Take-in-Charge legal, "Above
 * particulars…", "(TERMS CONTINUED ON BACK HEREOF)", "Authorised Signatory", the
 * CNTR. NO. / SEAL NO. / TYPE and MARKS AND NUMBERS headers, GR. WT / NT. WT labels and the
 * "SHIPPED ON BOARD DATE :" label.
 */
export function isFormat142PinDemoGlyph(
  x: number,
  y: number,
  size: number,
  text: string,
): boolean {
  const t = String(text || '').trim();
  if (!t) return false;
  // Take-in-Charge legal is kept as-is.
  if (isFormat142LegalGlyph(x, y, size)) return false;
  // Letterhead stack under the logo (company / MUMBAI / INDIA / Phone / support@).
  if (x >= 300 && y >= 595 && y <= 655 && size >= 9) return true;
  // MTO REGISTRATION NUMBER row (Fresa identity).
  if (x >= 300 && y >= 584 && y <= 593) return true;
  // BL value (labels @302 / ":" @376.5 stay).
  if (x >= 385 && y >= 786 && y <= 792) return true;
  // Reference value (empty on the pin; label @302 / ":" @376.5 stay).
  if (x >= 385 && y >= 771 && y <= 777) return true;
  // Shipper values (label @791.5 stays).
  if (x < 298 && y >= 720 && y <= 785) return true;
  // Consignee values (label @707.5 stays).
  if (x < 298 && y >= 640 && y <= 700) return true;
  // Notify values (label @624.5 stays).
  if (x < 298 && y >= 553 && y <= 620) return true;
  // Routing value rows (labels @541.5 / @513.5 / @483.5 stay).
  if (y >= 525 && y <= 532) return true;
  if (y >= 496 && y <= 503) return true;
  if (y >= 466 && y <= 473) return true;
  // Cargo: pkgs @194,425.5 + CBM @534.1,426.5 sit on the header row (CNTR. NO. header @23 and
  // GR. WT label @441 stay); container / STC / gross values @417.1 / @416.1.
  if (y >= 424 && y <= 428 && ((x >= 190 && x < 440) || x >= 534)) return true;
  if (y >= 414 && y <= 419.5) return true;
  // Freight terms block + note @397.4 / @388, marks values @379.6 and below (MARKS AND NUMBERS
  // header @398.4 stays).
  if (y >= 205 && y <= 396 && x < 440) return true;
  if (y >= 386 && y <= 401 && x >= 190 && x < 440) return true;
  // NT. WT value @441,371.1 (label @380.5 stays).
  if (x >= 440 && y >= 365 && y <= 376) return true;
  // Mid freight terms @23,199.5 + shipped-on-board date @292,199.5 (label @191 stays).
  if (y >= 197 && y <= 202 && (x < 190 || x >= 288)) return true;
  // Freight row values @95.7 (labels @118.5 stay).
  if (y >= 93 && y <= 98) return true;
  // For FRESA DEMO INDIA PVT LTD @304,76.5 (Authorised Signatory @21.9 stays).
  if (x >= 300 && y >= 74 && y <= 79) return true;
  return false;
}

/**
 * FORMAT_142: every pin demo cell is dropped (see `isFormat142PinDemoGlyph`); live values stamp
 * only when the record is bound. Pre-carriage / place + date of receipt / place + date of
 * delivery / Freight Amount / Reference are EMPTY on the pin — explicit live values only. No
 * Printed By. `For {org}` is stamped by the generic signatureBy slot (single stamp).
 */
export function stampHblDraftFormat142BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat142Code(face.code)) return;

  // Take-in-Charge legal: face runs are cut at 120 glyphs — restamp the full pin lines (always).
  stampHblDraftFormat142Legal(page, fonts);

  // Chip value cells: wipe only here, values are stamped once by `stampHblDraftFormat142BlValue`.
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  wipe(page, REF_WIPE.x, REF_WIPE.y, REF_WIPE.width, REF_WIPE.height, frame);

  if (!data.entityBound) return;

  putLines(page, fonts, SHIPPER, data.shipperLines || [], SHIPPER_FLOOR);
  putLines(page, fonts, CONSIGNEE, data.consigneeLines || [], CONSIGNEE_FLOOR);
  putLines(page, fonts, NOTIFY, data.notifyLines || [], NOTIFY_FLOOR);

  // Routing row 1 (explicit only).
  const preCarriage = printable(values.preCarriage || data.preCarriage || '');
  if (preCarriage) put(page, fonts, PRE_CARRIAGE, preCarriage.slice(0, 48));
  const receipt = printable(data.placeOfReceipt || values.placeOfReceipt || '');
  if (receipt) put(page, fonts, PLACE_RECEIPT, receipt.slice(0, 48));
  const dateReceipt = printable(
    values.dateOfReceipt || (data as { dateOfReceipt?: string }).dateOfReceipt || '',
  );
  if (dateReceipt) put(page, fonts, DATE_RECEIPT, dateReceipt.slice(0, 32));

  // Port of Loading / Port of Discharge.
  const pol = printable(
    data.portOfLoading ||
      values.portOfLoading ||
      data.departure ||
      values.departure ||
      values.pol ||
      '',
  );
  if (pol) put(page, fonts, POL, pol.slice(0, 64));
  const pod = printable(
    data.portOfDischarge ||
      values.portOfDischarge ||
      data.destination ||
      values.destination ||
      values.pod ||
      '',
  );
  if (pod) put(page, fonts, POD, pod.slice(0, 64));

  // Vessel / Voyage: single run "VESSEL/VOYAGE" (pin "EVERGREEN MARINE/9887").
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
  if (vessel) put(page, fonts, VESSEL, vessel.slice(0, 64));

  const delivery = printable(data.placeOfDelivery || values.placeOfDelivery || '');
  if (delivery) put(page, fonts, PLACE_DELIVERY, delivery.slice(0, 48));
  const dateDelivery = printable(
    values.dateOfDelivery || (data as { dateOfDelivery?: string }).dateOfDelivery || '',
  );
  if (dateDelivery) put(page, fonts, DATE_DELIVERY, dateDelivery.slice(0, 32));

  // Cargo: container / seal / type line | marks | packages | STC description | freight terms |
  // gross | net | measurement.
  const containerJoined = printable(values.containerNo || data.containerNo || '');
  const sealSplit = containerJoined.match(/^(.*?)\s*\/\s*SEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const containerRaw = printable(sealSplit ? sealSplit[1] : containerJoined);
  const seal = printable(
    values.sealNo || (data as { sealNo?: string }).sealNo || (sealSplit ? sealSplit[2] : ''),
  );
  const containerTypeExplicit = printable(values.containerType || data.containerType || '');
  const containerLines: string[] = [];
  for (const part of containerRaw.split(/;/).map((p) => p.trim()).filter(Boolean)) {
    const { number, type } = splitContainer(part);
    const typeText = type || (containerLines.length === 0 ? containerTypeExplicit : '');
    containerLines.push(
      [number, containerLines.length === 0 ? seal : '', typeText].filter(Boolean).join(' / '),
    );
  }
  putLines(page, fonts, CONTAINER, containerLines, CONTAINER_FLOOR, CARGO_STEP);

  const marks = printable(values.marks || data.marks || '');
  if (marks && marks.toLowerCase() !== containerRaw.toLowerCase()) {
    putLines(
      page,
      fonts,
      MARKS,
      wrapWords(fonts.latin, marks.slice(0, 300), MARKS.size, MARKS.maxW),
      MARKS_FLOOR,
      CARGO_STEP,
    );
  }

  const pieces = printable(values.pieces || data.pieces || '');
  const packages = pieces ? formatPackages(pieces).slice(0, 32) : '';
  if (packages) put(page, fonts, PACKAGES, packages);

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
    const stc = /^STC\s*:/i.test(commodity) ? commodity : `STC: ${commodity}`;
    putLines(
      page,
      fonts,
      DESCRIPTION,
      wrapWords(fonts.latin, stc.slice(0, 300), DESCRIPTION.size, DESCRIPTION.maxW),
      DESCRIPTION_FLOOR,
      CARGO_STEP,
    );
  }

  const terms = resolveFreightTerms(values, data);
  if (terms) {
    put(page, fonts, FREIGHT_TERMS_BLOCK, terms);
    put(page, fonts, FREIGHT_TERMS_MID, terms);
  }
  const termsNote = printable(
    values.freightTermsNote || (data as { freightTermsNote?: string }).freightTermsNote || '',
  );
  if (termsNote) put(page, fonts, FREIGHT_TERMS_NOTE, termsNote.slice(0, 80));

  const gross = formatNumber3(values.grossWeight || data.grossWeight || '');
  if (gross) put(page, fonts, GROSS, gross.slice(0, 20));
  const net = formatNumber3(
    values.netWeight || (data as { netWeight?: string }).netWeight || '',
  );
  if (net) put(page, fonts, NET, net.slice(0, 20));
  const measurement = formatNumber3(
    values.measurement || (data as { measurement?: string }).measurement || '',
  );
  if (measurement) put(page, fonts, MEASUREMENT, `${measurement} CBM`.slice(0, 20));

  // Shipped on board date: explicit only (label stays as the pin glyph).
  const sob = printable(
    values.shippedOnBoardDate ||
      (data as { shippedOnBoardDate?: string }).shippedOnBoardDate ||
      values.onBoardDate ||
      '',
  );
  if (sob) put(page, fonts, SHIPPED_ON_BOARD, sob.slice(0, 24));

  // Freight row: payable (explicit only — pin CHENNAI is demo; never derived from POD).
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
