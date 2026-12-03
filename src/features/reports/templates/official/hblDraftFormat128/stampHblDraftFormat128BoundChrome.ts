import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat128Code } from './hblDraftFormat128.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };
type Slot = { x: number; y: number; size: number; maxW: number };

/** Pin strokes and text are pure black. */
const INK = rgb(0, 0, 0);

/** Pin rpm_ref_1257 small mark top-left (IMG cm @22×793 58×28). */
export const FORMAT_128_LOGO_BOX = {
  x: 22,
  y: 793,
  width: 58,
  height: 28,
};

/**
 * Pin "Delivery Agent" label @302,735.6 (size 6). The pin value cell is EMPTY —
 * org company / hub / TEL / EMAIL live under it, above Country of Origin
 * (H 645.5 / label @637.5), right of V 299.5.
 */
export const FORMAT_128_DELIVERY_AGENT_LABEL = {
  x: 302,
  y: 735.6,
  size: 6,
  maxW: 120,
};

/** B/L No. value (pin NSAJED… @442,800.5) — below label @442,812.5 / above H 791.5. */
const BL_VALUE: Slot = { x: 442, y: 800.5, size: 7, maxW: 130 };
/** Booking No. value (pin BOM/EXP… @302,771.5) — below label @302,783.5 / above H 743.5. */
const BOOKING_VALUE: Slot = { x: 302, y: 771.5, size: 7, maxW: 265 };

/** Party value cells (pin lines @22, 9.4pt leading, left of V 299.5). */
const SHIPPER: Slot = { x: 22, y: 774.5, size: 7, maxW: 270 };
const CONSIGNEE: Slot = { x: 22, y: 702.5, size: 7, maxW: 270 };
const NOTIFY: Slot = { x: 22, y: 628.5, size: 7, maxW: 270 };
const PARTY_STEP = 9.4;

/** Routing value cells (pin rpm_ref_1257). */
const PLACE_RECEIPT: Slot = { x: 305, y: 573.5, size: 7, maxW: 265 };
const VESSEL: Slot = { x: 22, y: 546.5, size: 7, maxW: 135 };
const VOYAGE: Slot = { x: 164, y: 546.5, size: 7, maxW: 130 };
const POL: Slot = { x: 22, y: 518.5, size: 7, maxW: 136 };
const POD: Slot = { x: 164, y: 518.5, size: 7, maxW: 132 };
const PLACE_DELIVERY: Slot = { x: 305, y: 518.5, size: 7, maxW: 265 };

/** Cargo particulars row (pin @y 475.5). */
const CARGO_MARKS: Slot = { x: 25, y: 475.5, size: 7, maxW: 124 };
const CARGO_PACKAGES: Slot = { x: 152, y: 475.5, size: 7, maxW: 66 };
const CARGO_DESCRIPTION: Slot = { x: 222, y: 475.5, size: 7, maxW: 205 };
const CARGO_GROSS: Slot = { x: 433, y: 475.5, size: 7, maxW: 82 };
const CARGO_MEASUREMENT: Slot = { x: 518.6, y: 475.5, size: 7, maxW: 52 };

/** Container table value row (pin @y 422.4, size 8). */
const CT_CONTAINER: Slot = { x: 22, y: 422.4, size: 8, maxW: 146 };
const CT_SEAL: Slot = { x: 172, y: 422.4, size: 8, maxW: 96 };
const CT_PACKAGES_CENTER = 309;
const CT_PACKAGES_MAXW = 70;
const CT_GROSS_RIGHT = 420;
const CT_GROSS_MAXW = 70;
const CT_Y = 422.4;
const CT_SIZE = 8;

/** MOVE TYPE : FCL (pin @428,164.5). */
const MOVE_TYPE: Slot = { x: 428, y: 164.5, size: 7, maxW: 140 };

/** Freight payable / issue footer (pin size 5). */
const FREIGHT_PAYABLE: Slot = { x: 155, y: 85.7, size: 5, maxW: 140 };
const ORIGINALS: Slot = { x: 27, y: 34.7, size: 5, maxW: 120 };
const DATE_OF_ISSUE: Slot = { x: 232, y: 33.7, size: 5, maxW: 64 };
const CONTAINER_COUNT: Slot = { x: 104.7, y: 77.9, size: 7, maxW: 46 };

/** AS AGENT FOR THE CARRIER (pin @305,29.8 size 8). */
const AS_AGENT: Slot = { x: 305, y: 29.8, size: 8, maxW: 265 };
const AS_AGENT_TEXT = 'AS AGENT FOR THE CARRIER';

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

/** Tight wipe around one baseline — stays clear of cell rules above / below. */
function wipeSlot(
  page: PDFPage,
  slot: Slot,
  frame?: PageFrame | null,
  width = slot.maxW,
  x = slot.x,
): void {
  wipe(page, x - 1, slot.y - 1.5, width + 2, slot.size * 0.9 + 1.5, frame);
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

function put(
  page: PDFPage,
  fonts: FaceFonts,
  frame: PageFrame | null | undefined,
  slot: Slot,
  text: string,
  align: 'left' | 'center' | 'right' = 'left',
  bold = true,
): void {
  const cleaned = printable(text).slice(0, 72);
  if (!cleaned) return;
  // Pin value runs are bold; container row, MOVE TYPE and signature are regular.
  const font = bold && fonts.latinBold ? fonts.latinBold : fonts.latin;
  const size = fitSize(font, cleaned, slot.size, slot.maxW);
  const draw = fitText(font, cleaned, size, slot.maxW);
  const width = font.widthOfTextAtSize(draw, size);
  let x = slot.x;
  if (align === 'center') x = slot.x - width / 2;
  else if (align === 'right') x = slot.x - width;
  wipe(page, x - 1, slot.y - 1.5, width + 2, size * 0.9 + 1.5, frame);
  page.drawText(draw, {
    x,
    y: slot.y,
    size,
    font,
    color: INK,
  });
}

/** Multi-line party cell at the pin 9.4pt leading, clipped above `floorY`. */
function putLines(
  page: PDFPage,
  fonts: FaceFonts,
  frame: PageFrame | null | undefined,
  slot: Slot,
  lines: string[],
  maxLines: number,
  floorY: number,
): void {
  const live = lines.map((l) => printable(l)).filter(Boolean);
  if (!live.length) return;
  const bottom = Math.max(floorY, slot.y - PARTY_STEP * (maxLines - 1) - 2);
  wipe(page, slot.x - 1, bottom, slot.maxW + 2, slot.y + slot.size * 0.9 + 1.5 - bottom, frame);
  const font = fonts.latinBold || fonts.latin;
  let y = slot.y;
  let drawn = 0;
  for (const line of live) {
    if (drawn >= maxLines || y < floorY) break;
    const text = line.slice(0, 72);
    const size = fitSize(font, text, slot.size, slot.maxW);
    page.drawText(fitText(font, text, size, slot.maxW), {
      x: slot.x,
      y,
      size,
      font,
      color: INK,
    });
    y -= PARTY_STEP;
    drawn += 1;
  }
}

/** Cargo header gross: pin shows "22700 KGS" (no forced decimals). */
function formatCargoKg(raw: string): string {
  const cleaned = printable(raw);
  if (!cleaned) return '';
  if (/kgs?/i.test(cleaned)) return cleaned;
  return `${cleaned} KGS`;
}

/** Container-table gross: pin shows "22,700.000" (3 decimals, no unit). */
function formatTableKg(raw: string): string {
  const cleaned = printable(raw).replace(/\s*kgs?\s*$/i, '').replace(/,/g, '').trim();
  if (!cleaned) return '';
  const num = Number(cleaned);
  if (!Number.isFinite(num)) return cleaned;
  return num.toLocaleString('en-US', {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  });
}

function formatMeasurementCbm(raw: string): string {
  const cleaned = printable(raw);
  if (!cleaned) return '';
  if (/cbm/i.test(cleaned)) return cleaned;
  return `${cleaned} CBM`;
}

function formatCargoPackages(raw: string): string {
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

/** Pin style "0 /(ZERO)". */
function formatOriginals(raw: string): string {
  const cleaned = printable(raw);
  if (!cleaned) return '';
  if (/\(\s*[A-Z]+\s*\)/i.test(cleaned)) return cleaned.slice(0, 20);
  const num = Number(cleaned.replace(/[^\d]/g, ''));
  if (!Number.isFinite(num) || num < 0) return cleaned.slice(0, 20);
  const word = ORIGINAL_WORDS[num];
  return word ? `${num} /(${word})` : String(num);
}

/** Mode cell is FCL/LCL (pin FCL) — never incoterm / freight terms. */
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

/** Org name for the signature line — never Fresa identity. */
function orgName(data: OfficialFaceData): string {
  const name = printable(data.companyName || '');
  return name && !/fresa/i.test(name) ? name : '';
}

/** B/L + Booking live values (data-only so the late page-loop restamp works). */
function resolveBlAndBooking(
  data: OfficialFaceData,
  values?: Record<string, string> | null,
): { hbl: string; booking: string } {
  return {
    hbl: printable(values?.hblNo || data.hblNo || ''),
    booking: printable(
      values?.jobNumber || data.jobNumber || values?.referenceNo || data.referenceNo || '',
    ),
  };
}

function wipeBlAndBooking(page: PDFPage, frame?: PageFrame | null): void {
  wipeSlot(page, BL_VALUE, frame);
  wipeSlot(page, BOOKING_VALUE, frame);
}

/**
 * Restamp B/L No. + Booking No. after logo / section restroke (page-loop has
 * `data` only). BoundChrome only wipes these cells so each value is stamped once.
 */
export function stampHblDraftFormat128BlValue(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values?: Record<string, string> | null,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat128Code(face.code) || !data.entityBound) return;
  wipeBlAndBooking(page, frame);
  const { hbl, booking } = resolveBlAndBooking(data, values);
  if (hbl) put(page, fonts, frame, BL_VALUE, hbl.slice(0, 28));
  if (booking) put(page, fonts, frame, BOOKING_VALUE, booking.slice(0, 40));
}

/**
 * FORMAT_128: Delivery Agent label + AS AGENT FOR THE CARRIER always;
 * B/L + Booking wipe, parties, routing, cargo, container row, move type,
 * freight payable, originals and date when bound. Org chrome lives ONLY in
 * the (pin-empty) Delivery Agent cell + the signature line — no Printed By,
 * no Fresa identity.
 */
export function stampHblDraftFormat128BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat128Code(face.code)) return;

  const label = FORMAT_128_DELIVERY_AGENT_LABEL;
  page.drawText('Delivery Agent', {
    x: label.x,
    y: label.y,
    size: label.size,
    font: fonts.latin,
    color: INK,
  });
  wipeBlAndBooking(page, frame);

  // Signature: "{org} AS AGENT FOR THE CARRIER" (pin had Fresa demo org here).
  wipe(page, AS_AGENT.x - 1, AS_AGENT.y - 2, AS_AGENT.maxW + 2, AS_AGENT.size + 3, frame);
  const org = data.entityBound ? orgName(data) : '';
  put(
    page,
    fonts,
    frame,
    AS_AGENT,
    org ? `${org} ${AS_AGENT_TEXT}` : AS_AGENT_TEXT,
    'left',
    false,
  );

  if (!data.entityBound) return;

  putLines(page, fonts, frame, SHIPPER, data.shipperLines || [], 6, 724);
  putLines(page, fonts, frame, CONSIGNEE, data.consigneeLines || [], 6, 650);
  putLines(page, fonts, frame, NOTIFY, data.notifyLines || [], 7, 570);

  const receipt = printable(
    data.placeOfReceipt ||
      values.placeOfReceipt ||
      data.portOfLoading ||
      values.portOfLoading ||
      data.departure ||
      values.departure ||
      values.pol ||
      '',
  );
  if (receipt) put(page, fonts, frame, PLACE_RECEIPT, receipt.slice(0, 64));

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
  if (vesselParts[0]) put(page, fonts, frame, VESSEL, vesselParts[0].slice(0, 40));
  if (vesselParts[1]) put(page, fonts, frame, VOYAGE, vesselParts[1].slice(0, 24));

  const pol = printable(
    data.portOfLoading ||
      values.portOfLoading ||
      data.departure ||
      values.departure ||
      values.pol ||
      '',
  );
  if (pol) put(page, fonts, frame, POL, pol.slice(0, 40));

  const pod = printable(
    data.portOfDischarge ||
      values.portOfDischarge ||
      data.destination ||
      values.destination ||
      values.pod ||
      '',
  );
  if (pod) put(page, fonts, frame, POD, pod.slice(0, 40));
  const delivery = printable(data.placeOfDelivery || values.placeOfDelivery || pod || '');
  if (delivery) put(page, fonts, frame, PLACE_DELIVERY, delivery.slice(0, 64));

  // Cargo particulars.
  const marks = printable(values.marks || data.marks || '');
  if (marks) put(page, fonts, frame, CARGO_MARKS, marks.slice(0, 40));

  const pieces = printable(values.pieces || data.pieces || '');
  if (pieces) put(page, fonts, frame, CARGO_PACKAGES, formatCargoPackages(pieces));

  const commodity = printable(
    values.nature ||
      data.nature ||
      values.handling ||
      data.handling ||
      values.commodity ||
      (data as { commodity?: string }).commodity ||
      '',
  );
  if (commodity) put(page, fonts, frame, CARGO_DESCRIPTION, commodity.slice(0, 64));

  const grossRaw = values.grossWeight || data.grossWeight || '';
  const gwCargo = formatCargoKg(grossRaw);
  if (gwCargo) put(page, fonts, frame, CARGO_GROSS, gwCargo.slice(0, 24));

  const measurement = formatMeasurementCbm(
    values.measurement ||
      (data as { measurement?: string }).measurement ||
      values.chargeableWeight ||
      data.chargeableWeight ||
      '',
  );
  if (measurement) put(page, fonts, frame, CARGO_MEASUREMENT, measurement.slice(0, 16));

  // Container table row.
  const containerJoined = printable(values.containerNo || data.containerNo || '');
  const sealSplit = containerJoined.match(/^(.*?)\s*\/\s*SEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const containerRaw = printable(sealSplit ? sealSplit[1] : containerJoined);
  const seal = printable(
    values.sealNo ||
      (data as { sealNo?: string }).sealNo ||
      (sealSplit ? sealSplit[2] : ''),
  );
  // Container-table values are regular weight on the pin.
  if (containerRaw) {
    put(page, fonts, frame, CT_CONTAINER, containerRaw.slice(0, 48), 'left', false);
  }
  if (seal) put(page, fonts, frame, CT_SEAL, seal.slice(0, 32), 'left', false);
  if (pieces) {
    put(
      page,
      fonts,
      frame,
      { x: CT_PACKAGES_CENTER, y: CT_Y, size: CT_SIZE, maxW: CT_PACKAGES_MAXW },
      pieces.replace(/\s*(PACKAGES?|PKGS?)\s*$/i, '').slice(0, 12),
      'center',
      false,
    );
  }
  const gwTable = formatTableKg(grossRaw);
  if (gwTable) {
    put(
      page,
      fonts,
      frame,
      { x: CT_GROSS_RIGHT, y: CT_Y, size: CT_SIZE, maxW: CT_GROSS_MAXW },
      gwTable.slice(0, 16),
      'right',
      false,
    );
  }

  // Container count (pin "1 Container(s)") — derived from live container numbers only.
  if (containerRaw) {
    const codes = containerRaw.match(/\b[A-Z]{4}\d{7}\b/g) || [];
    const count = Math.max(1, new Set(codes).size);
    put(page, fonts, frame, CONTAINER_COUNT, `${count} Container(s)`);
  }

  // MOVE TYPE : FCL (label + value share one pin run).
  const mode = resolveMode(values, data, containerRaw);
  put(
    page,
    fonts,
    frame,
    MOVE_TYPE,
    mode ? `MOVE TYPE : ${mode}` : 'MOVE TYPE :',
    'left',
    false,
  );

  const freightAt = printable(
    values.freightPayableAt ||
      (data as { freightPayableAt?: string }).freightPayableAt ||
      pod.split(',')[0] ||
      '',
  );
  if (freightAt) put(page, fonts, frame, FREIGHT_PAYABLE, freightAt.slice(0, 32));

  const originalsRaw = printable(
    values.numberOfBls ||
      data.numberOfBls ||
      values.noOfOriginals ||
      values.blOriginals ||
      values.originals ||
      (data as { noOfOriginals?: string }).noOfOriginals ||
      '',
  );
  if (originalsRaw) put(page, fonts, frame, ORIGINALS, formatOriginals(originalsRaw));

  const issued = printable(
    values.dateOfIssue || values.issueDate || data.executedOn || values.executedOn || '',
  );
  if (issued) put(page, fonts, frame, DATE_OF_ISSUE, issued.slice(0, 24));
}
