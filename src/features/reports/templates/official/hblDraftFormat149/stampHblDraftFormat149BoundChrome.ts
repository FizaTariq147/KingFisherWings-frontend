import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat149Code } from './hblDraftFormat149.types';
import { isFormat149LegalGlyph } from './stampHblDraftFormat149Legal';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };
type Slot = { x: number; y: number; size: number; maxW: number };

const INK = rgb(0, 0, 0);

/** BL / MTD No. value (pin PLMAAJEA00081 @362,781.4; label @303,782.5 + DRAFT @421.5,806.9 stay). */
export const FORMAT_149_BL_VALUE: Slot = { x: 362, y: 781.4, size: 9, maxW: 200 };
const BL_WIPE = { x: 360, y: 778, width: 205, height: 12 };

/** Parties. Floors H 703.5 / H 633.5 / H 557.5. */
const PARTY_STEP = 10.7;
const SHIPPER: Slot = { x: 23, y: 751.5, size: 8, maxW: 270 };
const CONSIGNEE: Slot = { x: 23, y: 683.5, size: 8, maxW: 270 };
const NOTIFY: Slot = { x: 23, y: 613.5, size: 8, maxW: 270 };
const SHIPPER_FLOOR = 708;
const CONSIGNEE_FLOOR = 638;
const NOTIFY_FLOOR = 562;

/**
 * Routing. Place of receipt / delivery filled on pin (=POL/POD). Final Place filled.
 * Modes / Means and Route empty on pin — never invent.
 */
const PLACE_RECEIPT: Slot = { x: 23, y: 537.5, size: 8, maxW: 130 };
const PLACE_DELIVERY: Slot = { x: 163, y: 537.5, size: 8, maxW: 130 };
const POL: Slot = { x: 23, y: 513.5, size: 7, maxW: 130 };
const VESSEL: Slot = { x: 163, y: 512.5, size: 8, maxW: 130 };
const POD: Slot = { x: 23, y: 488.5, size: 7, maxW: 130 };
const FINAL_DELIVERY: Slot = { x: 163, y: 487.4, size: 8, maxW: 130 };

/** Cargo. Headers stay. */
const CARGO_STEP = 10.7;
const CARGO_FLOOR = 210;
const CONTAINER: Slot = { x: 23, y: 425.4, size: 8, maxW: 80 };
const MARKS: Slot = { x: 106, y: 425.4, size: 8, maxW: 85 };
const DESCRIPTION: Slot = { x: 199, y: 425.4, size: 8, maxW: 245 };
const GROSS: Slot = { x: 452.9, y: 424.4, size: 8, maxW: 70 };
const MEASUREMENT: Slot = { x: 527.6, y: 424.4, size: 8, maxW: 45 };

const ORIGINALS: Slot = { x: 335.4, y: 161.8, size: 8, maxW: 80 };
const ISSUE_DATE: Slot = { x: 427, y: 160.8, size: 8, maxW: 140 };

/** Destination Agent (label @123.3 stays). */
const AGENT_ORG: Slot = { x: 23, y: 112.5, size: 8, maxW: 260 };
const AGENT_HUB: Slot = { x: 23, y: 101.7, size: 8, maxW: 260 };
const AGENT_CONTACT: Slot = { x: 23, y: 91, size: 8, maxW: 260 };
const AGENT_WIPE = { x: 21, y: 85, width: 270, height: 36 };

/** For {org} (pin For FRESA DEMO INDIA @295,122.5). */
export const FORMAT_149_FOR_ORG: Slot = { x: 295, y: 122.5, size: 8, maxW: 180 };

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

function put(page: PDFPage, fonts: FaceFonts, slot: Slot, text: string, bold = false): void {
  const cleaned = printable(text).slice(0, 120);
  if (!cleaned) return;
  const font = bold && fonts.latinBold ? fonts.latinBold : fonts.latin;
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
    put(page, fonts, { ...slot, y }, line.slice(0, 96));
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
    .replace(/\s*(kgs?|cbm|m3)\s*$/i, '')
    .replace(/,/g, '')
    .trim();
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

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

export function stampHblDraftFormat149BlValue(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values?: Record<string, string> | null,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat149Code(face.code) || !data.entityBound) return;
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  const bl = resolveBl(data, values);
  if (bl) put(page, fonts, FORMAT_149_BL_VALUE, bl.slice(0, 40));
}

/**
 * Pin demo glyphs to skip. Titles / DRAFT / labels / Taken-in-charge legal / footnotes stay.
 */
export function isFormat149PinDemoGlyph(
  x: number,
  y: number,
  size: number,
  text: string,
): boolean {
  const t = String(text || '').trim();
  if (!t) return false;
  if (isFormat149LegalGlyph(x, y, size)) return false;
  // Keep titles / DRAFT / BL label / Authorised Signatory / Destination Agent label.
  if (/^DRAFT$/i.test(t) || /BILL OF LADING/i.test(t) || /MULTIMODAL|TRANSPORTATION|PORT TO PORT|NOT NEGOTIABLE|CONSIGNED/i.test(t)) {
    return false;
  }
  if (/^BL\s*\/\s*MTD/i.test(t) || /^Authorised Signatory$/i.test(t)) return false;
  if (/^Destination Agent$/i.test(t) || /^For\s*$/i.test(t)) return false;
  // BL value (label @303 + DRAFT stay).
  if (x >= 355 && y >= 776 && y <= 786) return true;
  // Shipper values (label @762.5 stays).
  if (x < 298 && y >= 715 && y <= 760) return true;
  // Consignee values (label @694.5 stays).
  if (x < 298 && y >= 655 && y <= 690) return true;
  // Notify values (label @624.5 stays).
  if (x < 298 && y >= 585 && y <= 620) return true;
  // Place of receipt / delivery values @537.5 (labels @548.5 stay).
  if (y >= 533 && y <= 542 && x < 300) return true;
  // POL / vessel values @512–513.5 (labels @523.5 stay).
  if (y >= 508 && y <= 518 && x < 300) return true;
  // POD / final delivery values @487–488.5 (labels @498.4 stay).
  if (y >= 483 && y <= 493 && x < 300) return true;
  // Cargo values (headers @447.8 / @458.5 / @437.1 stay).
  if (y >= 390 && y <= 430) return true;
  // Originals / issue date values.
  if (y >= 155 && y <= 168 && x >= 300) return true;
  // Destination Agent values (label @123.3 stays).
  if (x < 290 && y >= 85 && y <= 118) return true;
  // For FRESA… @295,122.5 (Authorised Signatory stays).
  if (x >= 290 && x < 480 && y >= 118 && y <= 128) return true;
  return false;
}

export function stampHblDraftFormat149BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat149Code(face.code)) return;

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
    put(page, fonts, FORMAT_149_FOR_ORG, `For ${org}`.slice(0, 56), true);
  }

  const bl = resolveBl(data, values);
  if (bl) put(page, fonts, FORMAT_149_BL_VALUE, bl.slice(0, 40));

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

  // Pin fills Place of Receipt / Place of Delivery / Final Place like POL/POD.
  const receipt = printable(data.placeOfReceipt || values.placeOfReceipt || pol);
  if (receipt) put(page, fonts, PLACE_RECEIPT, receipt.slice(0, 48));
  const delivery = printable(data.placeOfDelivery || values.placeOfDelivery || pod);
  if (delivery) put(page, fonts, PLACE_DELIVERY, delivery.slice(0, 48));
  const finalDest = printable(
    values.finalDestination ||
      (data as { finalDestination?: string }).finalDestination ||
      delivery ||
      pod,
  );
  if (finalDest) put(page, fonts, FINAL_DELIVERY, finalDest.slice(0, 48));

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
  if (vessel) put(page, fonts, VESSEL, vessel.replace(/\s+\/\s+/g, '/').slice(0, 48));

  const containerJoined = printable(values.containerNo || data.containerNo || '');
  const sealSplit = containerJoined.match(/^(.*?)\s*\/\s*SEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const containerRaw = printable(sealSplit ? sealSplit[1] : containerJoined);
  const { number: containerNo } = splitContainer(containerRaw);
  const seal = printable(
    values.sealNo || (data as { sealNo?: string }).sealNo || (sealSplit ? sealSplit[2] : ''),
  );
  if (containerNo) {
    putLines(
      page,
      fonts,
      CONTAINER,
      [containerNo, seal].filter(Boolean),
      CARGO_FLOOR,
      CARGO_STEP,
    );
  }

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
  const terms = resolveFreightTerms(values, data);
  const descParts: string[] = [];
  if (commodity) {
    descParts.push(/^STC\s*:/i.test(commodity) ? commodity : `STC: ${commodity}`);
  }
  if (terms) descParts.push(terms);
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
      CARGO_FLOOR,
      CARGO_STEP,
    );
  }

  const gross = formatNumber3(values.grossWeight || data.grossWeight || '');
  if (gross) put(page, fonts, GROSS, `${gross} KGS`.slice(0, 24));
  const measurement = formatNumber3(
    values.measurement ||
      values.chargeableWeight ||
      (data as { measurement?: string }).measurement ||
      data.chargeableWeight ||
      '',
  );
  if (measurement) put(page, fonts, MEASUREMENT, `${measurement} CBM`.slice(0, 16));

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

  const issueDate = printable(
    values.dateOfIssue || values.issueDate || data.executedOn || values.executedOn || '',
  );
  if (issueDate) put(page, fonts, ISSUE_DATE, issueDate.slice(0, 28));
}
