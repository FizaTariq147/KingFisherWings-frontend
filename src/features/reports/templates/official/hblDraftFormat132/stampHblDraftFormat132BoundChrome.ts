import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';
import { isHblDraftFormat132Code } from './hblDraftFormat132.types';

type FaceFonts = { latin: PDFFont; latinBold: PDFFont; arabic?: PDFFont | null };
type PageFrame = { left: number; right: number; top: number; bottom: number };
type Rect = { x: number; y: number; width: number; height: number };
type Slot = { x: number; y: number; size: number; maxW: number };

const INK = rgb(0.05, 0.05, 0.08);

/**
 * Pin rpm_ref_1280 Magiclogisys circle mark (PNG probe x 306→371 / y 653→709).
 * Org logo takes the same box. Top stays ≤709 so the company line above (y 714)
 * never collides; nothing sits left of V 296.3.
 */
export const FORMAT_132_LOGO_BOX = {
  x: 306,
  y: 654,
  width: 66,
  height: 55,
};

/**
 * Pin value cells (pdfjs _pin-texts-p1.json). Baselines/x are the pin's own.
 * Where the pin glyph start sat on a label column the x is kept (labels live in
 * the underlay raster).
 */
const MTD_VALUE: Slot = { x: 427, y: 766.4, size: 9, maxW: 132 };
/** Pin Shipment Reference chip row is EMPTY (label only) — live ref sits on the same inset as MTD. */
const REF_VALUE: Slot = { x: 427, y: 747.2, size: 9, maxW: 132 };

const PARTY_X = 37;
const PARTY_MAX_W = 256;
const PARTY_STEP = 10.75;
const SHIPPER: Slot = { x: PARTY_X, y: 765.5, size: 8, maxW: PARTY_MAX_W };
const CONSIGNEE: Slot = { x: PARTY_X, y: 684.5, size: 8, maxW: PARTY_MAX_W };
/** Pin Notify cell is EMPTY (label only) — first value baseline under the label. */
const NOTIFY: Slot = { x: PARTY_X, y: 604, size: 8, maxW: PARTY_MAX_W };

const PLACE_RECEIPT: Slot = { x: 175, y: 517.8, size: 8, maxW: 118 };
const VESSEL: Slot = { x: 37, y: 486.8, size: 8, maxW: 100 };
const VOYAGE: Slot = { x: 140.1, y: 492.4, size: 8, maxW: 31 };
const POL: Slot = { x: 175, y: 486.8, size: 8, maxW: 118 };
const POD: Slot = { x: 37, y: 461.4, size: 8, maxW: 134 };
const PLACE_DELIVERY: Slot = { x: 175, y: 461.4, size: 8, maxW: 119 };
const MODE: Slot = { x: 304, y: 461.4, size: 8, maxW: 124 };
/** Pin Route cell is EMPTY (label only) — explicit transhipment only, inset like MODE. */
const ROUTE: Slot = { x: 440, y: 461.4, size: 8, maxW: 124 };

const CONTAINER: Slot = { x: 37, y: 418.4, size: 8, maxW: 92 };
const MARKS: Slot = { x: 132, y: 418.4, size: 8, maxW: 76 };
const DESCRIPTION: Slot = { x: 212, y: 418.4, size: 8, maxW: 212 };
const GROSS: Slot = { x: 428, y: 418.4, size: 8, maxW: 70 };
/** Pin Measurement column is EMPTY (label only) — live measurement only. */
const MEASUREMENT: Slot = { x: 508, y: 418.4, size: 8, maxW: 56 };
const CARGO_FLOOR = 190;
const CARGO_STEP = 10.75;

const FREIGHT_PAYABLE: Slot = { x: 192, y: 144.4, size: 8, maxW: 116 };
const ORIGINALS: Slot = { x: 336.5, y: 144.4, size: 8, maxW: 96 };

/**
 * Value-area wipes: every pin DEMO value is rasterised in the underlay (PNG is a
 * full-page render), so each cell is cleared before live values are stamped.
 * Every rect sits strictly inside the black grid (probed rules: H 783.3 / 702.6 /
 * 651.3 / 621.5 / 540.9 / 510.2 / 479.5 / 448.8 / 166.3 / 132 / 50; V 30 / 173.5 /
 * 188.5 / 296.5 / 312.1 / 431.8 / 436.5 / 566.4) and clear of every label's ink
 * (label bottoms probed: Consignor ~772.3, Consignee 691.8, Place of Receipt 530.1,
 * Voy No./Port of Loading 499.4, Discharge/Delivery/Mode 468.2, cargo header 427.4,
 * Freight Payable/Originals 155.4).
 */
const MTD_WIPE: Rect = { x: 426.3, y: 761.6, width: 134.1, height: 16.2 };
const REF_WIPE: Rect = { x: 426.3, y: 742, width: 134.1, height: 16.8 };
const VALUE_WIPES: Rect[] = [
  // Parties (Consignor value rows / Consignee value rows).
  { x: 31.2, y: 704, width: 263.8, height: 67.4 },
  { x: 31.2, y: 623.8, width: 263.8, height: 67.5 },
  // Ocean Vessel + Voy No. | Port of Loading | Place of Receipt.
  { x: 31.2, y: 480.4, width: 141.4, height: 18.5 },
  { x: 175, y: 480.4, width: 120, height: 18.5 },
  { x: 175, y: 511.8, width: 120, height: 15.7 },
  // Port of Discharge | Place of Delivery | Mode / Means of Transport.
  { x: 31.2, y: 450.3, width: 141.4, height: 17.4 },
  { x: 175, y: 450.3, width: 120, height: 17.4 },
  { x: 298, y: 450.3, width: 132.4, height: 17.4 },
  // Cargo first value row (container | marks | description | gross weight | measurement).
  { x: 31.2, y: 414, width: 534, height: 12.3 },
  // Freight Payable at | Number of Original MTD(s).
  { x: 190, y: 134, width: 121, height: 19 },
  { x: 314, y: 134, width: 121, height: 19 },
];

function printable(text: string): string {
  return String(text || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function wipeRect(page: PDFPage, r: Rect, frame?: PageFrame | null): void {
  let { x, y, width, height } = r;
  if (frame) {
    const right = Math.min(frame.right, x + width);
    const top = Math.min(frame.top, y + height);
    x = Math.max(frame.left, x);
    y = Math.max(frame.bottom, y);
    width = Math.max(1, right - x);
    height = Math.max(1, top - y);
  }
  page.drawRectangle({ x, y, width, height, color: rgb(1, 1, 1), borderWidth: 0 });
}

function fit(
  fonts: FaceFonts,
  text: string,
  size: number,
  maxW: number,
): { text: string; size: number } {
  let s = size;
  let draw = text;
  while (s > 5 && fonts.latin.widthOfTextAtSize(draw, s) > maxW) s -= 0.25;
  while (draw.length > 1 && fonts.latin.widthOfTextAtSize(draw, s) > maxW) {
    draw = draw.slice(0, -1);
  }
  return { text: draw, size: s };
}

/** Stamp one value (areas are pre-wiped by `wipeValueAreas`). */
function put(page: PDFPage, fonts: FaceFonts, slot: Slot, text: string): void {
  const cleaned = printable(text).slice(0, 72);
  if (!cleaned) return;
  const f = fit(fonts, cleaned, slot.size, slot.maxW);
  page.drawText(f.text, { x: slot.x, y: slot.y, size: f.size, font: fonts.latin, color: INK });
}

function putLines(
  page: PDFPage,
  fonts: FaceFonts,
  slot: Slot,
  lines: string[],
  maxLines: number,
  floorY: number,
  step: number,
): void {
  const live = lines.map((l) => printable(l)).filter(Boolean);
  let y = slot.y;
  let drawn = 0;
  for (const line of live) {
    if (drawn >= maxLines || y < floorY) break;
    const f = fit(fonts, line.slice(0, 64), slot.size, slot.maxW);
    page.drawText(f.text, { x: slot.x, y, size: f.size, font: fonts.latin, color: INK });
    y -= step;
    drawn += 1;
  }
}

/** Word-wrap one paragraph to maxW at the slot size (never shrinks — cargo area is tall). */
function wrapWords(fonts: FaceFonts, text: string, size: number, maxW: number): string[] {
  const out: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (!line || fonts.latin.widthOfTextAtSize(next, size) <= maxW) {
      line = next;
    } else {
      out.push(line);
      line = word;
    }
  }
  if (line) out.push(line);
  return out;
}

/** Pin gross weight is a bare 3-decimal figure ("22,700.000") — unit lives in the column header. */
function formatNumber3(raw: string): string {
  const cleaned = printable(raw).replace(/,/g, '');
  if (!cleaned) return '';
  const numPart = cleaned.replace(/\s*(kgs?|cbm|m3)\s*$/i, '').trim();
  const num = Number(numPart);
  if (!Number.isFinite(num)) return printable(raw);
  return num.toLocaleString('en-US', {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  });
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

function formatOriginals(raw: string): string {
  const cleaned = printable(raw);
  if (!cleaned) return '';
  if (/\(\s*[A-Z]+\s*\)/i.test(cleaned)) return cleaned.slice(0, 16);
  const num = Number(cleaned.replace(/[^\d]/g, ''));
  if (!Number.isFinite(num) || num < 0) return cleaned.slice(0, 16);
  const word = ORIGINAL_WORDS[num];
  return word ? `${num} (${word})` : String(num);
}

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

/** Clear every pin demo-value cell (underlay is a full-page render with demo text). */
function wipeValueAreas(page: PDFPage, frame?: PageFrame | null): void {
  wipeRect(page, MTD_WIPE, frame);
  wipeRect(page, REF_WIPE, frame);
  for (const r of VALUE_WIPES) wipeRect(page, r, frame);
}

/**
 * Restamp MTD/BL No. + Shipment Reference after late branding wipes
 * (page-loop has `data` only). Wipes only the two chip value cells.
 */
export function stampHblDraftFormat132BlValue(
  page: PDFPage,
  fonts: FaceFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values?: Record<string, string> | null,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat132Code(face.code) || !data.entityBound) return;
  wipeRect(page, MTD_WIPE, frame);
  wipeRect(page, REF_WIPE, frame);
  const hbl = printable(values?.hblNo || data.hblNo || '');
  if (hbl) put(page, fonts, MTD_VALUE, hbl.slice(0, 28));
  const ref = printable(
    values?.referenceNo || data.referenceNo || values?.jobNumber || data.jobNumber || '',
  );
  if (ref) put(page, fonts, REF_VALUE, ref.slice(0, 28));
}

/**
 * FORMAT_132 (MULTI-MODAL TRANSPORT DOCUMENT / rpm_ref_1280): pin demo cells are
 * wiped (always — never leak DEMO / Magiclogisys values); live values stamp only
 * when the record is bound. Notify, Delivery Agent, Route, Measurement and
 * Shipment Reference are EMPTY on the pin (labels stay on the underlay) — they take
 * live values only, Agent is never invented. No Printed By.
 */
export function stampHblDraftFormat132BoundChrome(
  page: PDFPage,
  fonts: FaceFonts,
  _facePage: OfficialMeasuredFace['pages'][number],
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
  values: Record<string, string>,
  frame?: PageFrame | null,
): void {
  if (!isHblDraftFormat132Code(face.code)) return;

  wipeValueAreas(page, frame);

  if (!data.entityBound) return;

  const hbl = printable(values.hblNo || data.hblNo || '');
  if (hbl) put(page, fonts, MTD_VALUE, hbl.slice(0, 28));
  const ref = printable(
    values.referenceNo || data.referenceNo || values.jobNumber || data.jobNumber || '',
  );
  if (ref) put(page, fonts, REF_VALUE, ref.slice(0, 28));

  putLines(page, fonts, SHIPPER, data.shipperLines || [], 6, 706, PARTY_STEP);
  putLines(page, fonts, CONSIGNEE, data.consigneeLines || [], 6, 626, PARTY_STEP);
  putLines(page, fonts, NOTIFY, data.notifyLines || [], 5, 547, PARTY_STEP);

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
  const vesselParts = vesselRaw.split(/\s*\/\s*/);
  if (vesselParts[0]) put(page, fonts, VESSEL, vesselParts[0].slice(0, 28));
  if (vesselParts[1]) put(page, fonts, VOYAGE, vesselParts[1].slice(0, 12));

  // Place of Receipt: explicit only (never invented from POL).
  const receipt = printable(data.placeOfReceipt || values.placeOfReceipt || '');
  if (receipt) put(page, fonts, PLACE_RECEIPT, receipt.slice(0, 40));

  const containerJoined = printable(values.containerNo || data.containerNo || '');
  const sealSplit = containerJoined.match(/^(.*?)\s*\/\s*SEAL\s*NO\.?\s*:?\s*(.+)$/i);
  const containerRaw = printable(sealSplit ? sealSplit[1] : containerJoined);
  const modeShort = resolveMode(values, data, containerRaw);
  if (modeShort) put(page, fonts, MODE, modeShort.slice(0, 8));

  const pol = printable(
    data.portOfLoading ||
      values.portOfLoading ||
      data.departure ||
      values.departure ||
      values.pol ||
      '',
  );
  if (pol) put(page, fonts, POL, pol.slice(0, 40));

  const pod = printable(
    data.portOfDischarge ||
      values.portOfDischarge ||
      data.destination ||
      values.destination ||
      values.pod ||
      '',
  );
  if (pod) put(page, fonts, POD, pod.slice(0, 36));

  const delivery = printable(data.placeOfDelivery || values.placeOfDelivery || '');
  if (delivery) put(page, fonts, PLACE_DELIVERY, delivery.slice(0, 36));

  // Route / Place of Transshipment: explicit only (pin cell is empty).
  const route = printable(
    values.transhipment ||
      values.transshipment ||
      values.routePlace ||
      (data as { transhipment?: string }).transhipment ||
      (data as { transshipment?: string }).transshipment ||
      '',
  );
  if (route) put(page, fonts, ROUTE, route.slice(0, 32));

  // Cargo particulars: Container No.(s) | Marks and Numbers | description | Gross | Measurement.
  const marks = printable(values.marks || data.marks || '');
  const seal = printable(
    values.sealNo ||
      (data as { sealNo?: string }).sealNo ||
      (sealSplit ? sealSplit[2] : ''),
  );
  const containerLines: string[] = [];
  if (containerRaw) containerLines.push(containerRaw.slice(0, 36));
  if (seal) containerLines.push(`SEAL: ${seal}`.slice(0, 36));
  putLines(page, fonts, CONTAINER, containerLines, 6, CARGO_FLOOR, CARGO_STEP);
  if (marks && marks.toLowerCase() !== containerRaw.toLowerCase()) {
    putLines(page, fonts, MARKS, [marks.slice(0, 36)], 6, CARGO_FLOOR, CARGO_STEP);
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
  const piecesText = pieces
    ? /\bPACKAGES?\b/i.test(pieces)
      ? pieces
      : `${pieces} PACKAGES`
    : '';
  // Pin description = one run "3 PACKAGES OF GENERAL CARGO".
  const descriptionText =
    piecesText && commodity
      ? `${piecesText} OF ${commodity}`
      : piecesText || commodity;
  if (descriptionText) {
    const wrapped = wrapWords(fonts, descriptionText.slice(0, 400), DESCRIPTION.size, DESCRIPTION.maxW);
    putLines(page, fonts, DESCRIPTION, wrapped, 12, CARGO_FLOOR, CARGO_STEP);
  }

  const gw = formatNumber3(values.grossWeight || data.grossWeight || '');
  if (gw) put(page, fonts, GROSS, gw.slice(0, 18));

  const measurement = formatNumber3(
    values.measurement || (data as { measurement?: string }).measurement || '',
  );
  if (measurement) put(page, fonts, MEASUREMENT, measurement.slice(0, 14));

  // Freight Payable at: explicit only (pin JEDDAH = demo; never derived from POD).
  const freightAt = printable(
    values.freightPayableAt || (data as { freightPayableAt?: string }).freightPayableAt || '',
  );
  if (freightAt) put(page, fonts, FREIGHT_PAYABLE, freightAt.slice(0, 24));

  const originalsRaw = printable(
    values.numberOfBls ||
      data.numberOfBls ||
      values.noOfOriginals ||
      values.blOriginals ||
      values.originals ||
      (data as { noOfOriginals?: string }).noOfOriginals ||
      '',
  );
  if (originalsRaw) put(page, fonts, ORIGINALS, formatOriginals(originalsRaw).slice(0, 16));
}
