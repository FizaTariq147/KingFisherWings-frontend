import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat143Code } from './hblDraftFormat143.types';
import { isFormat143LegalGlyph } from './stampHblDraftFormat143Legal';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };
type Slot = { x: number; y: number; size: number; maxW: number };

/** Pin strokes and text are pure black. */
const INK = rgb(0, 0, 0);

/**
 * BL NO . : value (pin PLMAAJEA00081 @402,808.7 size 7; label "BL NO . :" @356,808.2 stays,
 * sits on the title band between H 822 and H 800.5).
 */
export const FORMAT_143_BL_VALUE: Slot = { x: 402, y: 808.7, size: 7, maxW: 160 };
const BL_WIPE = { x: 398, y: 804, width: 172, height: 12 };

/** Party value cells (pin 7pt @23, ~9.4pt leading). */
const PARTY_STEP = 9.4;
const SHIPPER: Slot = { x: 23, y: 779.5, size: 7, maxW: 270 };
const CONSIGNEE: Slot = { x: 23, y: 695.5, size: 7, maxW: 270 };
const NOTIFY: Slot = { x: 23, y: 612.5, size: 7, maxW: 270 };
/** Lowest allowed baseline per party (cell floors H 716.5 / H 632.5 / H 549.5). */
const SHIPPER_FLOOR = 720;
const CONSIGNEE_FLOOR = 635;
const NOTIFY_FLOOR = 580;

/**
 * Delivery agent cell ("For delivery of goods Please apply to" @302,575.5, H 584.5 .. H 491.5):
 * org / hub / TEL EMAIL on the pin baselines. Stamped here only (bound chrome) — never via the
 * generic branding wipes, so nothing is painted twice into the cell.
 */
const AGENT_ORG: Slot = { x: 302, y: 562.5, size: 7, maxW: 260 };
const AGENT_HUB: Slot = { x: 302, y: 553.1, size: 7, maxW: 260 };
const AGENT_CONTACT: Slot = { x: 302, y: 543.8, size: 7, maxW: 260 };
const AGENT_WIPE = { x: 301, y: 541, width: 273, height: 30 };

/** Routing: Vessel / POL / POD values (pin @499.5 / @500.5 / @469.5). Others empty on the pin. */
const VESSEL: Slot = { x: 23, y: 499.5, size: 7, maxW: 120 };
const POL: Slot = { x: 153, y: 500.5, size: 7, maxW: 140 };
const POD: Slot = { x: 22, y: 469.5, size: 7, maxW: 120 };
const PRE_CARRIAGE: Slot = { x: 22, y: 528.5, size: 7, maxW: 125 };
const PLACE_RECEIPT: Slot = { x: 153, y: 528.5, size: 7, maxW: 140 };
const PLACE_DELIVERY: Slot = { x: 153, y: 469.5, size: 7, maxW: 140 };
const FINAL_DESTINATION: Slot = { x: 303, y: 469.5, size: 7, maxW: 265 };

/**
 * Cargo body (below H 418.5). Static headers (Container Nos / Marks and Numbers @432.5 / 423.1,
 * CNTR. NO. /TYPE /LINER @397.5, SEAL NO. /CUSTOM SEAL @388.1, NO. @378.8, MARKS AND NUMBERS
 * @341.2, Gross Weight: @397.5, Net Weight @351.5) stay as pin glyphs.
 */
const CARGO_STEP = 9.4;
const CONTAINER: Slot = { x: 23, y: 369.4, size: 7, maxW: 105 };
const CONTAINER_FLOOR = 352;
const MARKS: Slot = { x: 23, y: 322.5, size: 7, maxW: 105 };
const MARKS_FLOOR = 218;
const CONTAINER_COUNT: Slot = { x: 132, y: 397.5, size: 7, maxW: 68 };
const TOTAL_PKGS: Slot = { x: 133, y: 341.5, size: 7, maxW: 66 };
const TOTAL_PKGS_UNIT: Slot = { x: 133, y: 332.1, size: 7, maxW: 66 };
const PACKAGES: Slot = { x: 203, y: 396.5, size: 7, maxW: 225 };
const DESCRIPTION: Slot = { x: 203, y: 387.1, size: 7, maxW: 225 };
const DESCRIPTION_FLOOR = 372;
const FREIGHT_TERMS: Slot = { x: 203, y: 368.4, size: 7, maxW: 225 };
const FREIGHT_TERMS_NOTE: Slot = { x: 203, y: 359, size: 7, maxW: 225 };
const GROSS: Slot = { x: 433, y: 388.1, size: 7, maxW: 138 };
const NET: Slot = { x: 433, y: 342.1, size: 7, maxW: 138 };
const LOAD_TYPE: Slot = { x: 529.4, y: 397.5, size: 7, maxW: 40 };

/** SHIPPED ON BOARD : date (label @199,220.5 stays; DRAFT @432,220.5 stays on the face). */
const SHIPPED_ON_BOARD: Slot = { x: 279, y: 220.5, size: 7, maxW: 120 };
export const FORMAT_143_DRAFT: Slot = { x: 432, y: 220.5, size: 7, maxW: 60 };

/** Totals / freight rows. */
const TOTAL_WORDS: Slot = { x: 204, y: 201.2, size: 7, maxW: 365 };
const PREPAID_MARK: Slot = { x: 361, y: 177.7, size: 7, maxW: 80 };
const COLLECT_MARK: Slot = { x: 490, y: 177.7, size: 7, maxW: 80 };
const FREIGHT_PAYABLE: Slot = { x: 200, y: 134.9, size: 7, maxW: 95 };
const PLACE_DATE_ISSUE: Slot = { x: 305, y: 139.9, size: 7, maxW: 265 };
const ORIGINALS: Slot = { x: 304, y: 104.9, size: 7, maxW: 150 };

/** Org under "For and on behalf of" (pin FRESA DEMO INDIA PVT LTD @304,66.9; bare, no For). */
export const FORMAT_143_ORG_SIGNATURE: Slot = { x: 304, y: 66.9, size: 7, maxW: 200 };

/** Static freight-table "Collect" column header @452,178.2 — not a demo mark (`^COLLECT$` leftover). */
export function isFormat143FreightCollectHeader(x: number, y: number, text: string): boolean {
  return (
    /^COLLECT$/i.test(String(text || '').trim()) && x >= 445 && x <= 460 && y >= 175 && y <= 182
  );
}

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
 * (`isFormat143PinDemoGlyph`), so no white wipe is needed — wiping could nick rules.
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
    .replace(/\s*(kgs?|cbm|m3|packages?|pkgs?)\s*$/i, '')
    .replace(/,/g, '')
    .trim();
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

/** Pin weights are "18,000.000 KGS" (3 decimals + unit). */
function formatWeight(raw: string): string {
  const num = parseNumber(raw);
  if (num === null) return printable(raw);
  return `${num.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 })} KGS`;
}

/** Pin "125 PACKAGES". */
function formatPackages(raw: string): string {
  const cleaned = printable(raw);
  if (!cleaned) return '';
  return /\b(PACKAGES?|PKGS?|CTNS?|CARTONS?|PALLETS?|PCS|PIECES?)\b/i.test(cleaned)
    ? cleaned
    : `${cleaned} PACKAGES`;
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

/** Explicit freight terms only (live prepaid / collect) — never invented. */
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

/** Org name for the delivery agent + signature cells — never Fresa. */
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
 * Restamp the BL NO . : value after logo / section restroke (page-loop has `data` only).
 * Label "BL NO . :" is a pin glyph and is never touched.
 */
export function stampHblDraftFormat143BlValue(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values?: Record<string, string> | null,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat143Code(face.code) || !data.entityBound) return;
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  const bl = resolveBl(data, values);
  if (bl) put(page, fonts, FORMAT_143_BL_VALUE, bl.slice(0, 40));
}

/**
 * Pin face glyphs that must NOT be painted from the face for FORMAT_143.
 *
 * Always (bound or not): the Fresa letterhead stack UNDER the logo (company @679.2 / MUMBAI
 * @664.4 / INDIA @652.3 / Phone @640.3 / Email @628.2), the Fresa Dubai delivery-agent stack
 * (@562.5 / @553.1 / @543.8) and every pin DEMO VALUE (BL, shipper, consignee, notify, routing,
 * cargo, SOB date, total words, PREPAID, payable / issue / originals) plus the demo
 * "FRESA DEMO INDIA PVT LTD" under For and on behalf of — Fresa demo data is never copied.
 *
 * Kept (never matched here): SHIPPER / Consignee / Notify labels, BL NO . :, For delivery of
 * goods Please apply to, Particulars Declared By Shipper, DRAFT, the RECEIVED legal, For and on
 * behalf of, As Carrier, As Agent, freight / cargo headers and SHIPPED ON BOARD :.
 */
export function isFormat143PinDemoGlyph(
  x: number,
  y: number,
  size: number,
  text: string,
): boolean {
  const t = String(text || '').trim();
  if (!t) return false;
  // RECEIVED legal is kept as-is.
  if (isFormat143LegalGlyph(x, y, size)) return false;
  // Letterhead stack under the logo (company / MUMBAI / INDIA / Phone / Email).
  if (x >= 300 && y >= 620 && y <= 685) return true;
  // Fresa Dubai delivery agent stack (label @575.5 stays).
  if (x >= 300 && y >= 540 && y <= 570) return true;
  // BL value (label "BL NO . :" @356 stays).
  if (x >= 395 && y >= 805 && y <= 812) return true;
  // Shipper values (label @791.5 stays).
  if (x < 298 && y >= 720 && y <= 785) return true;
  // Consignee values (label @707.5 stays).
  if (x < 298 && y >= 640 && y <= 700) return true;
  // Notify values (label @624.5 stays).
  if (x < 298 && y >= 580 && y <= 620) return true;
  // Routing values: vessel @23,499.5 + POL @153,500.5, POD @22,469.5 (labels @541.5 / @513.5 /
  // @483.5 stay; Place Receipt / Delivery / Final / Pre-Carriage are empty on the pin).
  if (y >= 496 && y <= 504) return true;
  if (y >= 466 && y <= 473) return true;
  // Cargo: container / seal values @369.4 / @360 (labels @397.5 / @388.1 / @378.8 stay).
  if (x < 130 && y >= 355 && y <= 372) return true;
  // Marks values @322.5 and below (MARKS AND NUMBERS label @341.2 stays).
  if (x < 130 && y >= 216 && y <= 336) return true;
  // No of Containers value @132,397.5 + Total / PACKAGES @133,341.5 / @332.1.
  if (x >= 130 && x < 200 && ((y >= 394 && y <= 400) || (y >= 330 && y <= 345))) return true;
  // Packages / STC / freight terms / note @203 (396.5 / 387.1 / 368.4 / 359).
  if (x >= 200 && x < 430 && y >= 355 && y <= 400) return true;
  // Gross value @433,388.1 + Net value @433,342.1 (labels @397.5 / @351.5 stay).
  if (x >= 430 && ((y >= 385 && y <= 391) || (y >= 338 && y <= 346))) return true;
  // FCL value @529.4,397.5 (FCL/FCL header @432.5 stays).
  if (x >= 520 && y >= 394 && y <= 400) return true;
  // Shipped on board date @279,220.5 (label @199 / DRAFT @432 stay).
  if (x >= 275 && x < 420 && y >= 218 && y <= 223) return true;
  // Total in words @204,201.2 (label @21 stays).
  if (x >= 200 && y >= 198 && y <= 204) return true;
  // PREPAID mark @361,177.7 (Prepaid @325 / Collect @452 labels stay).
  if (x >= 355 && x < 445 && y >= 175 && y <= 181) return true;
  // Payable at value @200,134.9.
  if (x >= 195 && x < 300 && y >= 132 && y <= 138) return true;
  // Place and date of issue value @305,139.9 (label @303,160.5 stays).
  if (x >= 300 && y >= 137 && y <= 143) return true;
  // Originals value @304,104.9 (label @302,125.5 stays).
  if (x >= 300 && y >= 102 && y <= 108) return true;
  // FRESA DEMO INDIA PVT LTD @304,66.9 (For and on behalf of @302,90.5 / As Carrier stay).
  if (x >= 300 && y >= 64 && y <= 70) return true;
  return false;
}

/** Derived "ONE(1X20' DC) CONTAINER ONLY" from the container list + type (explicit overrides). */
function totalInWords(count: number, type: string): string {
  if (count < 1) return '';
  const word = NUMBER_WORDS[count] || String(count);
  const inner = type ? `${count}X${type}` : String(count);
  return `${word}(${inner}) ${count === 1 ? 'CONTAINER' : 'CONTAINERS'} ONLY`;
}

/**
 * FORMAT_143: every pin demo cell is dropped (see `isFormat143PinDemoGlyph`); live values stamp
 * only when the record is bound. Pre-carriage / place receipt / place delivery / final
 * destination are EMPTY on the pin — explicit live values only. No Printed By. The org is
 * stamped (bare, no For prefix) in the delivery-agent cell and under "For and on behalf of";
 * the letterhead under the logo comes from the branding slots.
 */
export function stampHblDraftFormat143BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat143Code(face.code)) return;

  // BL value cell + delivery agent cell: wiped here, stamped once below.
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  wipe(page, AGENT_WIPE.x, AGENT_WIPE.y, AGENT_WIPE.width, AGENT_WIPE.height, frame);

  if (!data.entityBound) return;

  putLines(page, fonts, SHIPPER, data.shipperLines || [], SHIPPER_FLOOR);
  putLines(page, fonts, CONSIGNEE, data.consigneeLines || [], CONSIGNEE_FLOOR);
  putLines(page, fonts, NOTIFY, data.notifyLines || [], NOTIFY_FLOOR);

  // Delivery agent cell: org / hub / TEL EMAIL of the organization profile.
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

  // Vessel / Voyage.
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

  // Pre-Carriage / Place of Receipt / Place of Delivery / Final Destination are EMPTY on the
  // pin. The catalogue mapper mirrors pol→receipt and pod→delivery — ignore those aliases so
  // the cells stay blank unless the record carries a distinct value.
  const preCarriage = printable(values.preCarriage || data.preCarriage || '');
  if (preCarriage) put(page, fonts, PRE_CARRIAGE, preCarriage.slice(0, 48));
  const receipt = printable(data.placeOfReceipt || values.placeOfReceipt || '');
  if (receipt && receipt !== pol) put(page, fonts, PLACE_RECEIPT, receipt.slice(0, 48));
  const delivery = printable(data.placeOfDelivery || values.placeOfDelivery || '');
  if (delivery && delivery !== pod) put(page, fonts, PLACE_DELIVERY, delivery.slice(0, 48));
  const finalDest = printable(
    values.finalDestination || (data as { finalDestination?: string }).finalDestination || '',
  );
  if (finalDest) put(page, fonts, FINAL_DESTINATION, finalDest.slice(0, 64));

  // Cargo: container / seal lines | marks | count | packages | STC | freight terms | weights.
  const containerJoined = printable(values.containerNo || data.containerNo || '');
  const sealSplit = containerJoined.match(/^(.*?)\s*\/\s*SEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const containerRaw = printable(sealSplit ? sealSplit[1] : containerJoined);
  const seal = printable(
    values.sealNo || (data as { sealNo?: string }).sealNo || (sealSplit ? sealSplit[2] : ''),
  );
  const containerTypeExplicit = printable(values.containerType || data.containerType || '');
  const containerLines: string[] = [];
  let containerType = '';
  const parts = containerRaw.split(/;/).map((p) => p.trim()).filter(Boolean);
  for (const part of parts) {
    const { number, type } = splitContainer(part);
    const typeText = type || (containerLines.length === 0 ? containerTypeExplicit : '');
    if (!containerType && typeText) containerType = typeText;
    containerLines.push([number, typeText].filter(Boolean).join(' / '));
  }
  if (seal && containerLines.length > 0) containerLines.splice(1, 0, seal);
  putLines(page, fonts, CONTAINER, containerLines, CONTAINER_FLOOR, CARGO_STEP);

  const containerCount = parts.length;
  if (containerCount > 0 && containerType) {
    put(page, fonts, CONTAINER_COUNT, `${containerCount}X${containerType}`.slice(0, 20));
  }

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
  const pieceNum = parseNumber(pieces);
  if (pieceNum !== null) {
    put(page, fonts, TOTAL_PKGS, `Total: ${pieceNum.toFixed(2)}`);
    put(page, fonts, TOTAL_PKGS_UNIT, 'PACKAGES');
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
  if (terms) put(page, fonts, FREIGHT_TERMS, `FREIGHT ${terms}`);
  const termsNote = printable(
    values.freightTermsNote || (data as { freightTermsNote?: string }).freightTermsNote || '',
  );
  if (termsNote) put(page, fonts, FREIGHT_TERMS_NOTE, termsNote.slice(0, 80));

  const gross = formatWeight(values.grossWeight || data.grossWeight || '');
  if (gross) put(page, fonts, GROSS, gross.slice(0, 24));
  const net = formatWeight(values.netWeight || (data as { netWeight?: string }).netWeight || '');
  if (net) put(page, fonts, NET, net.slice(0, 24));

  const loadType = printable(
    values.loadType || (data as { loadType?: string }).loadType || '',
  ).toUpperCase();
  if (/^(FCL|LCL)$/.test(loadType)) put(page, fonts, LOAD_TYPE, loadType);

  // Shipped on board date: explicit only (label stays as the pin glyph).
  const sob = printable(
    values.shippedOnBoardDate ||
      (data as { shippedOnBoardDate?: string }).shippedOnBoardDate ||
      values.onBoardDate ||
      '',
  );
  if (sob) put(page, fonts, SHIPPED_ON_BOARD, sob.slice(0, 24));

  // DRAFT is a kept pin glyph; restore it only when something wiped it from the face.
  const draftPresent = (_facePage?.texts || []).some(
    (t) => String(t?.[0] ?? '').trim() === 'DRAFT',
  );
  if (!draftPresent) put(page, fonts, FORMAT_143_DRAFT, 'DRAFT');

  // Total in words: explicit, else derived from the container list + type.
  const wordsExplicit = printable(
    values.containersInWords ||
      data.containersInWords ||
      values.totalInWords ||
      (data as { totalInWords?: string }).totalInWords ||
      '',
  );
  const words =
    wordsExplicit || (containerCount > 0 && containerType ? totalInWords(containerCount, containerType) : '');
  if (words) put(page, fonts, TOTAL_WORDS, words.slice(0, 80));

  // Freight row: PREPAID / COLLECT mark (explicit terms only).
  if (terms === 'PREPAID') put(page, fonts, PREPAID_MARK, 'PREPAID');
  if (terms === 'COLLECT') put(page, fonts, COLLECT_MARK, 'COLLECT');

  // Payable at: explicit only (pin CHENNAI is demo; never derived from POD).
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

  // Org under "For and on behalf of" (bare, never Fresa).
  if (org) put(page, fonts, FORMAT_143_ORG_SIGNATURE, org.slice(0, 60));
}
