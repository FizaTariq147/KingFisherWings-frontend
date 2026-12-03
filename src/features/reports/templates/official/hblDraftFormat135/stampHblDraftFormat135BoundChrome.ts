import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat135Code } from './hblDraftFormat135.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };
type Slot = { x: number; y: number; size: number; maxW: number };

/** Pin strokes and text are pure black. */
const INK = rgb(0, 0, 0);

/**
 * B/L value (pin NSAJED… @447.2,801.3 size 9; label "Bill of Lading No." @303).
 * Sits between the title floor (H 811.5) and the party floor — right of V 299.5.
 */
export const FORMAT_135_BL_VALUE: Slot = { x: 447.2, y: 801.3, size: 9, maxW: 120 };
const BL_WIPE = { x: 445, y: 798, width: 125, height: 12 };

/** Party value cells (pin 7pt @22, 10.5pt leading) — left of V 299.5. */
const SHIPPER: Slot = { x: 22, y: 788.5, size: 7, maxW: 272 };
const CONSIGNEE: Slot = { x: 22, y: 714.5, size: 7, maxW: 272 };
/** Pin Notify Part 1 cell is empty; first value row sits under its label @645.5. */
const NOTIFY: Slot = { x: 22, y: 632, size: 7, maxW: 272 };
const PARTY_STEP = 10.5;
/** Lowest allowed baseline per party (cell floors H 734.5 / H 654.5 / H 576.5). */
const SHIPPER_FLOOR = 737;
const CONSIGNEE_FLOOR = 657;
const NOTIFY_FLOOR = 580;

/** Routing value rows (pin @554.5 / @553.5 and @524.5 / @526.5, size 7). */
const PLACE_RECEIPT: Slot = { x: 22, y: 554.5, size: 7, maxW: 134 };
const PORT_LOADING: Slot = { x: 164, y: 553.5, size: 7, maxW: 130 };
const VESSEL: Slot = { x: 22, y: 524.5, size: 7, maxW: 88 };
const VOY: Slot = { x: 113, y: 524.5, size: 7, maxW: 44 };
const PORT_DISCHARGE: Slot = { x: 164, y: 524.5, size: 7, maxW: 130 };
const PLACE_DELIVERY: Slot = { x: 302, y: 526.5, size: 7, maxW: 118 };
const ORIGINALS: Slot = { x: 425, y: 526.5, size: 7, maxW: 140 };

/** Cargo row (pin @485.4, size 7). Stay above the container table header H 434. */
const CARGO_Y = 485.4;
const CARGO_STEP = 9.4;
const CARGO_FLOOR = 440;
const CARGO_MARKS: Slot = { x: 24, y: CARGO_Y, size: 7, maxW: 95 };
const CARGO_PACKAGES: Slot = { x: 125, y: CARGO_Y, size: 7, maxW: 145 };
const CARGO_DESCRIPTION: Slot = { x: 273, y: CARGO_Y, size: 7, maxW: 165 };
const CARGO_GROSS: Slot = { x: 447, y: CARGO_Y, size: 7, maxW: 66 };
const CARGO_MEASUREMENT: Slot = { x: 517, y: CARGO_Y, size: 7, maxW: 54 };

/** Container table row (pin @413.4 between H 422 / H 410, size 7). */
const ROW_Y = 413.4;
const ROW_CONTAINER: Slot = { x: 52, y: ROW_Y, size: 7, maxW: 150 };
const ROW_SEAL: Slot = { x: 207, y: ROW_Y, size: 7, maxW: 86 };
const ROW_PIECES: Slot = { x: 317, y: ROW_Y, size: 7, maxW: 70 };
const ROW_GROSS: Slot = { x: 396, y: ROW_Y, size: 7, maxW: 60 };
const ROW_NET: Slot = { x: 457, y: ROW_Y, size: 7, maxW: 60 };
const ROW_VOLUME: Slot = { x: 532, y: ROW_Y, size: 7, maxW: 30 };

/** Place and date of issue value (underline 410→570 @49, label @303,58.5). */
const PLACE_DATE_ISSUE: Slot = { x: 410, y: 52, size: 7, maxW: 155 };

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
 * (`isFormat135PinDemoGlyph`), so no white wipe is needed — wiping could nick rules.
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

function parseWeight(raw: string): number | null {
  const cleaned = printable(raw).replace(/\s*kgs?\s*$/i, '').replace(/,/g, '').trim();
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

/** Pin cargo-row gross is "22700 KGS" (plain figure + unit). */
function formatCargoGross(raw: string): string {
  const num = parseWeight(raw);
  if (num === null) return printable(raw).replace(/\s*kgs?\s*$/i, '') ? `${printable(raw)} KGS` : '';
  return `${num} KGS`;
}

/** Pin container-row weight is "22,700.000" (3 decimals, no unit). */
function formatRowWeight(raw: string): string {
  const num = parseWeight(raw);
  if (num === null) return printable(raw);
  return num.toLocaleString('en-US', {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  });
}

/** Column header already says "(CBM)" — bare 3-decimal figure. */
function formatVolume(raw: string): string {
  const cleaned = printable(raw).replace(/,/g, '').replace(/\s*(cbm|m3)\s*$/i, '').trim();
  if (!cleaned) return '';
  const num = Number(cleaned);
  if (!Number.isFinite(num)) return printable(raw);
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

function resolveBl(data: OfficialFaceData, values?: Record<string, string> | null): string {
  return printable(values?.hblNo || data.hblNo || '');
}

/**
 * Restamp the B/L value after logo / section restroke (page-loop has `data` only).
 * BoundChrome only wipes this cell so the value is stamped exactly once.
 */
export function stampHblDraftFormat135BlValue(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values?: Record<string, string> | null,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat135Code(face.code) || !data.entityBound) return;
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  const hbl = resolveBl(data, values);
  if (hbl) put(page, fonts, FORMAT_135_BL_VALUE, hbl.slice(0, 40), true);
}

/**
 * Pin face glyphs that must NOT be painted from the face for FORMAT_135.
 *
 * Always (bound or not): the Fresa letterhead stack under the logo (MUMBAI--1111 /
 * INDIA / Phone / Email, size 10) and every pin DEMO VALUE (B/L, shipper, consignee,
 * routing, cargo row, container row, originals) — Fresa demo data is never copied; the
 * cell stays empty when there is no record.
 * Pin static labels (Shipper / Consignee / Notify Part 1 / Bill of Lading No. / Port
 * of … / Delivery Agent / Place and Date of Issue / Freight Details / Particulars…)
 * and the "Received by the Carrier…" legal are never matched here.
 */
export function isFormat135PinDemoGlyph(
  x: number,
  y: number,
  size: number,
  text: string,
): boolean {
  const t = String(text || '').trim();
  if (!t) return false;
  // Letterhead stack (size ~10) right of V 299.5, baselines 646→606.
  if (x >= 300 && size >= 9 && y >= 600 && y <= 650) return true;
  // B/L value (label "Bill of Lading No." @303 ends well before x 440).
  if (x >= 440 && y >= 796 && y <= 806) return true;
  // Shipper values (label @802.5 above, H 734.5 below).
  if (x < 298 && y >= 737 && y <= 795) return true;
  // Consignee values (label @726.5 above, H 654.5 below).
  if (x < 298 && y >= 657 && y <= 720) return true;
  // Notify values (label @645.5 size 8 stays — y <= 640 only).
  if (x < 298 && y >= 580 && y <= 640 && size <= 9) return true;
  // Routing value rows (labels @567.5 / @538.5 / @539.5 stay).
  if (y >= 551 && y <= 557) return true;
  if (y >= 521 && y <= 528) return true;
  // Cargo row @485.4 (header labels @510.5 / @499.7).
  if (y >= 482 && y <= 488) return true;
  // Container table row @413.4 (header labels @425.7).
  if (y >= 410 && y <= 416) return true;
  return false;
}

/**
 * FORMAT_135: every pin demo cell is dropped (see `isFormat135PinDemoGlyph`); live
 * values stamp only when the record is bound. Notify Part 1 is EMPTY on the pin —
 * live lines only; Delivery Agent is NEVER stamped (org chrome lives under the logo
 * only). No Printed By, no invented For/By signature.
 */
export function stampHblDraftFormat135BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat135Code(face.code)) return;

  // B/L cell: wipe only here, value is stamped once by `stampHblDraftFormat135BlValue`.
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);

  if (!data.entityBound) return;

  putLines(page, fonts, SHIPPER, data.shipperLines || [], SHIPPER_FLOOR);
  putLines(page, fonts, CONSIGNEE, data.consigneeLines || [], CONSIGNEE_FLOOR);
  putLines(page, fonts, NOTIFY, data.notifyLines || [], NOTIFY_FLOOR);

  const receipt = printable(data.placeOfReceipt || values.placeOfReceipt || '');
  if (receipt) put(page, fonts, PLACE_RECEIPT, receipt.slice(0, 48));

  const pol = printable(
    data.portOfLoading ||
      values.portOfLoading ||
      data.departure ||
      values.departure ||
      values.pol ||
      '',
  );
  if (pol) put(page, fonts, PORT_LOADING, pol.slice(0, 48));

  const pod = printable(
    data.portOfDischarge ||
      values.portOfDischarge ||
      data.destination ||
      values.destination ||
      values.pod ||
      '',
  );
  if (pod) put(page, fonts, PORT_DISCHARGE, pod.slice(0, 48));

  // Vessel / Voy No. are separate (empty on the pin) cells: "vessel / voyage" splits.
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
  if (vesselRaw) {
    const slash = vesselRaw.indexOf('/');
    const vessel = printable(slash >= 0 ? vesselRaw.slice(0, slash) : vesselRaw);
    const voyage = printable(slash >= 0 ? vesselRaw.slice(slash + 1) : '');
    if (vessel) put(page, fonts, VESSEL, vessel.slice(0, 40));
    if (voyage) put(page, fonts, VOY, voyage.slice(0, 20));
  }

  const delivery = printable(data.placeOfDelivery || values.placeOfDelivery || '');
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

  // Cargo row: Marks / Container | Pkgs | Description | Gross | Measurement.
  const containerJoined = printable(values.containerNo || data.containerNo || '');
  const sealSplit = containerJoined.match(/^(.*?)\s*\/\s*SEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const containerRaw = printable(sealSplit ? sealSplit[1] : containerJoined);
  const seal = printable(
    values.sealNo || (data as { sealNo?: string }).sealNo || (sealSplit ? sealSplit[2] : ''),
  );
  const marks = printable(values.marks || data.marks || '');
  const col1: string[] = [];
  if (marks) col1.push(...wrapWords(fonts.latin, marks, CARGO_MARKS.size, CARGO_MARKS.maxW));
  putLines(page, fonts, CARGO_MARKS, col1, CARGO_FLOOR, CARGO_STEP);

  const pieces = printable(values.pieces || data.pieces || '');
  const packages = pieces ? formatPackages(pieces).slice(0, 24) : '';
  if (packages) put(page, fonts, CARGO_PACKAGES, packages);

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
    const wrapped = wrapWords(
      fonts.latin,
      commodity.slice(0, 400),
      CARGO_DESCRIPTION.size,
      CARGO_DESCRIPTION.maxW,
    );
    putLines(page, fonts, CARGO_DESCRIPTION, wrapped, CARGO_FLOOR, CARGO_STEP);
  }

  const grossRaw = printable(values.grossWeight || data.grossWeight || '');
  const gross = formatCargoGross(grossRaw);
  if (gross) put(page, fonts, CARGO_GROSS, gross.slice(0, 24));

  const volume = formatVolume(
    values.measurement || (data as { measurement?: string }).measurement || '',
  );
  if (volume) put(page, fonts, CARGO_MEASUREMENT, volume.slice(0, 16));

  // Container table row: Container No./Type | Seal | Pcs | Gr.Wt | Net.Wt | Volume.
  if (containerRaw) put(page, fonts, ROW_CONTAINER, containerRaw.slice(0, 48));
  if (seal) put(page, fonts, ROW_SEAL, seal.slice(0, 24));
  if (packages) put(page, fonts, ROW_PIECES, packages);
  if (grossRaw) put(page, fonts, ROW_GROSS, formatRowWeight(grossRaw).slice(0, 16));
  const netRaw = printable(
    values.netWeight || (data as { netWeight?: string }).netWeight || '',
  );
  if (netRaw) put(page, fonts, ROW_NET, formatRowWeight(netRaw).slice(0, 16));
  if (volume) put(page, fonts, ROW_VOLUME, volume.slice(0, 10));

  // Place and date of issue (underline 410→570 @49).
  const issuePlace = printable(values.executedAt || data.executedAt || '');
  const issueDate = printable(
    values.dateOfIssue || values.issueDate || data.executedOn || values.executedOn || '',
  );
  const issue = [issuePlace, issueDate].filter(Boolean).join(' ');
  if (issue) put(page, fonts, PLACE_DATE_ISSUE, issue.slice(0, 48));
}
