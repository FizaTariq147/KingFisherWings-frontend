import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat145Code } from './hblDraftFormat145.types';
import { isFormat145LegalGlyph } from './stampHblDraftFormat145Legal';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };
type Slot = { x: number; y: number; size: number; maxW: number };

const INK = rgb(0, 0, 0);

/** Bill of Lading No. value (pin PLMAAJEA… @402,790.3 size 10; label @303 stays). */
export const FORMAT_145_BL_VALUE: Slot = { x: 402, y: 790.3, size: 10, maxW: 165 };
const BL_WIPE = { x: 398, y: 786, width: 170, height: 12 };

/** Party values (pin 8pt @23/24). Floors H 724.5 / H 642.5 / H 560.5. */
const PARTY_STEP = 10.7;
const SHIPPER: Slot = { x: 23, y: 781.5, size: 8, maxW: 270 };
const CONSIGNEE: Slot = { x: 24, y: 704.5, size: 8, maxW: 270 };
const NOTIFY: Slot = { x: 23, y: 622.5, size: 8, maxW: 270 };
const SHIPPER_FLOOR = 728;
const CONSIGNEE_FLOOR = 648;
const NOTIFY_FLOOR = 565;

/** AGENT DETAILS cell (label @304,645.5 stays; H 656.5 .. H 560.5). */
const AGENT_ORG: Slot = { x: 304, y: 633.5, size: 8, maxW: 260 };
const AGENT_HUB: Slot = { x: 304, y: 622.7, size: 8, maxW: 260 };
const AGENT_CONTACT: Slot = { x: 304, y: 612, size: 8, maxW: 260 };
const AGENT_WIPE = { x: 301, y: 608, width: 273, height: 32 };

/**
 * Routing: Place Receipt empty; POL @164,537.5; Payable @303,538.5;
 * Vessel @22,511.5; POD @164,510.4; Place Delivery empty; Originals @452,510.4.
 */
const PLACE_RECEIPT: Slot = { x: 22, y: 537.5, size: 8, maxW: 135 };
const POL: Slot = { x: 164, y: 537.5, size: 8, maxW: 130 };
const PAYABLE: Slot = { x: 303, y: 538.5, size: 8, maxW: 140 };
const VESSEL: Slot = { x: 22, y: 511.5, size: 7, maxW: 135 };
const POD: Slot = { x: 164, y: 510.4, size: 8, maxW: 130 };
const PLACE_DELIVERY: Slot = { x: 303, y: 510.4, size: 8, maxW: 140 };
const ORIGINALS: Slot = { x: 452, y: 510.4, size: 8, maxW: 115 };

/** Cargo (below H 486.5). Headers @496.4 stay. */
const CARGO_STEP = 10.7;
const CONTAINER: Slot = { x: 22, y: 477.4, size: 8, maxW: 100 };
const CONTAINER_FLOOR = 300;
const MARKS: Slot = { x: 129, y: 477.4, size: 8, maxW: 80 };
const DESCRIPTION: Slot = { x: 215, y: 477.4, size: 8, maxW: 230 };
const DESCRIPTION_FLOOR = 300;
const GROSS: Slot = { x: 466.7, y: 477.4, size: 8, maxW: 40 };
const MEASUREMENT: Slot = { x: 528.6, y: 477.4, size: 8, maxW: 42 };

/** Place and date of issue value (label @301,71.5 stays). By: stays empty (no org). */
const ISSUE_DATE: Slot = { x: 402, y: 71.5, size: 8, maxW: 160 };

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
  while (draw.length > 1 && font.widthOfTextAtSize(draw, size) > maxW) draw = draw.slice(0, -1);
  return draw;
}

function put(page: PDFPage, fonts: FaceFonts, slot: Slot, text: string): void {
  const cleaned = printable(text).slice(0, 120);
  if (!cleaned) return;
  const font = fonts.latin;
  const size = fitSize(font, cleaned, slot.size, slot.maxW);
  const draw = fitText(font, cleaned, size, slot.maxW);
  page.drawText(draw, { x: slot.x, y: slot.y, size, font, color: INK });
}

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
    put(page, fonts, { ...slot, y }, line.slice(0, 100));
    y -= step;
  }
}

function wrapWords(font: PDFFont, text: string, size: number, maxW: number): string[] {
  const out: string[] = [];
  let line = '';
  for (const word of text.split(' ').filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (!line || font.widthOfTextAtSize(next, size) <= maxW) line = next;
    else {
      out.push(line);
      line = word;
    }
  }
  if (line) out.push(line);
  return out;
}

function parseNumber(raw: string): number | null {
  const cleaned = printable(raw)
    .replace(/\s*(kgs?|cbm|m3|packages?|pkgs?)\s*$/i, '')
    .replace(/,/g, '')
    .trim();
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function formatWeight(raw: string): string {
  const num = parseNumber(raw);
  if (num === null) return printable(raw);
  return `${Math.round(num)} KGS`;
}

function formatCbm(raw: string): string {
  const num = parseNumber(raw);
  if (num === null) return printable(raw);
  return `${num.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 })} CBM`;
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

function formatOriginals(raw: string): string {
  const cleaned = printable(raw);
  if (!cleaned) return '';
  if (/\(\s*[A-Z]+\s*\)/i.test(cleaned)) return cleaned.slice(0, 20);
  const num = Number(cleaned.replace(/[^\d]/g, ''));
  if (!Number.isFinite(num) || num < 0) return cleaned.slice(0, 20);
  const word = NUMBER_WORDS[num];
  return word ? `${num} (${word})` : String(num);
}

function resolveFreightTerms(
  values: Record<string, string> | null | undefined,
  data: OfficialFaceData,
): 'PREPAID' | 'COLLECT' | '' {
  const raw = printable(
    values?.prepaidMark ||
      (data as { prepaidMark?: string }).prepaidMark ||
      values?.incoterm ||
      (data as { incoterm?: string }).incoterm ||
      values?.freightTerms ||
      '',
  );
  if (/COLLECT/i.test(raw)) return 'COLLECT';
  if (/PREPAID/i.test(raw)) return 'PREPAID';
  return '';
}

function resolveBl(data: OfficialFaceData, values?: Record<string, string> | null): string {
  return printable(values?.hblNo || data.hblNo || '');
}

function orgName(data: OfficialFaceData): string {
  const name = printable(data.companyName || '');
  return name && !/fresa/i.test(name) ? name : '';
}

function splitContainer(raw: string): { number: string; type: string } {
  const cleaned = printable(raw);
  const m = cleaned.match(/\b([A-Z]{4}\d{7})\b\s*[-–,/]?\s*(.*)$/i);
  if (!m) return { number: cleaned, type: '' };
  return { number: m[1].toUpperCase(), type: printable(m[2]).replace(/^[-–/,\s]+/, '') };
}

export function stampHblDraftFormat145BlValue(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values?: Record<string, string> | null,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat145Code(face.code) || !data.entityBound) return;
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  const bl = resolveBl(data, values);
  if (bl) put(page, fonts, FORMAT_145_BL_VALUE, bl.slice(0, 40));
}

/**
 * Pin face glyphs that must NOT be painted for FORMAT_145.
 * Kept: BILL OF LADING / DRAFT / NOT NEGOTIABLE, party labels, Bill of Lading No.:,
 * AGENT DETAILS, routing/cargo headers, NOTE / LAW / Excess / RECEIVED legal,
 * Place and date of issue, Signature on behalf of the carrier:, By:.
 */
export function isFormat145PinDemoGlyph(
  x: number,
  y: number,
  size: number,
  text: string,
): boolean {
  const t = String(text || '').trim();
  if (!t) return false;
  if (isFormat145LegalGlyph(x, y, size)) return false;
  // AGENT DETAILS values (label @645.5 stays).
  if (x >= 300 && y >= 605 && y <= 640) return true;
  // BL value (label @303 stays).
  if (x >= 395 && y >= 786 && y <= 795) return true;
  // Shipper values (label @792.5 stays).
  if (x < 298 && y >= 730 && y <= 790) return true;
  // Consignee values (label @715.5 stays).
  if (x < 298 && y >= 670 && y <= 710) return true;
  // Notify values (label @633.5 stays).
  if (x < 298 && y >= 570 && y <= 630) return true;
  // Routing row 1 values @537–538 (labels @551.5 stay).
  if (y >= 533 && y <= 543) return true;
  // Routing row 2 values @510–512 (labels @523.5 stay).
  if (y >= 507 && y <= 516) return true;
  // Cargo values (headers @496.4 stay).
  if (y >= 420 && y <= 485) return true;
  // Issue date value @402,71.5 (label @301 stays).
  if (x >= 390 && y >= 68 && y <= 76) return true;
  return false;
}

/**
 * FORMAT_145: pin demo dropped; live when bound. Place of Receipt / Delivery empty on pin —
 * distinct values only. Org in AGENT DETAILS only (By: stays blank). No Printed By. DRAFT kept.
 */
export function stampHblDraftFormat145BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat145Code(face.code)) return;

  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  wipe(page, AGENT_WIPE.x, AGENT_WIPE.y, AGENT_WIPE.width, AGENT_WIPE.height, frame);

  if (!data.entityBound) return;

  putLines(page, fonts, SHIPPER, data.shipperLines || [], SHIPPER_FLOOR);
  putLines(page, fonts, CONSIGNEE, data.consigneeLines || [], CONSIGNEE_FLOOR);
  putLines(page, fonts, NOTIFY, data.notifyLines || [], NOTIFY_FLOOR);

  const org = orgName(data);
  if (org) {
    put(page, fonts, AGENT_ORG, org.slice(0, 60));
    const hub = printable((data.companyAddress || '').split(/[,\n]/)[0] || '');
    if (hub) put(page, fonts, AGENT_HUB, hub.slice(0, 56));
    const contact = [
      data.companyPhone ? `TEL: ${printable(String(data.companyPhone)).slice(0, 32)}` : '',
      data.companyEmail ? `EMAIL: ${printable(String(data.companyEmail)).slice(0, 48)}` : '',
    ]
      .filter(Boolean)
      .join(' ');
    if (contact) put(page, fonts, AGENT_CONTACT, contact);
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

  const receipt = printable(data.placeOfReceipt || values.placeOfReceipt || '');
  if (receipt && receipt !== pol) put(page, fonts, PLACE_RECEIPT, receipt.slice(0, 48));
  const delivery = printable(data.placeOfDelivery || values.placeOfDelivery || '');
  if (delivery && delivery !== pod) put(page, fonts, PLACE_DELIVERY, delivery.slice(0, 48));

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

  const containerJoined = printable(values.containerNo || data.containerNo || '');
  const sealSplit = containerJoined.match(/^(.*?)\s*\/\s*SEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const containerRaw = printable(sealSplit ? sealSplit[1] : containerJoined);
  const seal = printable(
    values.sealNo || (data as { sealNo?: string }).sealNo || (sealSplit ? sealSplit[2] : ''),
  );
  const { number: containerNo, type: containerType } = splitContainer(containerRaw);
  const pieces = printable(values.pieces || data.pieces || '');
  const grossRaw = values.grossWeight || data.grossWeight || '';
  const measurementRaw =
    values.measurement ||
    values.chargeableWeight ||
    (data as { measurement?: string }).measurement ||
    data.chargeableWeight ||
    '';

  const containerLines: string[] = [];
  if (containerNo) containerLines.push([containerNo, seal].filter(Boolean).join(' / '));
  if (containerType) {
    const pkgBit = pieces ? `${pieces} PACKAGES` : '';
    containerLines.push(`/ ${containerType}${pkgBit ? ` / ${pkgBit}` : ''} /`);
  }
  const gNum = parseNumber(grossRaw);
  const mNum = parseNumber(measurementRaw);
  if (gNum !== null || mNum !== null) {
    containerLines.push(
      [
        gNum !== null
          ? `${gNum.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 })} KGS`
          : '',
        mNum !== null ? `${Math.round(mNum)} M3` : '',
      ]
        .filter(Boolean)
        .join(' / '),
    );
  }
  putLines(page, fonts, CONTAINER, containerLines, CONTAINER_FLOOR, CARGO_STEP);

  const marks = printable(values.marks || data.marks || '');
  if (marks && marks.toLowerCase() !== containerRaw.toLowerCase()) {
    put(page, fonts, MARKS, marks.slice(0, 40));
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
  const descLines: string[] = [];
  if (containerType) {
    descLines.push(`1X${containerType} CONTAINER STC:-`);
  }
  if (commodity) {
    const stc = /^STC\s*:/i.test(commodity) ? commodity : `STC: ${commodity}`;
    descLines.push(...wrapWords(fonts.latin, stc.slice(0, 240), DESCRIPTION.size, DESCRIPTION.maxW));
  }
  const terms = resolveFreightTerms(values, data);
  if (terms) descLines.push(`FREIGHT ${terms}`);
  const termsNote = printable(
    values.freightTermsNote || (data as { freightTermsNote?: string }).freightTermsNote || '',
  );
  if (termsNote) descLines.push(termsNote.slice(0, 80));
  putLines(page, fonts, DESCRIPTION, descLines, DESCRIPTION_FLOOR, CARGO_STEP);

  const gross = formatWeight(grossRaw);
  if (gross) put(page, fonts, GROSS, gross.slice(0, 16));
  const measurement = formatCbm(measurementRaw);
  if (measurement) put(page, fonts, MEASUREMENT, measurement.slice(0, 16));

  const issueDate = printable(
    values.dateOfIssue || values.issueDate || data.executedOn || values.executedOn || '',
  );
  if (issueDate) put(page, fonts, ISSUE_DATE, issueDate.slice(0, 32));
}
