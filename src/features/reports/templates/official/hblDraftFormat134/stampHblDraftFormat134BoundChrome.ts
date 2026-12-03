import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat134Code } from './hblDraftFormat134.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };
type Slot = { x: number; y: number; size: number; maxW: number };

/** Pin strokes and text are pure black. */
const INK = rgb(0, 0, 0);

/**
 * B/L value (pin NSAJED… @359,789.4 size 9 bold; label "B/L Number" @302 ends ~350).
 * Sits between the title floor (H 800.5) and the party floor — right of V 299.5.
 */
export const FORMAT_134_BL_VALUE: Slot = { x: 359, y: 789.4, size: 9, maxW: 210 };
const BL_WIPE = { x: 357, y: 786, width: 214, height: 12.5 };

/** Party value cells (pin 7pt @22, ~9.4pt leading) — left of V 299.5. */
const SHIPPER: Slot = { x: 22, y: 780.5, size: 7, maxW: 272 };
const CONSIGNEE: Slot = { x: 22, y: 699.5, size: 7, maxW: 272 };
/** Pin Notify cell is empty; first value row sits 11pt under its label @627.5. */
const NOTIFY: Slot = { x: 22, y: 616.5, size: 7, maxW: 272 };
const PARTY_STEP = 9.4;
/** Lowest allowed baseline per party (cell floors H 719.5 / H 635.5 / H 555.5). */
const SHIPPER_FLOOR = 722;
const CONSIGNEE_FLOOR = 638;
const NOTIFY_FLOOR = 559;

/** Routing value rows (pin @536.5 / @513.5 / @490.5, size 7). */
const PLACE_ACCEPTANCE: Slot = { x: 22, y: 536.5, size: 7, maxW: 134 };
const PRE_CARRIAGE: Slot = { x: 162, y: 536.5, size: 7, maxW: 134 };
const PORT_LOADING: Slot = { x: 22, y: 513.5, size: 7, maxW: 134 };
const PORT_DISCHARGE: Slot = { x: 162, y: 513.5, size: 7, maxW: 134 };
const VESSEL: Slot = { x: 22, y: 490.5, size: 7, maxW: 134 };
const PLACE_DELIVERY: Slot = { x: 162, y: 490.5, size: 7, maxW: 134 };
const PAYABLE_AT: Slot = { x: 302, y: 490.5, size: 7, maxW: 134 };
const ORIGINALS: Slot = { x: 440, y: 490.5, size: 7, maxW: 132 };

/** Cargo row (pin @456.5 → 447.1 wrap, size 7). */
const CARGO_Y = 456.5;
const CARGO_STEP = 9.4;
/** Stay above the cargo / legal floor H 174.5. */
const CARGO_FLOOR = 180;
const CARGO_CONTAINER: Slot = { x: 23, y: CARGO_Y, size: 7, maxW: 76 };
const CARGO_PACKAGES: Slot = { x: 121.8, y: CARGO_Y, size: 7, maxW: 66 };
const CARGO_DESCRIPTION: Slot = { x: 192, y: CARGO_Y, size: 7, maxW: 234 };
const CARGO_GROSS: Slot = { x: 438.6, y: CARGO_Y, size: 7, maxW: 60 };
const CARGO_VOLUME: Slot = { x: 506, y: CARGO_Y, size: 7, maxW: 66 };

/** Place and date of issue value (pin MUMBAI @374,100.6 size 6, underline 368→497 @98.5). */
const PLACE_DATE_ISSUE: Slot = { x: 374, y: 100.6, size: 6, maxW: 120 };
/** Pin "By" label @303,71.6 size 6 (the generic ocean rule drops the face glyph — restamped). */
const BY_LABEL: Slot = { x: 303, y: 71.6, size: 6, maxW: 10 };
/** Org name sits right of the "By" label on the signature line (underline 318→458 @64.5). */
const BY_ORG: Slot = { x: 315, y: 71.6, size: 7, maxW: 140 };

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
 * (`isFormat134PinDemoGlyph`), so no white wipe is needed — wiping could nick rules.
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

/** Multi-line party cell, clipped above `floorY` so it never crosses the cell floor. */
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

/** Pin gross is "22,700.000 KGS" (3 decimals + unit). */
function formatGrossKg(raw: string): string {
  const cleaned = printable(raw).replace(/\s*kgs?\s*$/i, '').replace(/,/g, '').trim();
  if (!cleaned) return '';
  const num = Number(cleaned);
  if (!Number.isFinite(num)) return `${cleaned} KGS`;
  return `${num.toLocaleString('en-US', {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  })} KGS`;
}

/** Column header already says "Vol.(CBM)" — bare 3-decimal figure. */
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

/** Org name for the By line — never Fresa identity. */
function orgName(data: OfficialFaceData): string {
  const name = printable(data.companyName || '');
  return name && !/fresa/i.test(name) ? name : '';
}

function resolveBl(data: OfficialFaceData, values?: Record<string, string> | null): string {
  return printable(values?.hblNo || data.hblNo || '');
}

/**
 * Restamp the B/L value after logo / section restroke (page-loop has `data` only).
 * BoundChrome only wipes this cell so the value is stamped exactly once.
 */
export function stampHblDraftFormat134BlValue(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values?: Record<string, string> | null,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat134Code(face.code) || !data.entityBound) return;
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  const hbl = resolveBl(data, values);
  if (hbl) put(page, fonts, FORMAT_134_BL_VALUE, hbl.slice(0, 40), true);
}

/**
 * Pin face glyphs that must NOT be painted from the face for FORMAT_134.
 *
 * Always (bound or not): the Fresa letterhead stack under the logo (Head Office /
 * Unit No. / Singapore / Tel.No. … info@esseshipping.com, size 10) and every pin DEMO
 * VALUE (B/L, shipper, consignee, routing, cargo row, originals, place of issue) —
 * Fresa demo data is never copied; the cell stays empty when there is no record.
 * Pin static labels (Shipper / Consignee / Notify / Place Of Acceptance / … / By /
 * Signed as Agents / Place and date of issue / To Obtain Delivery Contact :), the red
 * title, the RECEIVED legal and LAW AND JURISDICTION are never matched here.
 */
export function isFormat134PinDemoGlyph(
  x: number,
  y: number,
  size: number,
  text: string,
): boolean {
  const t = String(text || '').trim();
  if (!t) return false;
  // Letterhead stack (size 10) right of V 299.5, baselines 686→646.
  if (x >= 300 && size >= 9.5 && y >= 640 && y <= 692) return true;
  // B/L value (label "B/L Number" ends x≈350).
  if (x >= 355 && size >= 8.5 && y >= 785 && y <= 794) return true;
  // Shipper value rows (label @791.5 above, H 719.5 below).
  if (x < 298 && y >= 722 && y <= 786) return true;
  // Consignee value rows (label @710.5 above, H 635.5 below).
  if (x < 298 && y >= 638 && y <= 706) return true;
  // Routing value rows @536.5 / @513.5 / @490.5 (labels @547.5 / @524.5 / @501.5).
  if (y >= 533.5 && y <= 540) return true;
  if (y >= 510.5 && y <= 517) return true;
  if (y >= 487.5 && y <= 494) return true;
  // Cargo row @456.5 / @447.1 (header labels @476.9 / @472.2 / @467.5).
  if (y >= 444 && y <= 461) return true;
  // Place of issue value (MUMBAI @374,100.6; label ends ≈364).
  if (x >= 370 && size <= 6.5 && y >= 98 && y <= 104) return true;
  return false;
}

/**
 * FORMAT_134: every pin demo cell is dropped (see `isFormat134PinDemoGlyph`); live
 * values stamp only when the record is bound. "To Obtain Delivery Contact :" and
 * Notify are EMPTY on the pin — Notify takes live lines only, the delivery agent is
 * never invented (org chrome lives under the logo only). No Printed By.
 */
export function stampHblDraftFormat134BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat134Code(face.code)) return;

  // B/L cell: wipe only here, value is stamped once by `stampHblDraftFormat134BlValue`.
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);

  // "Signed as Agents of the Carrier" → "By" label always (never an invented signer).
  put(page, fonts, BY_LABEL, 'By');

  if (!data.entityBound) {
    // Pin Ocean Vessel / Voyage cell shows the bare "/" separator — keep it.
    put(page, fonts, VESSEL, '/');
    return;
  }

  putLines(page, fonts, SHIPPER, data.shipperLines || [], SHIPPER_FLOOR);
  putLines(page, fonts, CONSIGNEE, data.consigneeLines || [], CONSIGNEE_FLOOR);
  putLines(page, fonts, NOTIFY, data.notifyLines || [], NOTIFY_FLOOR);

  const receipt = printable(data.placeOfReceipt || values.placeOfReceipt || '');
  if (receipt) put(page, fonts, PLACE_ACCEPTANCE, receipt.slice(0, 48));
  const preCarriage = printable(data.preCarriage || values.preCarriage || '');
  if (preCarriage) put(page, fonts, PRE_CARRIAGE, preCarriage.slice(0, 48));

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

  // Ocean Vessel / Voyage: "vessel / voyage" (pin shows "/" when the record has none).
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
  put(page, fonts, VESSEL, vesselRaw || '/');

  const delivery = printable(data.placeOfDelivery || values.placeOfDelivery || '');
  if (delivery) put(page, fonts, PLACE_DELIVERY, delivery.slice(0, 48));

  // Payable at: explicit only, else derived from the record's own freight terms
  // (COLLECT → place of delivery / POD, PREPAID → place of receipt / POL).
  const terms = printable(values.prepaidMark || data.prepaidMark || '');
  const payableExplicit = printable(
    values.freightPayableAt || (data as { freightPayableAt?: string }).freightPayableAt || '',
  );
  const payableDerived = /collect/i.test(terms)
    ? delivery || pod
    : /prepaid/i.test(terms)
      ? receipt || pol
      : '';
  const payable = payableExplicit || payableDerived;
  if (payable) put(page, fonts, PAYABLE_AT, payable.slice(0, 40));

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

  // Cargo row: Contr No / Seal No + Marks | Pkgs | Description | Gross | Vol.
  const containerJoined = printable(values.containerNo || data.containerNo || '');
  const sealSplit = containerJoined.match(/^(.*?)\s*\/\s*SEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const containerRaw = printable(sealSplit ? sealSplit[1] : containerJoined);
  const seal = printable(
    values.sealNo || (data as { sealNo?: string }).sealNo || (sealSplit ? sealSplit[2] : ''),
  );
  const marks = printable(values.marks || data.marks || '');
  const col1: string[] = [];
  if (containerRaw) {
    col1.push(...wrapWords(fonts.latin, containerRaw, CARGO_CONTAINER.size, CARGO_CONTAINER.maxW));
  }
  if (seal) col1.push(`SEAL: ${seal}`);
  if (marks && marks.toLowerCase() !== containerRaw.toLowerCase()) col1.push(marks);
  putLines(page, fonts, CARGO_CONTAINER, col1, CARGO_FLOOR, CARGO_STEP);

  const pieces = printable(values.pieces || data.pieces || '');
  if (pieces) put(page, fonts, CARGO_PACKAGES, formatPackages(pieces).slice(0, 24));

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

  const gross = formatGrossKg(values.grossWeight || data.grossWeight || '');
  if (gross) put(page, fonts, CARGO_GROSS, gross.slice(0, 24));

  const volume = formatVolume(
    values.measurement || (data as { measurement?: string }).measurement || '',
  );
  if (volume) put(page, fonts, CARGO_VOLUME, volume.slice(0, 16));

  // Place and date of issue (pin "MUMBAI" city only).
  const issuePlace = printable(values.executedAt || data.executedAt || '');
  const issueDate = printable(
    values.dateOfIssue || values.issueDate || data.executedOn || values.executedOn || '',
  );
  const issue = [issuePlace, issueDate].filter(Boolean).join(' ');
  if (issue) put(page, fonts, PLACE_DATE_ISSUE, issue.slice(0, 48));

  // Signed as Agents of the Carrier — org name on the "By" line.
  const org = orgName(data);
  if (org) put(page, fonts, BY_ORG, org, true);
}
