import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat141Code } from './hblDraftFormat141.types';
import { isFormat141LegalGlyph } from './stampHblDraftFormat141Legal';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };
type Slot = { x: number; y: number; size: number; maxW: number };

/** Pin strokes and text are pure black. */
const INK = rgb(0, 0, 0);

/**
 * Bill of Lading No. value (pin NSAJED… @372,798.7 size 7). The label "Bill of Lading No." @303
 * and the CREATED chip @537.6 stay as pin glyphs.
 */
export const FORMAT_141_BL_VALUE: Slot = { x: 372, y: 798.7, size: 7, maxW: 160 };
const BL_WIPE = { x: 370, y: 796.5, width: 162, height: 10 };

/** Party value cells (pin 7pt @23). Notify / Agent at Destination are EMPTY on the pin. */
const PARTY_STEP = 9.35;
const SHIPPER: Slot = { x: 23, y: 784.5, size: 7, maxW: 270 };
const CONSIGNEE: Slot = { x: 23, y: 703.5, size: 7, maxW: 270 };
const NOTIFY: Slot = { x: 23, y: 628, size: 7, maxW: 270 };
const SHIPPER_FLOOR = 728;
const CONSIGNEE_FLOOR = 655;
const NOTIFY_FLOOR = 580;

/** Routing row 1 (pin @555.5). */
const TYPE: Slot = { x: 23, y: 555.5, size: 7, maxW: 60 };
const PRE_CARRIAGE: Slot = { x: 92, y: 555.5, size: 7, maxW: 60 };
const PLACE_RECEIPT: Slot = { x: 156, y: 555.5, size: 7, maxW: 140 };
const FREIGHT_TERMS: Slot = { x: 303, y: 555.5, size: 7, maxW: 75 };
const PAYABLE: Slot = { x: 384, y: 555.5, size: 7, maxW: 100 };
const ORIGINALS: Slot = { x: 493, y: 555.5, size: 7, maxW: 75 };

/** Routing row 2 (pin @519.5 / @518.5). */
const VESSEL: Slot = { x: 23, y: 519.5, size: 7, maxW: 95 };
const VOY: Slot = { x: 125, y: 518.5, size: 7, maxW: 60 };
const POL: Slot = { x: 195, y: 518.5, size: 7, maxW: 125 };
const POD: Slot = { x: 331, y: 518.5, size: 7, maxW: 110 };
const FINAL_DELIVERY: Slot = { x: 453, y: 518.5, size: 7, maxW: 115 };

/** Cargo body (pin @459.5, below H 468.5, above H 180). */
const CARGO_STEP = 9.35;
const CARGO_FLOOR = 185;
const MARKS: Slot = { x: 25, y: 459.5, size: 7, maxW: 75 };
const PACKAGES: Slot = { x: 105, y: 459.5, size: 7, maxW: 65 };
const DESCRIPTION: Slot = { x: 174, y: 459.5, size: 7, maxW: 255 };
const GROSS: Slot = { x: 443.3, y: 459.5, size: 7, maxW: 80 };
const MEASUREMENT: Slot = { x: 530, y: 459.5, size: 7, maxW: 40 };

/** Totals line (pin @132,172.5) and Place and Date of Issue value (pin MUMBAI @22,138.5). */
const TOTAL_CONTAINERS: Slot = { x: 132, y: 172.5, size: 7, maxW: 150 };
const PLACE_ISSUE: Slot = { x: 22, y: 138.5, size: 7, maxW: 100 };

/** Signature org: "For" label @26,111.2 stays; org @44,110.8. "By" @24 stays; org @37,58.2. */
export const FORMAT_141_FOR_ORG: Slot = { x: 44, y: 110.8, size: 8, maxW: 170 };
export const FORMAT_141_BY_ORG: Slot = { x: 37, y: 58.2, size: 8, maxW: 165 };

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
 * (`isFormat141PinDemoGlyph`), so no white wipe is needed — wiping could nick rules.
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

/** Pin style "3(THREE)" — no space before the bracket. */
function formatOriginals(raw: string): string {
  const cleaned = printable(raw);
  if (!cleaned) return '';
  const existing = cleaned.match(/^(\d+)\s*\(\s*([A-Z]+)\s*\)$/i);
  if (existing) return `${existing[1]}(${existing[2].toUpperCase()})`;
  const num = Number(cleaned.replace(/[^\d]/g, ''));
  if (!Number.isFinite(num) || num < 0) return cleaned.slice(0, 20);
  const word = NUMBER_WORDS[num];
  return word ? `${num}(${word})` : String(num);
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

/** Org name for the For / By lines — never Fresa. */
function orgName(data: OfficialFaceData): string {
  const name = printable(data.companyName || '');
  return name && !/fresa/i.test(name) ? name : '';
}

/** Split "ABCU9877666 - 20' DC" into the container number and the container type remainder. */
function splitContainer(raw: string): { number: string; type: string } {
  const cleaned = printable(raw);
  const m = cleaned.match(/\b([A-Z]{4}\d{7})\b\s*[-–,/]?\s*(.*)$/i);
  if (!m) return { number: cleaned, type: '' };
  return { number: m[1].toUpperCase(), type: printable(m[2]).replace(/^[-–/,\s]+/, '') };
}

/**
 * Restamp the Bill of Lading No. value after logo / section restroke (page-loop has `data`
 * only). BoundChrome only wipes the chip value cell so the value is stamped exactly once.
 * The label @303 and the CREATED chip @537.6 are pin glyphs and are never touched.
 */
export function stampHblDraftFormat141BlValue(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values?: Record<string, string> | null,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat141Code(face.code) || !data.entityBound) return;
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  const bl = resolveBl(data, values);
  if (bl) put(page, fonts, FORMAT_141_BL_VALUE, bl.slice(0, 40));
}

/**
 * Pin face glyphs that must NOT be painted from the face for FORMAT_141.
 *
 * Always (bound or not): every pin DEMO VALUE (BL, exporter, consignee, notify, routing, cargo,
 * totals, place of issue) and the "FRESA DEMO INDIA PVT LTD" For / By signature orgs — Fresa demo
 * data is never copied. Static labels, the CREATED chip, titles, Agent at Destination, the dense
 * legal, Signed on behalf, "(as agents only)", Shipped on Board Date and By Authorise Signatory
 * are never matched here.
 */
export function isFormat141PinDemoGlyph(
  x: number,
  y: number,
  size: number,
  text: string,
): boolean {
  const t = String(text || '').trim();
  if (!t) return false;
  // Dense legal is kept as-is.
  if (isFormat141LegalGlyph(x, y, size)) return false;
  // BL value (label @303 and CREATED @537.6 stay).
  if (x >= 370 && x < 530 && y >= 795 && y <= 802) return true;
  // Exporter values (label @800.5 stays).
  if (x < 298 && y >= 770 && y <= 790) return true;
  // Consignee values (label @716.5 stays).
  if (x < 298 && y >= 680 && y <= 710) return true;
  // Notify values if any (label @642.5 stays; pin cell is empty).
  if (x < 298 && y >= 580 && y <= 635) return true;
  // Routing row 1 values @555.5 (labels @569.5 stay).
  if (y >= 553 && y <= 558) return true;
  // Routing row 2 values @519.5 / 518.5 (labels @533.5 / 532.5 stay).
  if (y >= 516 && y <= 521) return true;
  // Cargo values @459.5 (headers @486.5 / @477.1 stay).
  if (y >= 456 && y <= 463) return true;
  // Total containers value @132,172.5 (label "Total No. of Containers" @24 stays).
  if (x >= 130 && x < 298 && y >= 170 && y <= 175) return true;
  // Place of issue value @22,138.5 (label @155.2 stays).
  if (x < 298 && y >= 136 && y <= 141) return true;
  // For FRESA… @44,110.8 ("For" @26 stays).
  if (x >= 40 && x < 298 && y >= 108 && y <= 114) return true;
  // By FRESA… @37,58.2 ("By" @24 and "(as agents only)" @205 stay).
  if (x >= 35 && x < 200 && y >= 56 && y <= 61) return true;
  // Invisible stray "By" run @149,121.7 in the measured face (not visible on the pin raster,
  // not in the pin text dump) — never painted.
  if (/^By$/i.test(t) && x >= 140 && x <= 160 && y >= 118 && y <= 125) return true;
  return false;
}

/**
 * FORMAT_141: every pin demo cell is dropped (see `isFormat141PinDemoGlyph`); live values stamp
 * only when the record is bound. Notify and Agent at Destination are EMPTY on the pin — explicit
 * live notify lines only; Agent at Destination is NEVER stamped (never invent an agent). No
 * Printed By. The org is stamped bold after "For" and "By" (labels stay as pin glyphs).
 */
export function stampHblDraftFormat141BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat141Code(face.code)) return;

  // BL chip value cell: wipe only here, value is stamped once by `stampHblDraftFormat141BlValue`.
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);

  if (!data.entityBound) return;

  putLines(page, fonts, SHIPPER, data.shipperLines || [], SHIPPER_FLOOR);
  putLines(page, fonts, CONSIGNEE, data.consigneeLines || [], CONSIGNEE_FLOOR);
  putLines(page, fonts, NOTIFY, data.notifyLines || [], NOTIFY_FLOOR);

  // Routing row 1.
  const containerJoined = printable(values.containerNo || data.containerNo || '');
  const sealSplit = containerJoined.match(/^(.*?)\s*\/\s*SEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const containerRaw = printable(sealSplit ? sealSplit[1] : containerJoined);
  const { number: containerNo, type: containerType } = splitContainer(containerRaw);

  const mode = resolveMode(values, data, containerRaw);
  if (mode) put(page, fonts, TYPE, mode.slice(0, 12));

  const preCarriage = printable(values.preCarriage || data.preCarriage || '');
  if (preCarriage) put(page, fonts, PRE_CARRIAGE, preCarriage.slice(0, 32));

  const receipt = printable(data.placeOfReceipt || values.placeOfReceipt || '');
  if (receipt) put(page, fonts, PLACE_RECEIPT, receipt.slice(0, 48));

  const terms = resolveFreightTerms(values, data);
  if (terms) put(page, fonts, FREIGHT_TERMS, terms);

  // Freight Payable at: explicit only (pin JEDDAH = demo; never derived from POD).
  const payable = printable(
    values.freightPayableAt || (data as { freightPayableAt?: string }).freightPayableAt || '',
  );
  if (payable) put(page, fonts, PAYABLE, payable.slice(0, 32));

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

  // Routing row 2: Ocean Vessel | Voyage No. | POL | POD | Place of Final Delivery.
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
    const vessel = slash >= 0 ? printable(vesselRaw.slice(0, slash)) : vesselRaw;
    const voyage = slash >= 0 ? printable(vesselRaw.slice(slash + 1)) : '';
    if (vessel) put(page, fonts, VESSEL, vessel.slice(0, 48));
    if (voyage) put(page, fonts, VOY, voyage.slice(0, 24));
  }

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
  if (delivery) put(page, fonts, FINAL_DELIVERY, delivery.slice(0, 48));

  // Cargo: marks (container, seal, marks) | packages | description | gross kgs | measurement.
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

  if (containerType) {
    put(page, fonts, PACKAGES, containerNo ? `1 X ${containerType}` : containerType);
  }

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
  const hasUnit = /\b(PACKAGES?|PKGS?|CTNS?|CARTONS?|PALLETS?|PCS|PIECES?)\b/i;
  let description = '';
  if (pieces && commodity) {
    description = `${pieces}${hasUnit.test(pieces) ? '' : ' PACKAGES'} OF ${commodity}`;
  } else if (pieces) {
    description = hasUnit.test(pieces) ? pieces : `${pieces} PACKAGES`;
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
  if (measurement) put(page, fonts, MEASUREMENT, measurement.slice(0, 12));

  // Total containers: "ONE(1X40' FLAT) CONTAINER ONLY" — only when a container is on the record.
  if (containerNo) {
    const count = Math.max(1, containerJoined.split(/[;,]/).filter(Boolean).length);
    const word = NUMBER_WORDS[count] || String(count);
    put(page, fonts, TOTAL_CONTAINERS, `${word}(${count}X${containerType}) CONTAINER ONLY`);
  }

  // Place and date of issue.
  const issuePlace = printable(values.executedAt || data.executedAt || '');
  const issueDate = printable(
    values.dateOfIssue || values.issueDate || data.executedOn || values.executedOn || '',
  );
  const issue = [issuePlace, issueDate].filter(Boolean).join(' ');
  if (issue) put(page, fonts, PLACE_ISSUE, issue.slice(0, 48));

  // Org after "For" and "By" (bold, never Fresa; labels stay as pin glyphs).
  const org = orgName(data);
  if (org) {
    put(page, fonts, FORMAT_141_FOR_ORG, org.slice(0, 60), true);
    put(page, fonts, FORMAT_141_BY_ORG, org.slice(0, 60), true);
  }
}
