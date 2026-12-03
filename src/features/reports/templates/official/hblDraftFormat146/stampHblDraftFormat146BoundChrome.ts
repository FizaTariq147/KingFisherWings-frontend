import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat146Code } from './hblDraftFormat146.types';
import { isFormat146LegalGlyph } from './stampHblDraftFormat146Legal';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };
type Slot = { x: number; y: number; size: number; maxW: number };

const INK = rgb(0, 0, 0);

/** BL number above the logo (pin PLMAAJEA… @420,800.4 size 9; no separate label). */
export const FORMAT_146_BL_VALUE: Slot = { x: 420, y: 800.4, size: 9, maxW: 150 };
const BL_WIPE = { x: 415, y: 796, width: 155, height: 12 };

/** Party values. Floors H 734.5 / H 663.5 / H 594.5. Label "Consigner" @811.5 stays. */
const PARTY_STEP = 10.7;
const SHIPPER: Slot = { x: 22, y: 797.5, size: 8, maxW: 270 };
const CONSIGNEE: Slot = { x: 22, y: 713.5, size: 8, maxW: 270 };
const NOTIFY: Slot = { x: 22, y: 643.5, size: 8, maxW: 270 };
const SHIPPER_FLOOR = 738;
const CONSIGNEE_FLOOR = 668;
const NOTIFY_FLOOR = 598;

/**
 * Mid-right agent stack under logo floor H 734.5 (next to Consigned to order of).
 * Bottom "For delivery of goods please apply to:" stays EMPTY on the pin — never invent.
 */
const AGENT_ORG: Slot = { x: 306, y: 713.5, size: 8, maxW: 260 };
const AGENT_HUB: Slot = { x: 306, y: 702.7, size: 8, maxW: 260 };
const AGENT_CONTACT: Slot = { x: 306, y: 692, size: 8, maxW: 260 };
const AGENT_WIPE = { x: 301, y: 688, width: 273, height: 32 };

/**
 * Routing. Pin fills Place of receipt (=POL) and Place of delivery (=POD).
 * Ocean vessel @22,545.5; POL @166,545.5; POD @22,518.5; Delivery @166,518.5; Receipt @166,572.5.
 */
const PLACE_RECEIPT: Slot = { x: 166, y: 572.5, size: 8, maxW: 125 };
const VESSEL: Slot = { x: 22, y: 545.5, size: 8, maxW: 135 };
const POL: Slot = { x: 166, y: 545.5, size: 8, maxW: 125 };
const POD: Slot = { x: 22, y: 518.5, size: 8, maxW: 135 };
const PLACE_DELIVERY: Slot = { x: 166, y: 518.5, size: 8, maxW: 125 };

/** Cargo body (below H 513.5). Headers @504.4 stay. */
const CARGO_STEP = 10.7;
const MARKS: Slot = { x: 22, y: 476.4, size: 8, maxW: 140 };
const MARKS_FLOOR = 300;
const PACKAGES: Slot = { x: 166, y: 476.4, size: 8, maxW: 130 };
const DESCRIPTION: Slot = { x: 166, y: 455, size: 8, maxW: 250 };
const DESCRIPTION_FLOOR = 300;
const GROSS: Slot = { x: 438.9, y: 465.7, size: 8, maxW: 70 };
const NET: Slot = { x: 438.9, y: 444.3, size: 8, maxW: 70 };
const MEASUREMENT: Slot = { x: 544.1, y: 476.4, size: 8, maxW: 30 };
const FREIGHT_TERMS: Slot = { x: 423, y: 392.2, size: 8, maxW: 140 };

/** Footer values. */
const PAYABLE: Slot = { x: 240, y: 134.4, size: 8, maxW: 120 };
const ISSUE: Slot = { x: 429.8, y: 134.4, size: 8, maxW: 130 };
const ORIGINALS: Slot = { x: 241, y: 104.5, size: 8, maxW: 80 };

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
  return `${num.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 })} KGS`;
}

function formatCbm(raw: string): string {
  const num = parseNumber(raw);
  if (num === null) return printable(raw);
  return `${Math.round(num)} CBM`;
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

export function stampHblDraftFormat146BlValue(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values?: Record<string, string> | null,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat146Code(face.code) || !data.entityBound) return;
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  const bl = resolveBl(data, values);
  if (bl) put(page, fonts, FORMAT_146_BL_VALUE, bl.slice(0, 40));
}

/**
 * Pin face glyphs that must NOT be painted for FORMAT_146.
 * Kept: Consigner / Consigned to order of / Notify address labels, Place of receipt /
 * Ocean vessel / Port labels, cargo headers + Said To Contain / Shipper(s) Load subheaders,
 * GRS WT: / NET WT: labels, declaration / FIATA legal, Freight amount / payable / ISSUE /
 * Stamp and signature / Cargo Insurance / Number of Original FBL's / For delivery labels.
 */
export function isFormat146PinDemoGlyph(
  x: number,
  y: number,
  size: number,
  text: string,
): boolean {
  const t = String(text || '').trim();
  if (!t) return false;
  if (isFormat146LegalGlyph(x, y, size)) return false;
  // Mid-right agent stack (under logo floor).
  if (x >= 300 && y >= 685 && y <= 720) return true;
  // BL value above logo.
  if (x >= 400 && y >= 795 && y <= 808) return true;
  // Consigner / shipper values (label @811.5 stays).
  if (x < 298 && y >= 755 && y <= 805) return true;
  // Consignee values (label @725.5 stays).
  if (x < 298 && y >= 685 && y <= 720) return true;
  // Notify values (label @655.5 stays).
  if (x < 298 && y >= 610 && y <= 650) return true;
  // Place of receipt value @572.5 (label @585.5 stays).
  if (y >= 568 && y <= 578) return true;
  // Vessel / POL values @545.5 (labels @558.5 stay).
  if (y >= 541 && y <= 550) return true;
  // POD / delivery values @518.5 (labels @531.5 stay).
  if (y >= 514 && y <= 523) return true;
  // Cargo values (headers @504.4 + subheaders @491.4 stay). Keep GRS WT: / NET WT: labels.
  if (/^GRS WT/i.test(t) || /^NET WT/i.test(t)) return false;
  if (y >= 390 && y <= 485) return true;
  // Payable / issue values @134.4 (labels @148.4 stay).
  if (y >= 130 && y <= 140 && x >= 230) return true;
  // Originals value @104.5 (label @118.5 stays).
  if (x >= 235 && x < 360 && y >= 100 && y <= 110) return true;
  return false;
}

/**
 * FORMAT_146 FIATA FBL: pin demo dropped; live when bound. Bottom delivery apply-to stays
 * EMPTY. Org only in mid-right agent cell under the logo. No Printed By. Stamp/signature empty.
 */
export function stampHblDraftFormat146BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat146Code(face.code)) return;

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

  // Pin fills Place of receipt / Place of delivery (same cities as POL/POD on the sample).
  const receipt = printable(data.placeOfReceipt || values.placeOfReceipt || pol);
  if (receipt) put(page, fonts, PLACE_RECEIPT, receipt.slice(0, 48));
  const delivery = printable(data.placeOfDelivery || values.placeOfDelivery || pod);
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

  const containerJoined = printable(values.containerNo || data.containerNo || '');
  const sealSplit = containerJoined.match(/^(.*?)\s*\/\s*SEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const containerRaw = printable(sealSplit ? sealSplit[1] : containerJoined);
  const seal = printable(
    values.sealNo || (data as { sealNo?: string }).sealNo || (sealSplit ? sealSplit[2] : ''),
  );
  const { number: containerNo, type: containerType } = splitContainer(containerRaw);
  const marks = printable(values.marks || data.marks || '');
  const marksLines: string[] = [];
  if (marks && marks.toLowerCase() !== containerRaw.toLowerCase()) marksLines.push(marks.slice(0, 40));
  if (containerNo) marksLines.push(`CONTAINER NO: ${containerNo}`);
  if (seal) {
    marksLines.push(`E Seal No: ${seal}`);
    marksLines.push(`Liner Seal No: ${seal}`);
  }
  putLines(page, fonts, MARKS, marksLines, MARKS_FLOOR, CARGO_STEP);

  const pieces = printable(values.pieces || data.pieces || '');
  const pkgLines: string[] = [];
  if (containerType) {
    pkgLines.push(`SAID TO CONTAIN ${containerType} Container-TOTAL Pallets`);
  }
  if (pieces) {
    pkgLines.push(
      /\b(PACKAGES?|PKGS?|PALLETS?)\b/i.test(pieces) ? pieces : `${pieces} PACKAGES`,
    );
  }
  putLines(page, fonts, PACKAGES, pkgLines, DESCRIPTION_FLOOR, CARGO_STEP);

  const commodity = printable(
    values.nature ||
      data.nature ||
      values.handling ||
      data.handling ||
      values.commodity ||
      (data as { commodity?: string }).commodity ||
      '',
  );
  const terms = resolveFreightTerms(values, data);
  const descParts: string[] = [];
  if (commodity) {
    const stc = /^STC\s*:/i.test(commodity) ? commodity : `STC: ${commodity}`;
    descParts.push(stc);
  }
  if (terms) descParts.push(`FREIGHT ${terms}`);
  const termsNote = printable(
    values.freightTermsNote || (data as { freightTermsNote?: string }).freightTermsNote || '',
  );
  if (termsNote) descParts.push(termsNote);
  if (descParts.length) {
    putLines(
      page,
      fonts,
      DESCRIPTION,
      wrapWords(fonts.latin, descParts.join(' ').slice(0, 400), DESCRIPTION.size, DESCRIPTION.maxW),
      DESCRIPTION_FLOOR,
      CARGO_STEP,
    );
  }

  const gross = formatWeight(values.grossWeight || data.grossWeight || '');
  if (gross) put(page, fonts, GROSS, gross.slice(0, 24));
  const net = formatWeight(values.netWeight || (data as { netWeight?: string }).netWeight || '');
  if (net) put(page, fonts, NET, net.slice(0, 24));
  const measurement = formatCbm(
    values.measurement ||
      values.chargeableWeight ||
      (data as { measurement?: string }).measurement ||
      data.chargeableWeight ||
      '',
  );
  if (measurement) put(page, fonts, MEASUREMENT, measurement.slice(0, 16));
  if (terms) put(page, fonts, FREIGHT_TERMS, `FREIGHT ${terms}`);

  const payable = printable(
    values.freightPayableAt || (data as { freightPayableAt?: string }).freightPayableAt || '',
  );
  if (payable) put(page, fonts, PAYABLE, payable.slice(0, 32));

  const issuePlace = printable(values.executedAt || data.executedAt || '');
  const issueDate = printable(
    values.dateOfIssue || values.issueDate || data.executedOn || values.executedOn || '',
  );
  const issue = [issuePlace, issueDate].filter(Boolean).join(' ');
  if (issue) put(page, fonts, ISSUE, issue.slice(0, 40));

  const originalsRaw = printable(
    values.numberOfBls ||
      data.numberOfBls ||
      values.noOfOriginals ||
      values.blOriginals ||
      values.originals ||
      (data as { noOfOriginals?: string }).noOfOriginals ||
      '',
  );
  if (originalsRaw) {
    const num = originalsRaw.replace(/[^\d]/g, '');
    if (num) put(page, fonts, ORIGINALS, num.slice(0, 8));
  }
}
