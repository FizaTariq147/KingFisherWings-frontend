import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat144Code } from './hblDraftFormat144.types';
import { isFormat144LegalGlyph } from './stampHblDraftFormat144Legal';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };
type Slot = { x: number; y: number; size: number; maxW: number };

/** Pin strokes and text are pure black. */
const INK = rgb(0, 0, 0);

/**
 * B/L value (pin PLMAAJEA00081 @342,786.3 size 10; label "B/L" @303,786.3 stays).
 * Sits between H 797 and H 781.5.
 */
export const FORMAT_144_BL_VALUE: Slot = { x: 342, y: 786.3, size: 10, maxW: 220 };
const BL_WIPE = { x: 338, y: 782, width: 230, height: 12 };

/** Party value cells (pin 8pt @23, ~10.8pt leading). */
const PARTY_STEP = 10.8;
const SHIPPER: Slot = { x: 23, y: 773.5, size: 8, maxW: 270 };
const CONSIGNEE: Slot = { x: 23, y: 700.5, size: 8, maxW: 270 };
const NOTIFY: Slot = { x: 23, y: 621.5, size: 8, maxW: 270 };
/** Cell floors H 721.5 / H 643.5 / H 564.5. */
const SHIPPER_FLOOR = 725;
const CONSIGNEE_FLOOR = 648;
const NOTIFY_FLOOR = 568;

/**
 * Delivery Agent's Address cell (label @304,652.5 stays; H 661.5 .. H 564.5).
 * Org / hub / TEL EMAIL on the pin baselines — stamped here only (bound chrome).
 */
const AGENT_ORG: Slot = { x: 304, y: 640.5, size: 8, maxW: 260 };
const AGENT_HUB: Slot = { x: 304, y: 629.7, size: 8, maxW: 260 };
const AGENT_CONTACT: Slot = { x: 304, y: 619, size: 8, maxW: 260 };
const AGENT_WIPE = { x: 301, y: 615, width: 273, height: 32 };

/**
 * Routing grid (labels @555.5 / @527.5). Place of Receipt / Place of Delivery empty on pin.
 * Row 1 values @542.5; row 2 values @515.5 / @514.5 / @513.5.
 */
const PLACE_RECEIPT: Slot = { x: 22, y: 542.5, size: 8, maxW: 135 };
const POL: Slot = { x: 164, y: 542.5, size: 8, maxW: 130 };
const POD: Slot = { x: 303, y: 542.5, size: 8, maxW: 130 };
const PLACE_DELIVERY: Slot = { x: 441, y: 542.5, size: 8, maxW: 125 };
const VESSEL: Slot = { x: 22, y: 515.5, size: 7, maxW: 135 };
const TERMS: Slot = { x: 164, y: 514.5, size: 8, maxW: 130 };
const ORIGINALS: Slot = { x: 303, y: 514.5, size: 8, maxW: 130 };
const PAYABLE: Slot = { x: 441, y: 513.5, size: 8, maxW: 125 };

/**
 * Cargo body (below H 489.5). Headers @499.4 stay. Values start @480.4.
 * Left marks/container; mid description; right gross/measurement + NET WT.
 */
const CARGO_STEP = 10.7;
const MARKS: Slot = { x: 24, y: 480.4, size: 8, maxW: 155 };
const MARKS_FLOOR = 300;
const DESCRIPTION: Slot = { x: 187, y: 480.4, size: 8, maxW: 255 };
const DESCRIPTION_FLOOR = 300;
const GROSS: Slot = { x: 450.8, y: 480.4, size: 8, maxW: 70 };
const MEASUREMENT: Slot = { x: 527.1, y: 480.4, size: 8, maxW: 45 };
const NET_VALUE: Slot = { x: 450.8, y: 409.7, size: 8, maxW: 70 };

/** Right cargo status stack (pin @442). */
const FREIGHT_TERMS: Slot = { x: 442, y: 341.5, size: 7, maxW: 125 };
const SHIPPED_ON_BOARD: Slot = { x: 442, y: 328.5, size: 7, maxW: 125 };
const MODE_SEA: Slot = { x: 442, y: 316.5, size: 7, maxW: 60 };
const LOAD_TYPE: Slot = { x: 442, y: 304.5, size: 7, maxW: 40 };

/** Place and date of issue value (label @301,81.5 stays). */
const ISSUE_DATE: Slot = { x: 402, y: 81.5, size: 8, maxW: 160 };

/**
 * "Signed As Carrier {ORG}" @303,50.5 (pin FRESA DEMO INDIA PVT LTD glued after the label).
 * "By:" @303,33.5 and "As Agents" @302,22.4 stay as pin glyphs.
 */
export const FORMAT_144_SIGNED_CARRIER: Slot = { x: 303, y: 50.5, size: 8, maxW: 260 };
const SIGNED_WIPE = { x: 301, y: 47, width: 270, height: 12 };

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
    put(page, fonts, { ...slot, y }, line.slice(0, 100));
    y -= step;
  }
}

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
    .replace(/\s*(kgs?|cbm|m3|packages?|pkgs?)\s*$/i, '')
    .replace(/,/g, '')
    .trim();
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

/** Pin weights are "18000 KGS" (no thousands separator on this pin). */
function formatWeight(raw: string): string {
  const num = parseNumber(raw);
  if (num === null) return printable(raw);
  return `${Math.round(num)} KGS`;
}

function formatCbm(raw: string): string {
  const num = parseNumber(raw);
  if (num === null) return printable(raw);
  return `${Math.round(num)} CBM`;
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

/**
 * Restamp the B/L value after logo / section restroke.
 */
export function stampHblDraftFormat144BlValue(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values?: Record<string, string> | null,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat144Code(face.code) || !data.entityBound) return;
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  const bl = resolveBl(data, values);
  if (bl) put(page, fonts, FORMAT_144_BL_VALUE, bl.slice(0, 40));
}

/**
 * Pin face glyphs that must NOT be painted from the face for FORMAT_144.
 *
 * Always (bound or not): Fresa Dubai delivery-agent stack, every pin DEMO VALUE (BL, shipper,
 * consignee, notify, routing, cargo, SOB, freight/status stack, issue date) and
 * "Signed As Carrier FRESA DEMO…" — Fresa demo is never copied.
 *
 * Kept: BILL OF LADING title, Shipper/Consignee/Notify labels + footnotes, B/L label,
 * Delivery Agent's Address :, routing/cargo headers, NET WT. :, SHIPPERS LOAD, right-column
 * legal, Place and date of issue, By:, As Agents.
 */
export function isFormat144PinDemoGlyph(
  x: number,
  y: number,
  size: number,
  text: string,
): boolean {
  const t = String(text || '').trim();
  if (!t) return false;
  if (isFormat144LegalGlyph(x, y, size)) return false;
  // Delivery agent values (label @652.5 stays).
  if (x >= 300 && y >= 615 && y <= 645) return true;
  // BL value (label "B/L" @303 stays).
  if (x >= 330 && y >= 782 && y <= 790) return true;
  // Shipper values (label @788.5 stays).
  if (x < 298 && y >= 745 && y <= 780) return true;
  // Consignee values (label @712.5 / footnote @713.3 stay).
  if (x < 298 && y >= 670 && y <= 710) return true;
  // Notify values (label @634.5 / footnote @634.8 stay).
  if (x < 298 && y >= 590 && y <= 630) return true;
  // Routing row 1 values @542.5 (labels @555.5 stay).
  if (y >= 538 && y <= 548) return true;
  // Routing row 2 values @515.5 / 514.5 / 513.5 (labels @527.5 stay).
  if (y >= 510 && y <= 520) return true;
  // NET WT. : label @452.9,420.4 stays (value @450.8,409.7 is demo).
  if (x >= 448 && y >= 416 && y <= 425) return false;
  // Cargo values (headers @499.4 stay). Marks / description / weights ~480→400.
  if (y >= 400 && y <= 485) return true;
  // Right status stack @442 (341.5 / 328.5 / 316.5 / 304.5).
  if (x >= 430 && y >= 300 && y <= 350) return true;
  // Issue date value @402,81.5 (label @301 stays).
  if (x >= 390 && y >= 78 && y <= 86) return true;
  // Signed As Carrier FRESA… @303,50.5 (By: / As Agents stay).
  if (x >= 300 && y >= 47 && y <= 55) return true;
  return false;
}

/**
 * FORMAT_144: pin demo cells dropped; live values when bound. Place of Receipt / Delivery empty
 * on the pin — distinct values only (no pol/pod mirror). No Printed By. Logo-only mid-right;
 * org in Delivery Agent cell + "Signed As Carrier {org}".
 */
export function stampHblDraftFormat144BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat144Code(face.code)) return;

  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  wipe(page, AGENT_WIPE.x, AGENT_WIPE.y, AGENT_WIPE.width, AGENT_WIPE.height, frame);
  wipe(page, SIGNED_WIPE.x, SIGNED_WIPE.y, SIGNED_WIPE.width, SIGNED_WIPE.height, frame);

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

  // Pin-empty cells — ignore catalogue pol→receipt / pod→delivery aliases.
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

  // Terms of Shipment: explicit only (pin shows POD-like demo — never invent from POD).
  const termsShipment = printable(
    values.termsOfShipment || (data as { termsOfShipment?: string }).termsOfShipment || '',
  );
  if (termsShipment) put(page, fonts, TERMS, termsShipment.slice(0, 48));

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

  const payable = printable(
    values.freightPayableAt || (data as { freightPayableAt?: string }).freightPayableAt || '',
  );
  if (payable) put(page, fonts, PAYABLE, payable.slice(0, 32));

  // Cargo: marks + container + seals | particulars header + STC + freight note | weights.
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
  if (containerNo) {
    marksLines.push([containerNo, containerType].filter(Boolean).join(' - '));
  }
  if (seal) marksLines.push(`Actual Seal : ${seal}`);
  putLines(page, fonts, MARKS, marksLines, MARKS_FLOOR, CARGO_STEP);

  const commodity = printable(
    values.nature ||
      data.nature ||
      values.handling ||
      data.handling ||
      values.commodity ||
      (data as { commodity?: string }).commodity ||
      '',
  );
  const descLines: string[] = ['Particulars Furnished By Shipper-Carrier Not Responsible'];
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

  const gross = formatWeight(values.grossWeight || data.grossWeight || '');
  if (gross) put(page, fonts, GROSS, gross.slice(0, 20));
  const measurement = formatCbm(
    values.measurement ||
      values.chargeableWeight ||
      (data as { measurement?: string }).measurement ||
      data.chargeableWeight ||
      '',
  );
  if (measurement) put(page, fonts, MEASUREMENT, measurement.slice(0, 16));

  const net = formatWeight(values.netWeight || (data as { netWeight?: string }).netWeight || '');
  if (net) put(page, fonts, NET_VALUE, net.slice(0, 20));

  if (terms) put(page, fonts, FREIGHT_TERMS, `FREIGHT ${terms}`);
  const sob = printable(
    values.shippedOnBoardDate ||
      (data as { shippedOnBoardDate?: string }).shippedOnBoardDate ||
      values.onBoardDate ||
      '',
  );
  if (sob) put(page, fonts, SHIPPED_ON_BOARD, `SHIPPED ON BOARD : ${sob}`.slice(0, 40));

  // SEA / FCL — explicit mode only (pin shows both; do not invent SEA).
  const mode = printable(values.mode || (data as { mode?: string }).mode || '').toUpperCase();
  if (mode === 'SEA' || mode === 'AIR' || mode === 'RAIL' || mode === 'ROAD') {
    put(page, fonts, MODE_SEA, mode);
  }
  const loadType = printable(
    values.loadType || (data as { loadType?: string }).loadType || '',
  ).toUpperCase();
  if (/^(FCL|LCL)$/.test(loadType)) {
    put(page, fonts, LOAD_TYPE, loadType);
  } else if (containerNo) {
    put(page, fonts, LOAD_TYPE, 'FCL');
  }

  const issueDate = printable(
    values.dateOfIssue || values.issueDate || data.executedOn || values.executedOn || '',
  );
  if (issueDate) put(page, fonts, ISSUE_DATE, issueDate.slice(0, 32));

  if (org) put(page, fonts, FORMAT_144_SIGNED_CARRIER, `Signed As Carrier ${org}`.slice(0, 70));
}
