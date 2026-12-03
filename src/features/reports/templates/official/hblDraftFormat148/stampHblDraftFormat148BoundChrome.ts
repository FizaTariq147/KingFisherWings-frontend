import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat148Code } from './hblDraftFormat148.types';
import { isFormat148LegalGlyph } from './stampHblDraftFormat148Legal';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };
type Slot = { x: number; y: number; size: number; maxW: number };

const INK = rgb(0, 0, 0);

/** Bill of Lading No. value (pin PLMAAJEA00081 @380,794.8; label @302 + DRAFT @518.7 stay). */
export const FORMAT_148_BL_VALUE: Slot = { x: 380, y: 794.8, size: 8, maxW: 130 };
const BL_WIPE = { x: 378, y: 791, width: 135, height: 11 };

/** Parties. Floors H 725.5 / H 647.5 / H 569.5. */
const PARTY_STEP = 10.7;
const SHIPPER: Slot = { x: 22, y: 782.5, size: 8, maxW: 270 };
const CONSIGNEE: Slot = { x: 22, y: 704.5, size: 8, maxW: 270 };
const NOTIFY: Slot = { x: 22, y: 626.5, size: 8, maxW: 270 };
const SHIPPER_FLOOR = 730;
const CONSIGNEE_FLOOR = 652;
const NOTIFY_FLOOR = 574;

/** Agent at Destination (label @609.5 stays). */
const AGENT_ORG: Slot = { x: 301, y: 597.5, size: 8, maxW: 260 };
const AGENT_HUB: Slot = { x: 301, y: 586.7, size: 8, maxW: 260 };
const AGENT_CONTACT: Slot = { x: 301, y: 576, size: 8, maxW: 260 };
const AGENT_WIPE = { x: 299, y: 570, width: 275, height: 36 };

/** Routing. Labels @559.8 / @534.8 stay. */
const VESSEL: Slot = { x: 23, y: 547.8, size: 8, maxW: 130 };
const ORIGINALS: Slot = { x: 162, y: 547.8, size: 8, maxW: 130 };
const POL: Slot = { x: 23, y: 522.8, size: 8, maxW: 130 };
const POD: Slot = { x: 162, y: 523.3, size: 8, maxW: 130 };
const PAYABLE: Slot = { x: 301, y: 523.3, size: 8, maxW: 140 };
const FREIGHT_STATUS: Slot = { x: 448, y: 523.3, size: 8, maxW: 55 };
const SERVICE_TYPE: Slot = { x: 508, y: 523.3, size: 8, maxW: 55 };

/** Cargo. Headers @491.5 / @482.1 stay. */
const CARGO_STEP = 10.7;
const CARGO_FLOOR = 175;
const MARKS: Slot = { x: 20, y: 471.4, size: 8, maxW: 75 };
const PACKAGES: Slot = { x: 100, y: 471.4, size: 8, maxW: 60 };
const DESCRIPTION: Slot = { x: 163, y: 471.4, size: 8, maxW: 275 };
const GROSS: Slot = { x: 455.4, y: 471.4, size: 8, maxW: 50 };
const MEASUREMENT: Slot = { x: 527.6, y: 471.4, size: 8, maxW: 45 };

const TOTAL_CNTR_VALUE: Slot = { x: 89, y: 159.3, size: 8, maxW: 160 };
const TOTAL_GROSS_VALUE: Slot = { x: 106, y: 146.3, size: 8, maxW: 150 };
const ISSUE_DATE: Slot = { x: 274.2, y: 146.3, size: 8, maxW: 120 };
const SOB_DATE: Slot = { x: 402, y: 147.4, size: 8, maxW: 80 };
const CARRIER: Slot = { x: 302, y: 133.3, size: 8, maxW: 85 };
/** Org under "By" (pin FRESA DEMO INDIA @165,121.3). */
export const FORMAT_148_BY_ORG: Slot = { x: 165, y: 121.3, size: 8, maxW: 220 };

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
    .replace(/\s*(kgs?|cbm|m3|k)\s*$/i, '')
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

/** Pin style "0 (ZERO) & 1 copies". */
function formatOriginals(raw: string): string {
  const cleaned = printable(raw);
  if (!cleaned) return '';
  if (/copies/i.test(cleaned)) return cleaned.slice(0, 28);
  const num = Number(cleaned.replace(/[^\d]/g, ''));
  if (!Number.isFinite(num) || num < 0) return cleaned.slice(0, 28);
  const word = NUMBER_WORDS[num];
  return word ? `${num} (${word}) & 1 copies` : `${num} & 1 copies`;
}

function resolveFreightStatus(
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

function resolveMode(
  values: Record<string, string>,
  data: OfficialFaceData,
  containerRaw: string,
): string {
  const explicit = printable(
    values.loadType ||
      (data as { loadType?: string }).loadType ||
      values.mode ||
      values.serviceType ||
      data.containerType ||
      '',
  );
  const fromExplicit = explicit.match(/\b(FCL|LCL)\b/i)?.[1];
  if (fromExplicit) return fromExplicit.toUpperCase();
  if (containerRaw) return 'FCL';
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

export function stampHblDraftFormat148BlValue(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values?: Record<string, string> | null,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat148Code(face.code) || !data.entityBound) return;
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
  const bl = resolveBl(data, values);
  if (bl) put(page, fonts, FORMAT_148_BL_VALUE, bl.slice(0, 40));
}

/**
 * Pin demo glyphs to skip. Titles / DRAFT / labels / RECEIVED legal / bottom fine print stay.
 */
export function isFormat148PinDemoGlyph(
  x: number,
  y: number,
  size: number,
  text: string,
): boolean {
  const t = String(text || '').trim();
  if (!t) return false;
  if (isFormat148LegalGlyph(x, y, size)) return false;
  // Keep titles / DRAFT / Bill of Lading No. label.
  if (/^DRAFT$/i.test(t) || /BILL OF LADING/i.test(t) || /Combined Transport/i.test(t)) return false;
  if (/^Bill of Lading No/i.test(t) || /Not Negotiable/i.test(t)) return false;
  // Letterhead under logo (MUMBAI / INDIA / Phone / Email) — above Agent band.
  if (x >= 360 && y >= 690 && y <= 735 && size >= 7.5) return true;
  // Agent at Destination values (label @609.5 stays).
  if (x >= 300 && y >= 570 && y <= 605 && size >= 7.5) return true;
  // BL value (label @302,794.8 + DRAFT @518.7 stay).
  if (x >= 375 && x < 510 && y >= 790 && y <= 800) return true;
  // Shipper values (label @794.8 stays).
  if (x < 298 && y >= 745 && y <= 790) return true;
  // Consignee values (label @715.8 stays).
  if (x < 298 && y >= 675 && y <= 712) return true;
  // Notify values (label @638.5 stays).
  if (x < 298 && y >= 595 && y <= 635) return true;
  // Vessel / originals values @547.8 (labels @559.8 stay).
  if (y >= 543 && y <= 552) return true;
  // POL/POD/payable/status/type values @522–523 (labels @534.8 stay).
  if (y >= 518 && y <= 528) return true;
  // Cargo values (headers @491.5 / @482.1 stay). Description notes FREIGHT PREPAID too.
  if (y >= 430 && y <= 478) return true;
  // Totals / issue / SOB values.
  if (y >= 142 && y <= 165 && !/^Total CNTR/i.test(t) && !/^Total Gross/i.test(t) && !/^Place and Date/i.test(t) && !/^Shipped$/i.test(t) && !/^On$/i.test(t) && !/^Board$/i.test(t) && t !== ':') {
    return true;
  }
  // Carrier CMA CGM @302,133.3 (Signed on Behalf label stays).
  if (x >= 300 && y >= 128 && y <= 138 && size >= 7.5) return true;
  // By FRESA org @165,121.3 ("By" @149 + By Authorise Signatory @394 stay).
  if (x >= 160 && x < 390 && y >= 116 && y <= 126 && size >= 7.5) return true;
  return false;
}

export function stampHblDraftFormat148BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat148Code(face.code)) return;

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

  const bl = resolveBl(data, values);
  if (bl) put(page, fonts, FORMAT_148_BL_VALUE, bl.slice(0, 40));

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

  const payable = printable(
    values.freightPayableAt || (data as { freightPayableAt?: string }).freightPayableAt || '',
  );
  if (payable) put(page, fonts, PAYABLE, payable.slice(0, 32));

  const status = resolveFreightStatus(values, data);
  if (status) put(page, fonts, FREIGHT_STATUS, status);

  const containerJoined = printable(values.containerNo || data.containerNo || '');
  const sealSplit = containerJoined.match(/^(.*?)\s*\/\s*SEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const containerRaw = printable(sealSplit ? sealSplit[1] : containerJoined);
  const { number: containerNo, type: containerType } = splitContainer(containerRaw);

  const mode = resolveMode(values, data, containerRaw);
  if (mode) put(page, fonts, SERVICE_TYPE, mode.slice(0, 12));

  const seal = printable(
    values.sealNo || (data as { sealNo?: string }).sealNo || (sealSplit ? sealSplit[2] : ''),
  );
  const marksLines: string[] = [];
  if (containerNo) marksLines.push(containerNo);
  if (seal) marksLines.push(`Seal ${seal}`);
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
  const terms = resolveFreightStatus(values, data);
  const descParts: string[] = [];
  if (pieces && commodity) {
    const hasUnit = /\b(PACKAGES?|PKGS?|CTNS?|CARTONS?|PALLETS?|PCS|PIECES?)\b/i.test(pieces);
    const stc = /^STC\s*:/i.test(commodity) ? commodity : `STC: ${commodity}`;
    descParts.push(`${pieces}${hasUnit ? '' : ' PACKAGES'} OF ${stc}`);
  } else if (commodity) {
    descParts.push(/^STC\s*:/i.test(commodity) ? commodity : `STC: ${commodity}`);
  } else if (pieces) {
    descParts.push(pieces);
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
      CARGO_FLOOR,
      CARGO_STEP,
    );
  }

  const gross = formatNumber3(values.grossWeight || data.grossWeight || '');
  if (gross) put(page, fonts, GROSS, `${gross} K`.slice(0, 20));
  const measurement = formatNumber3(
    values.measurement ||
      values.chargeableWeight ||
      (data as { measurement?: string }).measurement ||
      data.chargeableWeight ||
      '',
  );
  if (measurement) put(page, fonts, MEASUREMENT, `${measurement} CBM`.slice(0, 16));

  if (containerNo && containerType) {
    put(page, fonts, TOTAL_CNTR_VALUE, `1X${containerType}`.replace(/\s+/g, ''));
  }
  if (gross) put(page, fonts, TOTAL_GROSS_VALUE, `${gross} KGS`.slice(0, 24));

  const issueDate = printable(
    values.dateOfIssue || values.issueDate || data.executedOn || values.executedOn || '',
  );
  if (issueDate) put(page, fonts, ISSUE_DATE, `/ ${issueDate}`.slice(0, 28));

  const sob = printable(
    values.shippedOnBoardDate ||
      (data as { shippedOnBoardDate?: string }).shippedOnBoardDate ||
      values.onBoardDate ||
      '',
  );
  if (sob) put(page, fonts, SOB_DATE, sob.slice(0, 20));

  // Signed on Behalf of the Carrier: vessel/carrier name when explicit.
  const carrierName = printable(data.carrier || values.carrier || '');
  if (carrierName && !/\//.test(carrierName)) {
    put(page, fonts, CARRIER, carrierName.slice(0, 32));
  } else if (vessel) {
    const first = vessel.split(/[/\s]+/).filter(Boolean).slice(0, 2).join(' ');
    if (first) put(page, fonts, CARRIER, first.slice(0, 32));
  }

  if (org) put(page, fonts, FORMAT_148_BY_ORG, org.slice(0, 60), true);
}
