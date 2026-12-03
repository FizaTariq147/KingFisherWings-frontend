import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat147Code } from './hblDraftFormat147.types';
import { isFormat147LegalGlyph } from './stampHblDraftFormat147Legal';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };
type Slot = { x: number; y: number; size: number; maxW: number };

const INK = rgb(0, 0, 0);

/** Booking + BL values (labels @673.5 stay). */
export const FORMAT_147_BOOKING_VALUE: Slot = { x: 303, y: 663.2, size: 7, maxW: 125 };
export const FORMAT_147_BL_VALUE: Slot = { x: 439, y: 663.2, size: 7, maxW: 125 };
const BOOKING_WIPE = { x: 301, y: 659, width: 130, height: 10 };
const BL_WIPE = { x: 435, y: 659, width: 135, height: 10 };

/** Parties. Floors H 750.5 / H 679.5 / H 608.5. */
const PARTY_STEP = 9.4;
const SHIPPER: Slot = { x: 23, y: 803.5, size: 7, maxW: 270 };
const CONSIGNEE: Slot = { x: 23, y: 732.5, size: 7, maxW: 270 };
const NOTIFY: Slot = { x: 23, y: 661.5, size: 7, maxW: 270 };
const SHIPPER_FLOOR = 754;
const CONSIGNEE_FLOOR = 684;
const NOTIFY_FLOOR = 612;

/** PARTY TO CONTACT FOR CARGO RELEASE (label @654.5 stays). */
const AGENT_ORG: Slot = { x: 303, y: 644.5, size: 7, maxW: 260 };
const AGENT_HUB: Slot = { x: 303, y: 635.1, size: 7, maxW: 260 };
const AGENT_CONTACT: Slot = { x: 303, y: 625.8, size: 7, maxW: 260 };
const AGENT_WIPE = { x: 301, y: 622, width: 273, height: 28 };

/**
 * Routing. Place of receipt filled on pin (=POL). Final destination filled (=POD).
 * INITIAL CARRIAGE / PREPAID AT / FURTHER ROUTING empty on pin.
 */
const PLACE_RECEIPT: Slot = { x: 153, y: 578.5, size: 7, maxW: 140 };
const VESSEL: Slot = { x: 23, y: 557.5, size: 7, maxW: 100 };
const VOY: Slot = { x: 132.4, y: 557.5, size: 7, maxW: 18 };
const POL: Slot = { x: 153, y: 557.5, size: 7, maxW: 140 };
const PAYABLE: Slot = { x: 420, y: 557.5, size: 7, maxW: 145 };
const POD: Slot = { x: 22, y: 526.5, size: 7, maxW: 125 };
const FINAL_DEST: Slot = { x: 153, y: 526.5, size: 7, maxW: 140 };

/** Cargo. Headers stay. NET WEIGHT : label @465.8 stays. */
const CARGO_STEP = 9.4;
const MARKS: Slot = { x: 23, y: 484.5, size: 7, maxW: 100 };
const CONTAINER_COUNT: Slot = { x: 132, y: 484.5, size: 7, maxW: 65 };
const TOTAL_PKGS: Slot = { x: 132, y: 423.5, size: 7, maxW: 65 };
const TOTAL_PKGS_UNIT: Slot = { x: 132, y: 414.1, size: 7, maxW: 65 };
const DESCRIPTION: Slot = { x: 203, y: 484.5, size: 7, maxW: 220 };
const DESCRIPTION_FLOOR = 430;
const GROSS: Slot = { x: 433, y: 484.5, size: 7, maxW: 80 };
const NET: Slot = { x: 433, y: 456.4, size: 7, maxW: 80 };
const MEASUREMENT: Slot = { x: 536, y: 484.5, size: 7, maxW: 35 };

const LOAD_TYPE: Slot = { x: 23, y: 225.5, size: 7, maxW: 40 };
const SHIPPED_ON_BOARD: Slot = { x: 204.9, y: 225.5, size: 7, maxW: 160 };
const FREIGHT_TERMS: Slot = { x: 504.7, y: 225.5, size: 7, maxW: 70 };

const ORIGINALS: Slot = { x: 404, y: 133.2, size: 7, maxW: 150 };
const ISSUE: Slot = { x: 404, y: 110.2, size: 7, maxW: 150 };

/** Page-2 annex. */
const P2_CONTAINER: Slot = { x: 24, y: 803.2, size: 7, maxW: 170 };
const P2_BAGS: Slot = { x: 278.3, y: 803.2, size: 7, maxW: 40 };
const P2_GROSS: Slot = { x: 348.9, y: 803.2, size: 7, maxW: 50 };
const P2_NET: Slot = { x: 418.9, y: 803.2, size: 7, maxW: 50 };
const P2_TOTAL_BAGS: Slot = { x: 278.3, y: 793.2, size: 7, maxW: 40 };
const P2_TOTAL_GROSS: Slot = { x: 348.9, y: 793.2, size: 7, maxW: 50 };
const P2_TOTAL_NET: Slot = { x: 418.9, y: 793.2, size: 7, maxW: 50 };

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

function formatWeight2(raw: string): string {
  const num = parseNumber(raw);
  if (num === null) return printable(raw);
  return `${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} KGS`;
}

function formatCbm2(raw: string): string {
  const num = parseNumber(raw);
  if (num === null) return printable(raw);
  return `${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} CBM`;
}

function formatWeightPlain(raw: string): string {
  const num = parseNumber(raw);
  if (num === null) return printable(raw);
  return num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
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

function resolveBooking(data: OfficialFaceData, values?: Record<string, string> | null): string {
  return printable(
    values?.referenceNo ||
      data.referenceNo ||
      values?.bookingNo ||
      (data as { bookingNo?: string }).bookingNo ||
      '',
  );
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

export function stampHblDraftFormat147BlValue(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values?: Record<string, string> | null,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat147Code(face.code) || !data.entityBound) return;
  wipe(page, BOOKING_WIPE.x, BOOKING_WIPE.y, BOOKING_WIPE.width, BOOKING_WIPE.height, frame);
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  const booking = resolveBooking(data, values);
  if (booking) put(page, fonts, FORMAT_147_BOOKING_VALUE, booking.slice(0, 40));
  const bl = resolveBl(data, values);
  if (bl) put(page, fonts, FORMAT_147_BL_VALUE, bl.slice(0, 40));
}

/**
 * Page-1 pin demo glyphs to skip. DRAFT / OCEAN BILL OF LADING / labels / legal kept.
 */
export function isFormat147PinDemoGlyph(
  x: number,
  y: number,
  size: number,
  text: string,
  pageIndex = 0,
): boolean {
  const t = String(text || '').trim();
  if (!t) return false;
  if (pageIndex === 1) {
    // Page-2 annex headers stay; demo row + totals drop.
    if (y >= 810) return false;
    if (/^TOTAL$/i.test(t) && x < 120) return false;
    if (y >= 788 && y <= 808) return true;
    return false;
  }
  if (isFormat147LegalGlyph(x, y, size)) return false;
  // Keep DRAFT / OCEAN BILL OF LADING titles.
  if (/^DRAFT$/i.test(t) || /OCEAN BILL OF LADING/i.test(t)) return false;
  // Party-to-contact values (label @654.5 stays).
  if (x >= 300 && y >= 620 && y <= 650) return true;
  // Booking / BL values (labels @673.5 stay).
  if (x >= 300 && y >= 658 && y <= 668) return true;
  // Shipper values (label @813.5 stays).
  if (x < 298 && y >= 770 && y <= 810) return true;
  // Consignee values (label @742.5 stays).
  if (x < 298 && y >= 700 && y <= 740) return true;
  // Notify values (label @671.5 stays).
  if (x < 298 && y >= 630 && y <= 668) return true;
  // Place of receipt value @578.5 (labels @600.5 / @589.5 stay).
  if (y >= 574 && y <= 582) return true;
  // Vessel / voy / POL / payable values @557.5 (labels @567.5 stay).
  if (y >= 553 && y <= 562) return true;
  // POD / final dest values @526.5 (labels @546.5 / @536.5 stay).
  if (y >= 522 && y <= 532) return true;
  // Cargo values. Keep NET WEIGHT : label (@433,465.8).
  if (x >= 430 && y >= 462 && y <= 470) return false;
  if (/^NET WEIGHT/i.test(t)) return false;
  if (y >= 410 && y <= 490) return true;
  // FCL / SOB / FREIGHT PREPAID row @225.5.
  if (y >= 220 && y <= 230) return true;
  // Originals / issue VALUES only (labels @143.5 / @120.5 + Stamp @99.5 stay).
  if (x >= 400 && ((y >= 128 && y <= 138) || (y >= 105 && y <= 115))) return true;
  return false;
}

export function stampHblDraftFormat147BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
  pageIndex = 0,
): void {
  if (!isHblDraftFormat147Code(face.code)) return;

  if (pageIndex === 1) {
    // Page-2 annex: wipe demo rows then stamp live.
    wipe(page, 22, 788, 430, 22, frame);
    if (!data.entityBound) return;
    const containerJoined = printable(values.containerNo || data.containerNo || '');
    const sealSplit = containerJoined.match(/^(.*?)\s*\/\s*SEAL\s*NO\.?\s*:?\s*(.+)$/i);
    const containerRaw = printable(sealSplit ? sealSplit[1] : containerJoined);
    const seal = printable(
      values.sealNo || (data as { sealNo?: string }).sealNo || (sealSplit ? sealSplit[2] : ''),
    );
    const { number: containerNo } = splitContainer(containerRaw);
    const pieces = printable(values.pieces || data.pieces || '');
    const pieceNum = parseNumber(pieces);
    const gross = formatWeightPlain(values.grossWeight || data.grossWeight || '');
    const net = formatWeightPlain(values.netWeight || (data as { netWeight?: string }).netWeight || '');
    if (containerNo) {
      put(page, fonts, P2_CONTAINER, [containerNo, seal].filter(Boolean).join(' / ').slice(0, 40));
    }
    if (pieceNum !== null) {
      put(page, fonts, P2_BAGS, String(pieceNum));
      put(page, fonts, P2_TOTAL_BAGS, String(pieceNum));
    }
    if (gross) {
      put(page, fonts, P2_GROSS, gross);
      put(page, fonts, P2_TOTAL_GROSS, gross);
    }
    if (net) {
      put(page, fonts, P2_NET, net);
      put(page, fonts, P2_TOTAL_NET, net);
    }
    return;
  }

  wipe(page, BOOKING_WIPE.x, BOOKING_WIPE.y, BOOKING_WIPE.width, BOOKING_WIPE.height, frame);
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

  const booking = resolveBooking(data, values);
  if (booking) put(page, fonts, FORMAT_147_BOOKING_VALUE, booking.slice(0, 40));
  const bl = resolveBl(data, values);
  if (bl) put(page, fonts, FORMAT_147_BL_VALUE, bl.slice(0, 40));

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

  // Pin fills Place of receipt / Final destination like POL/POD.
  const receipt = printable(data.placeOfReceipt || values.placeOfReceipt || pol);
  if (receipt) put(page, fonts, PLACE_RECEIPT, receipt.slice(0, 48));
  const finalDest = printable(
    values.finalDestination ||
      (data as { finalDestination?: string }).finalDestination ||
      data.placeOfDelivery ||
      values.placeOfDelivery ||
      pod,
  );
  if (finalDest) put(page, fonts, FINAL_DEST, finalDest.slice(0, 48));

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
    const parts = vesselRaw.split(/[/\s]+/).filter(Boolean);
    const voy = parts.length > 1 && /^\d/.test(parts[parts.length - 1]) ? parts.pop()! : '';
    const vessel = parts.join(' ') || vesselRaw;
    if (vessel) put(page, fonts, VESSEL, vessel.slice(0, 32));
    if (voy) put(page, fonts, VOY, voy.slice(0, 10));
  }

  const payable = printable(
    values.freightPayableAt || (data as { freightPayableAt?: string }).freightPayableAt || '',
  );
  if (payable) put(page, fonts, PAYABLE, payable.slice(0, 32));

  const containerJoined = printable(values.containerNo || data.containerNo || '');
  const sealSplit = containerJoined.match(/^(.*?)\s*\/\s*SEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const containerRaw = printable(sealSplit ? sealSplit[1] : containerJoined);
  const { number: containerNo, type: containerType } = splitContainer(containerRaw);
  const marks = printable(values.marks || data.marks || '');
  if (marks && marks.toLowerCase() !== containerRaw.toLowerCase()) {
    put(page, fonts, MARKS, marks.slice(0, 40));
  }

  if (containerType) put(page, fonts, CONTAINER_COUNT, `1 x ${containerType}`.slice(0, 20));

  const pieces = printable(values.pieces || data.pieces || '');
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

  const gross = formatWeight2(values.grossWeight || data.grossWeight || '');
  if (gross) put(page, fonts, GROSS, gross.slice(0, 24));
  const net = formatWeight2(values.netWeight || (data as { netWeight?: string }).netWeight || '');
  if (net) put(page, fonts, NET, net.slice(0, 24));
  const measurement = formatCbm2(
    values.measurement ||
      values.chargeableWeight ||
      (data as { measurement?: string }).measurement ||
      data.chargeableWeight ||
      '',
  );
  if (measurement) put(page, fonts, MEASUREMENT, measurement.slice(0, 16));

  const loadType = printable(
    values.loadType || (data as { loadType?: string }).loadType || '',
  ).toUpperCase();
  if (/^(FCL|LCL)$/.test(loadType)) put(page, fonts, LOAD_TYPE, loadType);
  else if (containerNo) put(page, fonts, LOAD_TYPE, 'FCL');

  const sob = printable(
    values.shippedOnBoardDate ||
      (data as { shippedOnBoardDate?: string }).shippedOnBoardDate ||
      values.onBoardDate ||
      '',
  );
  if (sob) put(page, fonts, SHIPPED_ON_BOARD, `SHIPPED ON BOARD : ${sob}`.slice(0, 40));
  if (terms) put(page, fonts, FREIGHT_TERMS, `FREIGHT ${terms}`);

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

  const issuePlace = printable(values.executedAt || data.executedAt || '');
  const issueDate = printable(
    values.dateOfIssue || values.issueDate || data.executedOn || values.executedOn || '',
  );
  const issue = [issuePlace, issueDate].filter(Boolean).join(': ');
  if (issue) put(page, fonts, ISSUE, issue.slice(0, 40));
}
