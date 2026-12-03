import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat140Code } from './hblDraftFormat140.types';
import { isFormat140LegalGlyph } from './stampHblDraftFormat140Legal';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };
type Slot = { x: number; y: number; size: number; maxW: number };

/** Pin strokes and text are pure black. */
const INK = rgb(0, 0, 0);

/**
 * Bill of Lading No. value (pin NSAJED… @380,793.3 size 8; label "Bill of Lading No. :" @300 and
 * the grey CREATED chip @491 stay). The value sits between the label and the grey chip.
 */
export const FORMAT_140_BL_VALUE: Slot = { x: 380, y: 793.3, size: 8, maxW: 105 };
const BL_WIPE = { x: 378, y: 790, width: 110, height: 11 };

/** Party value cells (pin 8pt @22/23). */
const PARTY_STEP = 10.7;
const SHIPPER: Slot = { x: 23, y: 779.5, size: 8, maxW: 270 };
const CONSIGNEE: Slot = { x: 22, y: 697.5, size: 8, maxW: 270 };
/** Pin Notify cell is EMPTY — first value row sits under its label @631.5. */
const NOTIFY: Slot = { x: 22, y: 618, size: 8, maxW: 270 };
/** Lowest allowed baseline per party (cell floors H 721.5 / H 640.5 / H 560.5). */
const SHIPPER_FLOOR = 725;
const CONSIGNEE_FLOOR = 645;
const NOTIFY_FLOOR = 565;

/** Routing value rows (pin @535.5 / @505.4 / @506.4). */
const VESSEL: Slot = { x: 23, y: 535.5, size: 8, maxW: 130 };
const ORIGINALS: Slot = { x: 163, y: 535.5, size: 8, maxW: 130 };
const POL: Slot = { x: 23, y: 505.4, size: 8, maxW: 130 };
const POD: Slot = { x: 163, y: 505.4, size: 8, maxW: 130 };
const PAYABLE: Slot = { x: 302, y: 506.4, size: 8, maxW: 130 };
const TYPE: Slot = { x: 439, y: 506.4, size: 8, maxW: 125 };

/** Cargo body (below H 458.5): marks/container | packages | description | gross | measurement. */
const CARGO_STEP = 10.5;
const CARGO_FLOOR = 165;
const MARKS: Slot = { x: 20, y: 449.4, size: 8, maxW: 95 };
const PACKAGES: Slot = { x: 120, y: 449.4, size: 8, maxW: 85 };
const DESCRIPTION: Slot = { x: 210, y: 449.4, size: 8, maxW: 230 };
const GROSS: Slot = { x: 450.9, y: 449.4, size: 8, maxW: 70 };
const MEASUREMENT: Slot = { x: 520, y: 449.4, size: 8, maxW: 50 };

/** Totals row (pin @135.4, labels @149.4) and Place and Date of issue (label @121.5). */
const TOTAL_CONTAINERS: Slot = { x: 23, y: 135.4, size: 8, maxW: 130 };
const LOADED_INTO: Slot = { x: 160, y: 135.4, size: 8, maxW: 130 };
const PLACE_DATE_ISSUE: Slot = { x: 23, y: 109.5, size: 8, maxW: 130 };

/** Signature org under "By :" (pin FRESA DEMO INDIA PVT LTD @26,62.5; bare name, no "For"). */
export const FORMAT_140_BY_ORG: Slot = { x: 26, y: 62.5, size: 8, maxW: 270 };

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
 * (`isFormat140PinDemoGlyph`), so no white wipe is needed — wiping could nick rules.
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

/** Pin figures are 3-decimal numbers ("22,700.000 KGS"). */
function formatNumber3(raw: string): string {
  const num = parseNumber(raw);
  if (num === null) return printable(raw);
  return num.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
}

const NUMBER_WORDS = [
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
  const word = NUMBER_WORDS[num];
  return word ? `${num} (${word})` : String(num);
}

/** Pin Type of Service cell is "FCL" — explicit FCL/LCL, else FCL when a container is present. */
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
  if (containerRaw) return 'FCL';
  if (
    explicit &&
    !/\b(PREPAID|COLLECT|FREIGHT|FOB|CIF|CFR|EXW|FCA|CPT|CIP|DAP|DPU|DDP)\b/i.test(explicit)
  ) {
    return explicit.slice(0, 8);
  }
  return '';
}

function resolveBl(data: OfficialFaceData, values?: Record<string, string> | null): string {
  return printable(values?.hblNo || data.hblNo || '');
}

/** Org name for the By line — never Fresa. */
function orgName(data: OfficialFaceData): string {
  const name = printable(data.companyName || '');
  return name && !/fresa/i.test(name) ? name : '';
}

/**
 * Split "ABCU9877666 - 20' DC" into the container number and the container type remainder.
 */
function splitContainer(raw: string): { number: string; type: string } {
  const cleaned = printable(raw);
  const m = cleaned.match(/\b([A-Z]{4}\d{7})\b\s*[-–,/]?\s*(.*)$/i);
  if (!m) return { number: cleaned, type: '' };
  return { number: m[1].toUpperCase(), type: printable(m[2]).replace(/^[-–/,\s]+/, '') };
}

/**
 * Restamp the Bill of Lading No. value after logo / section restroke (page-loop has `data`
 * only). BoundChrome only wipes the chip value cell so the value is stamped exactly once.
 */
export function stampHblDraftFormat140BlValue(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values?: Record<string, string> | null,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat140Code(face.code) || !data.entityBound) return;
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  const bl = resolveBl(data, values);
  if (bl) put(page, fonts, FORMAT_140_BL_VALUE, bl.slice(0, 40));
}

/**
 * Pin face glyphs that must NOT be painted from the face for FORMAT_140.
 *
 * Always (bound or not): the Fresa letterhead stack under the logo (MUMBAI--1111 / INDIA / Phone /
 * support@), every pin DEMO VALUE (BL, shipper, consignee, routing, cargo, totals) and the
 * "FRESA DEMO INDIA PVT LTD" signature org — Fresa demo data is never copied; the cell stays
 * empty when there is no record. Static labels, the grey CREATED chip, the particulars header
 * and the right-column legal / JURISDICTION clause are never matched here.
 */
export function isFormat140PinDemoGlyph(
  x: number,
  y: number,
  size: number,
  text: string,
): boolean {
  const t = String(text || '').trim();
  if (!t) return false;
  // Legal + jurisdiction cell is kept as-is.
  if (isFormat140LegalGlyph(x, y, size)) return false;
  // Letterhead stack under the logo (MUMBAI--1111 / INDIA / Phone / support@).
  if (x >= 300 && y >= 630 && y <= 680 && size >= 8) return true;
  // BL value (label "Bill of Lading No. :" @300 and CREATED @491 stay).
  if (x >= 375 && x < 490 && y >= 790 && y <= 798) return true;
  // Shipper values (label @792.3 stays).
  if (x < 298 && y >= 770 && y <= 785) return true;
  // Consignee values (label @710.3 / "(if to order…)" @711 stay).
  if (x < 298 && y >= 660 && y <= 705) return true;
  // Notify values if any (label @631.5 stays).
  if (x < 298 && y >= 580 && y <= 625) return true;
  // Vessel / originals values (labels @550.5 stay).
  if (y >= 531 && y <= 540) return true;
  // Ports / freight payable / type values (labels @519.5 stay).
  if (y >= 502 && y <= 510) return true;
  // Cargo values (headers @470.5 / @461.1 stay).
  if (y >= 445 && y <= 453) return true;
  // Total containers / loaded-into values (labels @149.4 stay).
  if (x < 298 && y >= 131.5 && y <= 139) return true;
  // FRESA DEMO INDIA PVT LTD @26,62.5 ("By :" @80.7 / Authorise Signatory @47.5 stay).
  if (x < 298 && y >= 58 && y <= 67) return true;
  return false;
}

/**
 * FORMAT_140: every pin demo cell is dropped (see `isFormat140PinDemoGlyph`); live values
 * stamp only when the record is bound. Notify and Agent at Destination are EMPTY on the pin —
 * explicit live notify lines only; Agent at Destination is NEVER stamped (never invent an
 * agent). No Printed By. The org under "By :" is bare (no For prefix), stamped here bold.
 */
export function stampHblDraftFormat140BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat140Code(face.code)) return;

  // BL chip value cell: wipe only here, value is stamped once by `stampHblDraftFormat140BlValue`.
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);

  if (!data.entityBound) return;

  putLines(page, fonts, SHIPPER, data.shipperLines || [], SHIPPER_FLOOR);
  putLines(page, fonts, CONSIGNEE, data.consigneeLines || [], CONSIGNEE_FLOOR);
  putLines(page, fonts, NOTIFY, data.notifyLines || [], NOTIFY_FLOOR);

  // Vessel / Voy No.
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

  // Freight Payable at: explicit only (pin JEDDAH = demo; never derived from POD).
  const payable = printable(
    values.freightPayableAt || (data as { freightPayableAt?: string }).freightPayableAt || '',
  );
  if (payable) put(page, fonts, PAYABLE, payable.slice(0, 32));

  // Cargo: container (+ seal, marks) | container type | description | gross kgs | measurement.
  const containerJoined = printable(values.containerNo || data.containerNo || '');
  const sealSplit = containerJoined.match(/^(.*?)\s*\/\s*SEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const containerRaw = printable(sealSplit ? sealSplit[1] : containerJoined);
  const { number: containerNo, type: containerType } = splitContainer(containerRaw);

  const mode = resolveMode(values, data, containerRaw);
  if (mode) put(page, fonts, TYPE, mode.slice(0, 12));

  const seal = printable(
    values.sealNo || (data as { sealNo?: string }).sealNo || (sealSplit ? sealSplit[2] : ''),
  );
  const marks = printable(values.marks || data.marks || '');
  const marksLines: string[] = [];
  if (containerNo) marksLines.push(containerNo);
  if (seal) marksLines.push(`SEAL NO.: ${seal}`);
  if (marks && marks.toLowerCase() !== containerRaw.toLowerCase()) {
    marksLines.push(...wrapWords(fonts.latin, marks.slice(0, 200), MARKS.size, MARKS.maxW));
  }
  putLines(page, fonts, MARKS, marksLines, CARGO_FLOOR, CARGO_STEP);

  if (containerType) put(page, fonts, PACKAGES, containerNo ? `1 X ${containerType}` : containerType);

  const pieces = printable(values.pieces || data.pieces || '');
  const commodity = printable(
    values.nature ||
      data.nature ||
      values.handling ||
      data.handling ||
      values.commodity ||
      (data as { commodity?: string }).commodity ||
      '',
  );
  let description = '';
  if (pieces && commodity) {
    const hasUnit = /\b(PACKAGES?|PKGS?|CTNS?|CARTONS?|PALLETS?|PCS|PIECES?)\b/i.test(pieces);
    description = `${pieces}${hasUnit ? '' : ' PACKAGES'} OF ${commodity}`;
  } else if (pieces) {
    description = /\b(PACKAGES?|PKGS?|CTNS?|CARTONS?|PALLETS?|PCS|PIECES?)\b/i.test(pieces)
      ? pieces
      : `${pieces} PACKAGES`;
  } else {
    description = commodity;
  }
  if (description) {
    putLines(
      page,
      fonts,
      DESCRIPTION,
      wrapWords(fonts.latin, description.slice(0, 400), DESCRIPTION.size, DESCRIPTION.maxW),
      CARGO_FLOOR,
      CARGO_STEP,
    );
  }

  const gross = formatNumber3(values.grossWeight || data.grossWeight || '');
  if (gross) put(page, fonts, GROSS, `${gross} KGS`.slice(0, 28));

  const measurement = formatNumber3(
    values.measurement || (data as { measurement?: string }).measurement || '',
  );
  if (measurement) put(page, fonts, MEASUREMENT, `${measurement} CBM`.slice(0, 20));

  // Totals row: only when a container is on the record.
  if (containerNo) {
    const count = Math.max(1, containerJoined.split(/[;,]/).filter(Boolean).length);
    const word = NUMBER_WORDS[count] || String(count);
    put(page, fonts, TOTAL_CONTAINERS, `${word} CONTAINERS`);
    if (containerType) put(page, fonts, LOADED_INTO, `${count}X${containerType}`);
  }

  // Place and date of issue.
  const issuePlace = printable(values.executedAt || data.executedAt || '');
  const issueDate = printable(
    values.dateOfIssue || values.issueDate || data.executedOn || values.executedOn || '',
  );
  const issue = [issuePlace, issueDate].filter(Boolean).join(' ');
  if (issue) put(page, fonts, PLACE_DATE_ISSUE, issue.slice(0, 48));

  // Org under "By :" (bare, bold — never Fresa).
  const org = orgName(data);
  if (org) put(page, fonts, FORMAT_140_BY_ORG, org.slice(0, 60), true);
}
