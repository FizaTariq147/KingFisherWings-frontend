import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat129Code } from './hblDraftFormat129.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };
type Slot = { x: number; y: number; size: number; maxW: number };

/** Pin strokes and text are pure black. */
const INK = rgb(0, 0, 0);

/**
 * Pin "Bill of Lading No." value @385,798.3 (label @321.6). Sits between the
 * title floor (H 809.5) and the chip floor (H 793.5), right of the label.
 */
const BL_VALUE: Slot = { x: 385, y: 798.3, size: 8, maxW: 185 };
const BL_WIPE = { x: 384, y: 794.3, width: 188, height: 11.5 };

/**
 * Party value cells — pin lines @23, 10.8pt leading, size 8 regular, left of
 * V 299.5. Shipper stays above H 724.5, Consignee above H 651.5, Notify above
 * the routing floor H 577.5.
 */
const SHIPPER: Slot = { x: 23, y: 786.5, size: 8, maxW: 268 };
const CONSIGNEE: Slot = { x: 23, y: 702.5, size: 8, maxW: 268 };
const NOTIFY: Slot = { x: 23, y: 628.5, size: 8, maxW: 268 };
const PARTY_STEP = 10.8;

/** Routing value cells (pin value rows @553.5 / @517.5, size 8). */
const PLACE_RECEIPT: Slot = { x: 23, y: 553.5, size: 8, maxW: 160 };
const PORT_LOADING: Slot = { x: 189, y: 553.5, size: 8, maxW: 175 };
const VESSEL: Slot = { x: 372, y: 553.5, size: 8, maxW: 134 };
const VOYAGE: Slot = { x: 511, y: 553.5, size: 8, maxW: 62 };
const PORT_DISCHARGE: Slot = { x: 23, y: 517.5, size: 8, maxW: 160 };
const PLACE_DELIVERY: Slot = { x: 189, y: 517.5, size: 8, maxW: 175 };
const ORIGINALS_ROUTING: Slot = { x: 372, y: 517.5, size: 8, maxW: 134 };
const SERVICE_TYPE: Slot = { x: 511, y: 517.5, size: 8, maxW: 62 };

/** Cargo particulars row (pin @467.4 size 8 — containers / count / description / gross). */
const CARGO_Y = 467.4;
const CARGO_STEP = 10.8;
const CARGO_CONTAINER: Slot = { x: 25, y: CARGO_Y, size: 8, maxW: 76 };
const CARGO_COUNT: Slot = { x: 105, y: CARGO_Y, size: 8, maxW: 66 };
const CARGO_DESCRIPTION: Slot = { x: 174, y: CARGO_Y, size: 8, maxW: 256 };
const CARGO_GROSS: Slot = { x: 435.9, y: CARGO_Y, size: 8, maxW: 84 };
const CARGO_MEASUREMENT: Slot = { x: 523.1, y: CARGO_Y, size: 8, maxW: 50 };
/** Floor for stacked container / seal / marks lines (above H 269). */
const CARGO_FLOOR = 275;

/** "Total No. of Containers" value (pin @133,260.7 size 7). */
const CONTAINERS_WORDS: Slot = { x: 133, y: 260.7, size: 7, maxW: 200 };

/** Signature / freight column (right of V 295.5). */
const ORIGINALS_SIGNED: Slot = { x: 422, y: 249.4, size: 8, maxW: 148 };
const FREIGHT_TERMS: Slot = { x: 425, y: 229.4, size: 8, maxW: 145 };
const FREIGHT_DESTINATION: Slot = { x: 425, y: 212.4, size: 8, maxW: 145 };
const BY_LABEL: Slot = { x: 300, y: 177.4, size: 8, maxW: 14 };
/** Org name above the signature underline (pin FRESA DEMO… @315,177.4 → V of "(as agents only)" @507). */
const BY_ORG: Slot = { x: 315, y: 177.4, size: 8, maxW: 188 };
const PLACE_DATE_ISSUE: Slot = { x: 391, y: 97.5, size: 8, maxW: 180 };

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
  while (fit > 5 && font.widthOfTextAtSize(text, fit) > maxW) fit -= 0.25;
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
 * One value run. The pin demo glyph under it is skipped in the face loop
 * (`isFormat129PinDemoGlyph`), so no white wipe is needed — wiping here could
 * nick the section rules.
 */
function put(
  page: PDFPage,
  fonts: FaceFonts,
  slot: Slot,
  text: string,
  bold = false,
  align: 'left' | 'right' = 'left',
): void {
  const cleaned = printable(text).slice(0, 96);
  if (!cleaned) return;
  const font = bold && fonts.latinBold ? fonts.latinBold : fonts.latin;
  const size = fitSize(font, cleaned, slot.size, slot.maxW);
  const draw = fitText(font, cleaned, size, slot.maxW);
  const width = font.widthOfTextAtSize(draw, size);
  page.drawText(draw, {
    x: align === 'right' ? slot.x - width : slot.x,
    y: slot.y,
    size,
    font,
    color: INK,
  });
}

/** Multi-line party cell at the pin 10.8pt leading, clipped above `floorY`. */
function putLines(
  page: PDFPage,
  fonts: FaceFonts,
  slot: Slot,
  lines: string[],
  maxLines: number,
  floorY: number,
): void {
  const live = lines.map((l) => printable(l)).filter(Boolean);
  let y = slot.y;
  let drawn = 0;
  for (const line of live) {
    if (drawn >= maxLines || y < floorY) break;
    put(page, fonts, { ...slot, y }, line.slice(0, 80));
    y -= PARTY_STEP;
    drawn += 1;
  }
}

/** Container-table gross: pin shows "22,700.000 KGS" (3 decimals + unit). */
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

function formatMeasurementCbm(raw: string): string {
  const cleaned = printable(raw);
  if (!cleaned) return '';
  if (/cbm/i.test(cleaned)) return cleaned;
  return `${cleaned} CBM`;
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

/** Type of Service is FCL/LCL (pin FCL) — never incoterm / freight terms. */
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
  if (containerRaw && /\b[A-Z]{4}\d{7}\b/.test(containerRaw)) return 'FCL';
  if (
    explicit &&
    !/\b(PREPAID|COLLECT|FREIGHT|FOB|CIF|CFR|EXW|FCA|CPT|CIP|DAP|DPU|DDP)\b/i.test(explicit)
  ) {
    return explicit.slice(0, 8);
  }
  return '';
}

/** Org name for the signature line — never Fresa identity. */
function orgName(data: OfficialFaceData): string {
  const name = printable(data.companyName || '');
  return name && !/fresa/i.test(name) ? name : '';
}

/** Pin "FREIGHT COLLECT" / "FREIGHT PREPAID" — only when the record says so. */
function resolveFreightTerms(
  values: Record<string, string>,
  data: OfficialFaceData,
): string {
  const raw = printable(
    values.freightTerms ||
      (data as { freightTerms?: string }).freightTerms ||
      values.prepaidMark ||
      data.prepaidMark ||
      '',
  );
  if (/collect/i.test(raw)) return 'FREIGHT COLLECT';
  if (/prepaid/i.test(raw)) return 'FREIGHT PREPAID';
  return '';
}

/** B/L live value (data-only so the late page-loop restamp works). */
function resolveBl(data: OfficialFaceData, values?: Record<string, string> | null): string {
  return printable(values?.hblNo || data.hblNo || '');
}

function wipeBl(page: PDFPage, frame?: PageFrame | null): void {
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
}

/**
 * Restamp the B/L No. value after logo / section restroke (page-loop has `data`
 * only). BoundChrome only wipes this cell so the value is stamped exactly once.
 */
export function stampHblDraftFormat129BlValue(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values?: Record<string, string> | null,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat129Code(face.code) || !data.entityBound) return;
  wipeBl(page, frame);
  const hbl = resolveBl(data, values);
  if (hbl) put(page, fonts, BL_VALUE, hbl.slice(0, 40), true);
}

/**
 * Pin glyphs that must NOT be painted from the face for FORMAT_129.
 *
 * Always (bound or not): the Fresa issuer address crumbs under the logo and the
 * "FRESA DEMO…" signature org — Fresa identity is never copied.
 * Bound only: pin demo B/L, parties, routing, cargo row, freight values, issue
 * place, status chip — live values are stamped (or the cell stays empty).
 * Pin static labels (Shipper / Consignee / Notify / Agent at Destination /
 * routing + cargo headers / Freight … : / Signed … / By Authorise Signatory /
 * (as agents only)) are never matched here.
 */
export function isFormat129PinDemoGlyph(
  x: number,
  y: number,
  size: number,
  text: string,
  entityBound: boolean,
): boolean {
  const t = String(text || '').trim();
  if (!t) return false;
  // Fresa issuer crumbs right of V 299.5 under the logo (406, 4TH FLOOR… / MUMBAI / 400001,).
  if (x >= 300 && y >= 686 && y <= 718) return true;
  // Pin signature org "FRESA DEMO INDIA PVT LTD" @315,177.4 (before "(as agents only)").
  if (x >= 308 && x < 500 && y >= 172 && y <= 183) return true;
  if (!entityBound) return false;

  const isLabel =
    /^(Shipper|Consignee|Notify|Agent at Destination|Bill of Lading No\.?)/i.test(t);
  // B/L value (label @321.6 is left of 380).
  if (x >= 380 && y >= 795 && y <= 803) return true;
  // Shipper values (label @798.5 above, H 724.5 below).
  if (!isLabel && x < 296 && y > 726 && y < 797) return true;
  // Consignee values (label @715.5 above, H 651.5 below).
  if (!isLabel && x < 296 && y >= 654 && y <= 713) return true;
  // Notify cell is empty on the pin — never leave anything in it.
  if (!isLabel && x < 296 && y >= 580 && y <= 640) return true;
  // Routing value rows (labels @567.5 / @529.5).
  if (y >= 548 && y <= 558) return true;
  if (y >= 512 && y <= 522) return true;
  // Cargo particulars row.
  if (y >= 462 && y <= 472) return true;
  // "ONE(1X40' FLAT) CONTAINER ONLY" (size 7) beside "Total No. of Containers".
  if (size <= 7.5 && x >= 120 && x <= 340 && y >= 257 && y <= 264) return true;
  // Originals beside "Number of Original BL/Copies" (@422,249.4).
  if (x >= 415 && y >= 245 && y <= 254) return true;
  // Freight Prepaid / Collect + Freight Destination values.
  if (x >= 420 && ((y >= 226 && y <= 233) || (y >= 209 && y <= 216))) return true;
  // Place and Date of Issue value (MUMBAI @391,97.5).
  if (x >= 385 && x < 500 && y >= 94 && y <= 101) return true;
  // Status chip "CREATED" @526.8,137.3 (document status — not record data).
  if (x >= 515 && y >= 134 && y <= 141) return true;
  return false;
}

/**
 * FORMAT_129: "By" signature label always (pin glyph is skipped by the generic
 * ocean rule); B/L wipe + parties, routing, cargo, freight values, org signature
 * and place/date when bound. Org chrome lives ONLY under the logo (issuer) and
 * on the signature line — the pin's Agent at Destination cell is EMPTY and stays
 * empty. No Printed By, no Fresa identity.
 */
export function stampHblDraftFormat129BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat129Code(face.code)) return;

  // Signature: "By" label always; "By {org}" when bound (pin had Fresa demo org).
  put(page, fonts, BY_LABEL, 'By');
  if (!data.entityBound) return;
  const org = orgName(data);
  if (org) put(page, fonts, BY_ORG, org, true);

  wipeBl(page, frame);

  putLines(page, fonts, SHIPPER, data.shipperLines || [], 6, 727.5);
  putLines(page, fonts, CONSIGNEE, data.consigneeLines || [], 5, 654);
  putLines(page, fonts, NOTIFY, data.notifyLines || [], 5, 580);

  const pol = printable(
    data.portOfLoading ||
      values.portOfLoading ||
      data.departure ||
      values.departure ||
      values.pol ||
      '',
  );
  const pod = printable(
    data.portOfDischarge ||
      values.portOfDischarge ||
      data.destination ||
      values.destination ||
      values.pod ||
      '',
  );
  const receipt = printable(data.placeOfReceipt || values.placeOfReceipt || pol || '');
  if (receipt) put(page, fonts, PLACE_RECEIPT, receipt.slice(0, 48));
  if (pol) put(page, fonts, PORT_LOADING, pol.slice(0, 48));

  const vesselRaw = printable(
    data.flightDate ||
      values.flightDate ||
      data.carrier ||
      values.carrier ||
      data.byCarrier ||
      values.vesselFlight ||
      '',
  );
  const vesselParts = vesselRaw.split(/\s*\/\s*/);
  if (vesselParts[0]) put(page, fonts, VESSEL, vesselParts[0].slice(0, 40));
  if (vesselParts[1]) put(page, fonts, VOYAGE, vesselParts[1].slice(0, 20));

  if (pod) put(page, fonts, PORT_DISCHARGE, pod.slice(0, 48));
  const delivery = printable(data.placeOfDelivery || values.placeOfDelivery || pod || '');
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
  if (originals) {
    put(page, fonts, ORIGINALS_ROUTING, originals);
    put(page, fonts, ORIGINALS_SIGNED, originals);
  }

  // Cargo particulars.
  const containerJoined = printable(values.containerNo || data.containerNo || '');
  const sealSplit = containerJoined.match(/^(.*?)\s*\/\s*SEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const containerRaw = printable(sealSplit ? sealSplit[1] : containerJoined);
  const seal = printable(
    values.sealNo || (data as { sealNo?: string }).sealNo || (sealSplit ? sealSplit[2] : ''),
  );
  const containerCodes = containerRaw.match(/\b[A-Z]{4}\d{7}\b/g) || [];
  const containerNumber = containerCodes[0] || containerRaw.split(/\s+-\s+/)[0] || '';
  const typeMatch = containerRaw.match(
    /\b(\d{2}['’]?\s*(?:DC|HC|OT|FL|RF|FLAT|GP|HQ|DV|RH|FR|TK)\b)/i,
  );
  const containerType = typeMatch ? typeMatch[1].toUpperCase().replace(/’/g, "'") : '';

  const marks = printable(values.marks || data.marks || '');
  const col1 = [containerNumber, seal, marks].filter(Boolean);
  let y1 = CARGO_Y;
  for (const entry of col1) {
    if (y1 < CARGO_FLOOR) break;
    put(page, fonts, { ...CARGO_CONTAINER, y: y1 }, entry.slice(0, 32));
    y1 -= CARGO_STEP;
  }

  if (containerNumber && containerType) {
    const count = Math.max(1, new Set(containerCodes).size);
    put(page, fonts, CARGO_COUNT, `${count} X ${containerType}`);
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
  const descParts = [
    pieces ? formatPackages(pieces) : '',
    commodity ? `${pieces ? 'OF ' : ''}${commodity}` : '',
  ].filter(Boolean);
  if (descParts.length) put(page, fonts, CARGO_DESCRIPTION, descParts.join(' ').slice(0, 96));

  const gross = formatGrossKg(values.grossWeight || data.grossWeight || '');
  if (gross) put(page, fonts, CARGO_GROSS, gross.slice(0, 24));

  const measurement = formatMeasurementCbm(
    values.measurement ||
      (data as { measurement?: string }).measurement ||
      values.chargeableWeight ||
      data.chargeableWeight ||
      '',
  );
  if (measurement) put(page, fonts, CARGO_MEASUREMENT, measurement.slice(0, 16));

  // Type of Service — FCL/LCL only.
  const mode = resolveMode(values, data, containerRaw);
  if (mode) put(page, fonts, SERVICE_TYPE, mode);

  // "Total No. of Containers" value — only the record's own words, never invented.
  const containersWords = printable(values.containersInWords || data.containersInWords || '');
  if (containersWords) put(page, fonts, CONTAINERS_WORDS, containersWords.slice(0, 64));

  // Freight terms + destination (pin Freight Prepaid / Collect :, Freight Destination :).
  const terms = resolveFreightTerms(values, data);
  if (terms) put(page, fonts, FREIGHT_TERMS, terms);
  const freightAt = printable(
    values.freightPayableAt || (data as { freightPayableAt?: string }).freightPayableAt || delivery || pod,
  );
  if (freightAt) put(page, fonts, FREIGHT_DESTINATION, freightAt.slice(0, 48));

  // Place and Date of Issue (pin "MUMBAI" city only).
  const issuePlace = printable(values.executedAt || data.executedAt || '');
  const issueDate = printable(
    values.dateOfIssue || values.issueDate || data.executedOn || values.executedOn || '',
  );
  const issue = [issuePlace, issueDate].filter(Boolean).join(' ');
  if (issue) put(page, fonts, PLACE_DATE_ISSUE, issue.slice(0, 48));
}
