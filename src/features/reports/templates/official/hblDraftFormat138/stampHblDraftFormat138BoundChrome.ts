import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isFresaIdentityText } from '../officialBranding';
import { isHblDraftFormat138Code } from './hblDraftFormat138.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };
type Slot = { x: number; y: number; size: number; maxW: number };

/** Pin strokes and text are pure black. */
const INK = rgb(0, 0, 0);

/** Bill of Lading value (pin PLMAAJEA… @488,811.3 size 10, right of V 299.5, no rule nearby). */
export const FORMAT_138_BL_VALUE: Slot = { x: 488, y: 811.3, size: 10, maxW: 85 };
const BL_WIPE = { x: 486, y: 808, width: 88, height: 14 };

/** Party value cells (pin 8pt @23, 10.8pt leading). */
const PARTY_STEP = 10.8;
const SHIPPER: Slot = { x: 23, y: 798.5, size: 8, maxW: 270 };
const CONSIGNEE: Slot = { x: 23, y: 725.5, size: 8, maxW: 270 };
const NOTIFY: Slot = { x: 23, y: 650.5, size: 8, maxW: 270 };
/** Lowest allowed baseline per party (cell floors H 746.5 / H 671.5 / H 593.5). */
const SHIPPER_FLOOR = 750;
const CONSIGNEE_FLOOR = 675;
const NOTIFY_FLOOR = 598;

/** Routing value rows (pin @571.5 / @546.5). */
const PLACE_RECEIPT: Slot = { x: 22, y: 571.5, size: 8, maxW: 130 };
const POL: Slot = { x: 164, y: 571.5, size: 8, maxW: 130 };
/** DATOS DEL TRANPORTISTA value — blank on the pin ("null" is never stamped). */
const DATOS: Slot = { x: 302, y: 571.5, size: 8, maxW: 270 };
const POD: Slot = { x: 22, y: 546.5, size: 7, maxW: 130 };
const PLACE_DELIVERY: Slot = { x: 164, y: 546.5, size: 8, maxW: 130 };

/** Cargo body (pin @507.4 under header labels @531.5 / H 540.5). */
const CARGO_Y = 507.4;
const CARGO_STEP = 10.7;
const CARGO_FLOOR = 215;
const MARKS: Slot = { x: 24, y: CARGO_Y, size: 8, maxW: 130 };
const PACKAGES: Slot = { x: 164, y: CARGO_Y, size: 8, maxW: 250 };
const DESCRIPTION: Slot = { x: 164, y: CARGO_Y, size: 8, maxW: 255 };
const GROSS: Slot = { x: 430.9, y: CARGO_Y, size: 8, maxW: 70 };
const MEASUREMENT: Slot = { x: 514.3, y: CARGO_Y, size: 8, maxW: 55 };
/** Container / seal lines under the marks (only when a record carries them). */
const CONTAINER_LINES: Slot[] = [
  { x: 24, y: 496.7, size: 8, maxW: 130 },
  { x: 24, y: 486, size: 8, maxW: 130 },
];
/** Freight terms under the description (pin FREIGHT PREPAID @164,475.3). */
const TERMS_Y = 475.3;

/** Consol Number (pin run "Consol Number: CEXP190150" @23,187.4). */
const CONSOL: Slot = { x: 23, y: 187.4, size: 8, maxW: 270 };
/** TYPE OF SERVICES value (pin FCL @303,173.4). */
const TYPE_SERVICE: Slot = { x: 303, y: 173.4, size: 8, maxW: 120 };
/** Terms mark mid-left (pin FREIGHT PREPAID @23,167.4). */
const TERMS_MARK: Slot = { x: 23, y: 167.4, size: 8, maxW: 200 };

/** DELIVERY AGENT block (pin Fresa Dubai stack @87.5 / 76.7 / 66) — org destination contact. */
const DA_COMPANY: Slot = { x: 23, y: 87.5, size: 8, maxW: 270 };
const DA_HUB: Slot = { x: 23, y: 76.7, size: 8, maxW: 270 };
const DA_CONTACT: Slot = { x: 23, y: 66, size: 8, maxW: 270 };

/** Bottom PLACE(S) OF ACCEPTANCE / PLACE OF DELIVERY values (pin @24 / @161, y 24.4). */
const PLACE_ACCEPT: Slot = { x: 24, y: 24.4, size: 8, maxW: 130 };
const PLACE_DELIVER_BOTTOM: Slot = { x: 161, y: 24.4, size: 8, maxW: 130 };

function printable(text: string): string {
  return String(text || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Literal "null"/"undefined" placeholders are never stamped. */
function clean(text: string): string {
  const out = printable(text);
  return /^(null|undefined|n\/a)$/i.test(out) ? '' : out;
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
 * (`isFormat138PinDemoGlyph`), so no white wipe is needed — wiping could nick rules.
 */
function put(page: PDFPage, fonts: FaceFonts, slot: Slot, text: string): void {
  const cleaned = clean(text).slice(0, 140);
  if (!cleaned) return;
  const font = fonts.latin;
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
): number {
  let y = slot.y;
  let last = slot.y + step;
  for (const raw of lines) {
    const line = clean(raw);
    if (!line) continue;
    if (y < floorY) break;
    put(page, fonts, { ...slot, y }, line.slice(0, 110));
    last = y;
    y -= step;
  }
  return last;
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

/** Pin figures are 3-decimal numbers with thousands grouping ("18,000.000"). */
function formatNumber3(raw: string): string {
  const num = parseNumber(raw);
  if (num === null) return printable(raw).replace(/\s*(kgs?|cbm|m3)\s*$/i, '');
  return num.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
}

function formatPackages(raw: string): string {
  const cleaned = printable(raw);
  if (!cleaned) return '';
  return /\b(PACKAGES?|PKGS?|CTNS?|CARTONS?|PALLETS?|PCS|PIECES?)\b/i.test(cleaned)
    ? cleaned
    : `${cleaned} PACKAGES`;
}

/** Pin TYPE OF SERVICES is "FCL" — explicit FCL/LCL, else FCL when a container is present. */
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
  if (containerRaw && /\b\d{2}'?\s*(?:DC|HC|OT|FL|RF|FLAT|GP|HQ|DV|RH)?\b/i.test(containerRaw)) {
    return 'FCL';
  }
  if (
    explicit &&
    !/\b(PREPAID|COLLECT|FREIGHT|FOB|CIF|CFR|EXW|FCA|CPT|CIP|DAP|DPU|DDP)\b/i.test(explicit)
  ) {
    return explicit.slice(0, 8);
  }
  return '';
}

/** Explicit freight terms only (live prepaidMark / incoterm) — never invented. */
function resolveFreightTerms(
  values: Record<string, string> | null | undefined,
  data: OfficialFaceData,
): string {
  const raw = printable(
    values?.prepaidMark || data.prepaidMark || values?.incoterm || values?.freightTerms || '',
  );
  if (/COLLECT/i.test(raw)) return 'FREIGHT COLLECT';
  if (/PREPAID/i.test(raw)) return 'FREIGHT PREPAID';
  return '';
}

function resolveBl(data: OfficialFaceData, values?: Record<string, string> | null): string {
  return clean(values?.hblNo || data.hblNo || '');
}

/** Org name for the Delivery Agent block — never Fresa / demo identity. */
function resolveOrgName(data: OfficialFaceData): string {
  const name = printable(data.companyName || '');
  if (!name || isFresaIdentityText(name) || /^company$/i.test(name)) return '';
  return name.slice(0, 48);
}

function wipeBl(page: PDFPage, frame?: PageFrame | null): void {
  wipe(page, BL_WIPE.x, BL_WIPE.y, BL_WIPE.width, BL_WIPE.height, frame);
}

/**
 * Restamp the BL value after logo / section restroke (page-loop has `data` only).
 * BoundChrome only wipes the cell so the value is stamped exactly once.
 */
export function stampHblDraftFormat138BlValue(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values?: Record<string, string> | null,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat138Code(face.code) || !data.entityBound) return;
  wipeBl(page, frame);
  const bl = resolveBl(data, values);
  if (bl) put(page, fonts, FORMAT_138_BL_VALUE, bl.slice(0, 40));
}

/** Static AGENTE DESPACHANTE label (pin @302,662.5 size 8) — shares the letterhead band. */
const AGENT_LABEL: Slot = { x: 302, y: 662.5, size: 8, maxW: 120 };

/** Face glyph for the AGENTE DESPACHANTE label — restamped late by `stampHblDraftFormat138AgentLabel`. */
export function isFormat138AgentLabelGlyph(x: number, y: number, text: string): boolean {
  return (
    /^AGENTE DESPACHANTE$/i.test(String(text || '').trim()) &&
    x >= 300 &&
    x <= 304 &&
    y >= 660 &&
    y <= 665
  );
}

/**
 * Safety restamp: letterhead wipes previously nicked AGENTE DESPACHANTE (@302,662.5).
 * Company is now @650 (below the label), but restamp once after branding so a wipe nick
 * cannot erase it. The cell stays value-empty (empty on the pin).
 */
export function stampHblDraftFormat138AgentLabel(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
): void {
  if (!isHblDraftFormat138Code(face.code)) return;
  put(page, fonts, AGENT_LABEL, 'AGENTE DESPACHANTE');
}

/**
 * Pin face glyphs that must NOT be painted from the face for FORMAT_138.
 *
 * Always (bound or not): every pin DEMO VALUE — shipper / consignee / notify stacks, the BL
 * number, the DATOS "null", routing values, the cargo row + description + terms, the whole
 * "Consol Number: CEXP…" run, TYPE FCL, the mid-left FREIGHT PREPAID mark, the FRESA DEMO DUBAI
 * Delivery Agent stack and the bottom place-of-acceptance value. Fresa demo data is never
 * copied; cells stay empty when there is no record. Pin static labels (SHIPPER / CONSIGNEE /
 * NOTIFY / AGENTE DESPACHANTE / CARTA PORTE / routing labels / cargo headers / SHIPPED ON BOARD /
 * TYPE OF SERVICES / FREIGHT AND CHARGES / DELIVERY AGENT / AS CARRIER / PLACE(S) OF ACCEPTANCE /
 * PLACE OF DELIVERY) are never matched here.
 */
export function isFormat138PinDemoGlyph(
  x: number,
  y: number,
  size: number,
  text: string,
): boolean {
  const t = String(text || '').trim();
  if (!t) return false;
  void size;
  // Shipper values (label @812.5 stays).
  if (x < 298 && y >= 770 && y <= 802) return true;
  // Consignee values (label @737.5 stays).
  if (x < 298 && y >= 698 && y <= 730) return true;
  // Notify values (label @662.5 stays).
  if (x < 298 && y >= 620 && y <= 655) return true;
  // BL value (CARTA PORTE title @303,809.2 stays).
  if (x >= 470 && y >= 805 && y <= 816) return true;
  // Routing values: Place of Receipt / Port of Loading @571.5 and DATOS "null" (labels @585.5 stay).
  if (y >= 568 && y <= 575 && (x < 298 || /null/i.test(t))) return true;
  // Port of Discharge / Place of Delivery values @546.5 (labels @558.5 stay).
  if (x < 298 && y >= 543 && y <= 550) return true;
  // Cargo row + description + terms (headers @531.5 / @520.7 stay).
  if (y >= 460 && y <= 512) return true;
  // "Consol Number: CEXP190150" (TYPE OF SERVICES @303,186.4 stays — different column).
  if (x < 298 && y >= 184 && y <= 191) return true;
  // TYPE OF SERVICES value "FCL" (label @186.4 / FREIGHT AND CHARGES @159.4 stay).
  if (x >= 300 && y >= 170 && y <= 177) return true;
  // Mid-left FREIGHT PREPAID terms mark (SHIPPED ON BOARD @202.5 stays).
  if (x < 298 && y >= 164 && y <= 171) return true;
  // DELIVERY AGENT Fresa Dubai stack (label @101.5 stays).
  if (x < 298 && y >= 60 && y <= 95) return true;
  // Bottom PLACE(S) OF ACCEPTANCE value (labels @37.5 stay).
  if (x < 298 && y >= 21 && y <= 29) return true;
  return false;
}

/**
 * FORMAT_138: every pin demo cell is dropped (see `isFormat138PinDemoGlyph`); live values
 * stamp only when the record is bound. Place of Receipt / Place of Delivery (top) /
 * AGENTE DESPACHANTE / DATOS DEL TRANPORTISTA are EMPTY on the pin — explicit live values only
 * (never the literal "null"). The org letterhead under the logo is owned by the branding slots;
 * the DELIVERY AGENT block is stamped here with the same org data (never Fresa). No Printed By.
 */
export function stampHblDraftFormat138BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat138Code(face.code)) return;

  // BL cell: wipe only here, value stamped once by `stampHblDraftFormat138BlValue`.
  wipeBl(page, frame);

  if (!data.entityBound) return;

  putLines(page, fonts, SHIPPER, data.shipperLines || [], SHIPPER_FLOOR);
  putLines(page, fonts, CONSIGNEE, data.consigneeLines || [], CONSIGNEE_FLOOR);
  putLines(page, fonts, NOTIFY, data.notifyLines || [], NOTIFY_FLOOR);

  const pol = clean(
    data.portOfLoading ||
      values.portOfLoading ||
      data.departure ||
      values.departure ||
      values.pol ||
      '',
  );
  const pod = clean(
    data.portOfDischarge ||
      values.portOfDischarge ||
      data.destination ||
      values.destination ||
      values.pod ||
      '',
  );
  // Top Place of Receipt / Place of Delivery are empty on the pin — explicit values only.
  const receiptExplicit = clean(data.placeOfReceipt || values.placeOfReceipt || '');
  const deliveryExplicit = clean(data.placeOfDelivery || values.placeOfDelivery || '');

  if (receiptExplicit) put(page, fonts, PLACE_RECEIPT, receiptExplicit.slice(0, 48));
  if (pol) put(page, fonts, POL, pol.slice(0, 48));
  if (pod) put(page, fonts, POD, pod.slice(0, 48));
  if (deliveryExplicit) put(page, fonts, PLACE_DELIVERY, deliveryExplicit.slice(0, 48));

  // DATOS DEL TRANPORTISTA: blank unless an explicit carrier NAME exists. `data.carrier` /
  // `vesselFlight` carry vessel + voyage ("CMA CGM / 8887"), not a carrier name — never used here.
  const carrierName = clean(
    values.carrierName || (data as { carrierName?: string }).carrierName || '',
  );
  if (carrierName) put(page, fonts, DATOS, carrierName.slice(0, 48));

  // Cargo row.
  const containerJoined = printable(values.containerNo || data.containerNo || '');
  const sealSplit = containerJoined.match(/^(.*?)\s*\/\s*SEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const containerRaw = printable(sealSplit ? sealSplit[1] : containerJoined);
  const seal = printable(
    values.sealNo || (data as { sealNo?: string }).sealNo || (sealSplit ? sealSplit[2] : ''),
  );
  const pieces = printable(values.pieces || data.pieces || '');
  const packages = pieces ? formatPackages(pieces).slice(0, 24) : '';
  const grossFigure = formatNumber3(values.grossWeight || data.grossWeight || '');
  const measurementFigure = formatNumber3(
    values.measurement || (data as { measurement?: string }).measurement || '',
  );
  const grossText = grossFigure ? `${grossFigure} KGS` : '';
  const measurementText = measurementFigure ? `${measurementFigure} CBM` : '';

  const marks = printable(values.marks || data.marks || '');
  if (marks && marks.toLowerCase() !== containerRaw.toLowerCase()) {
    put(page, fonts, MARKS, marks.slice(0, 80));
  }
  if (packages) put(page, fonts, PACKAGES, packages);
  if (grossText) put(page, fonts, GROSS, grossText.slice(0, 24));
  if (measurementText) put(page, fonts, MEASUREMENT, measurementText.slice(0, 24));

  // Container / seal under the marks (pin has none — only live data).
  const containerLine = containerRaw ? containerRaw.replace(/\s+[-\u2013]\s+/g, ' / ') : '';
  const sealLine = seal ? `SEAL: ${seal}` : '';
  [containerLine, sealLine].forEach((line, index) => {
    if (line) put(page, fonts, CONTAINER_LINES[index], line.slice(0, 60));
  });

  // Description (STC: prefix) under the packages + explicit freight terms line.
  const commodity = printable(
    values.nature ||
      data.nature ||
      values.handling ||
      data.handling ||
      values.commodity ||
      (data as { commodity?: string }).commodity ||
      '',
  );
  let lastDescY = DESCRIPTION.y;
  if (commodity) {
    const withPrefix = /^STC\s*:/i.test(commodity) ? commodity : `STC: ${commodity}`;
    const descLines = wrapWords(
      fonts.latin,
      withPrefix.slice(0, 400),
      DESCRIPTION.size,
      DESCRIPTION.maxW,
    );
    // First description line sits one step under the packages row.
    lastDescY = putLines(
      page,
      fonts,
      { ...DESCRIPTION, y: CARGO_Y - CARGO_STEP },
      descLines,
      CARGO_FLOOR,
      CARGO_STEP,
    );
  }
  const terms = resolveFreightTerms(values, data);
  if (terms) {
    const termsY = Math.min(TERMS_Y, lastDescY - CARGO_STEP);
    if (termsY >= CARGO_FLOOR) put(page, fonts, { ...DESCRIPTION, y: termsY }, terms);
  }

  // Consol Number run: "Consol Number: {consol|job|ref}" — blank when there is no record.
  const consol = clean(
    values.consolNumber ||
      (data as { consolNumber?: string }).consolNumber ||
      values.jobNumber ||
      data.jobNumber ||
      values.referenceNo ||
      data.referenceNo ||
      '',
  );
  if (consol) put(page, fonts, CONSOL, `Consol Number: ${consol.slice(0, 40)}`);

  // TYPE OF SERVICES value + freight terms mark mid-left.
  const mode = resolveMode(values, data, containerRaw);
  if (mode) put(page, fonts, TYPE_SERVICE, mode.slice(0, 12));
  if (terms) put(page, fonts, TERMS_MARK, terms);

  // DELIVERY AGENT: org destination contact (company / hub / TEL + EMAIL) — never Fresa.
  const org = resolveOrgName(data);
  if (org) {
    put(page, fonts, DA_COMPANY, org);
    const hub = clean(
      (data.companyAddress || '')
        .split(/[,\n]/)[0]
        ?.replace(/\s+/g, ' ')
        .slice(0, 56) || '',
    );
    if (hub && !isFresaIdentityText(hub)) put(page, fonts, DA_HUB, hub);
    const contact = [
      data.companyPhone ? `TEL: ${printable(String(data.companyPhone)).slice(0, 32)}` : '',
      data.companyEmail ? `EMAIL: ${printable(String(data.companyEmail)).slice(0, 48)}` : '',
    ]
      .filter(Boolean)
      .join(' ');
    if (contact && !isFresaIdentityText(contact)) put(page, fonts, DA_CONTACT, contact);
  }

  // Bottom PLACE(S) OF ACCEPTANCE / PLACE OF DELIVERY.
  const accept = receiptExplicit || pol;
  if (accept) put(page, fonts, PLACE_ACCEPT, accept.slice(0, 48));
  const deliverBottom = deliveryExplicit || pod;
  if (deliverBottom) put(page, fonts, PLACE_DELIVER_BOTTOM, deliverBottom.slice(0, 48));
}
