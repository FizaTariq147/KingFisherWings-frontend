import { rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { isFresaIdentityText } from '../officialBranding';
import type { OfficialFaceData, OfficialMeasuredFace } from '../officialFace.types';

/** Fresa "MAWB Draft Report Format" — IATA AWB with an 8-copy designation set + DRAFT. */
export const MAWB_DRAFT_MEASURED_CODE = 'MAWB_DRAFT_REPORT_FORMAT';

export function isMawbDraftMeasuredCode(code: string): boolean {
  return code.trim().toUpperCase() === MAWB_DRAFT_MEASURED_CODE;
}

type MawbFonts = { latin: PDFFont; latinBold: PDFFont };
type Slot = OfficialMeasuredFace['fieldSlots'][number];

const INK = rgb(0.05, 0.05, 0.08);
/** Line pitch measured from the pinned party blocks (11.3 pt at 10 pt type). */
const LINE_STEP = 11.3;
/** Right edge of the AWB number cells on the pinned form. */
const AWB_RIGHT = 558;
/** Left column text may not run under the right-hand boxes. */
const LEFT_COLUMN_WIDTH = 240;
/**
 * Party text starts at x ≈ 41; Shipper's / Consignee's Account Number boxes
 * begin at x ≈ 160. Keep ALL party lines left of that divider — the account
 * box shares the full height of the party cell on the IATA face.
 */
const ACCOUNT_BOX_CLEARANCE = 112;

/** Standard fonts encode WinAnsi only; keep Latin letters, drop everything else. */
function printable(text: string): string {
  return String(text || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function usable(value: string | undefined): string {
  const text = printable(value || '');
  if (!text || isFresaIdentityText(text)) return '';
  return text;
}

function fitSize(font: PDFFont, text: string, size: number, maxWidth: number, min = 6): number {
  let next = size;
  while (next > min && font.widthOfTextAtSize(text, next) > maxWidth) next -= 0.25;
  return next;
}

function clip(font: PDFFont, text: string, size: number, maxWidth: number): string {
  let out = text;
  while (out.length > 1 && font.widthOfTextAtSize(out, size) > maxWidth) out = out.slice(0, -1);
  return out;
}

/** Word-wrap `lines` into at most `maxLines` rows, each limited by `widthOf(rowIndex)`. */
function wrapRows(
  font: PDFFont,
  lines: string[],
  size: number,
  maxLines: number,
  widthOf: (row: number) => number,
): { rows: string[]; overflow: boolean } {
  const rows: string[] = [];
  let overflow = false;
  for (const line of lines) {
    const words = line.split(' ').filter(Boolean);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      // Never inflate the limit — the 1.25× fudge let addresses spill into Account Number.
      const limit = widthOf(rows.length);
      if (current && font.widthOfTextAtSize(candidate, size) > limit) {
        rows.push(current);
        current = word;
      } else {
        current = candidate;
      }
    }
    if (current) rows.push(current);
  }
  if (rows.length > maxLines) overflow = true;
  return { rows: rows.slice(0, maxLines), overflow };
}

function drawText(
  page: PDFPage,
  font: PDFFont,
  text: string,
  x: number,
  y: number,
  size: number,
  opts: { maxWidth?: number; align?: 'left' | 'right'; minSize?: number } = {},
): void {
  const clean = usable(text);
  if (!clean) return;
  const maxWidth = opts.maxWidth && opts.maxWidth > 0 ? opts.maxWidth : undefined;
  const fitted = maxWidth ? fitSize(font, clean, size, maxWidth, opts.minSize ?? 6) : size;
  const shown = maxWidth ? clip(font, clean, fitted, maxWidth) : clean;
  const width = font.widthOfTextAtSize(shown, fitted);
  const drawX = opts.align === 'right' ? x - width : x;
  page.drawText(shown, { x: drawX, y, size: fitted, font, color: INK });
}

/** Draw a block of free-text lines down a column anchored at `first` (top line baseline). */
function drawBlock(
  page: PDFPage,
  font: PDFFont,
  sourceLines: string[],
  first: Slot,
  opts: { maxLines: number; width: (row: number) => number; sizes?: number[] },
): void {
  const lines = sourceLines.map(usable).filter(Boolean);
  if (!lines.length) return;
  const sizes = opts.sizes ?? [first.size, 9, 8, 7];
  let chosen = sizes[sizes.length - 1] ?? 7;
  let rows: string[] = [];
  for (const size of sizes) {
    const attempt = wrapRows(font, lines, size, opts.maxLines, opts.width);
    chosen = size;
    rows = attempt.rows;
    if (!attempt.overflow) break;
  }
  const step = chosen >= 10 ? LINE_STEP : Math.max(chosen * 1.14, 8);
  rows.forEach((row, index) => {
    drawText(page, font, row, first.x, first.y - index * step, chosen, {
      maxWidth: opts.width(index),
      minSize: 6,
    });
  });
}

const slotsOf = (face: OfficialMeasuredFace, key: string): Slot[] =>
  face.fieldSlots.filter((slot) => slot.key === key);

function firstSlot(face: OfficialMeasuredFace, key: string): Slot | undefined {
  return slotsOf(face, key)[0];
}

/** Job refs (JB…) are never AWB serials. */
function awbSerial(value: string | undefined): string {
  const text = usable(value);
  if (!text || /^JB/i.test(text) || /\bJOB\b/i.test(text)) return '';
  return text;
}

/** "176-23456882" → prefix | origin | serial strip when origin is a known airport code. */
function awbReference(mawb: string, departure: string): string {
  const match = mawb.match(/^(\d{3})[-\s]?(\d{7,8})$/);
  if (!match) return '';
  const code = String(departure || '').match(/\(([A-Z]{3})\)/i)?.[1] || (/^[A-Z]{3}$/i.test(departure.trim()) ? departure.trim() : '');
  if (!code) return '';
  return `${match[1]}|${code.toUpperCase()}|${match[2]}`;
}

/**
 * Stamp live job data onto one page of the MAWB Draft face.
 * The face carries no demo text, so nothing is wiped — values are drawn straight
 * onto the measured anchors. Empty values stay empty.
 */
export function stampMawbDraftFace(
  page: PDFPage,
  fonts: MawbFonts,
  face: OfficialMeasuredFace,
  data: OfficialFaceData,
): void {
  const { latin, latinBold } = fonts;
  const put = (
    key: string,
    value: string | undefined,
    opts: { maxWidth?: number; align?: 'left' | 'right'; bold?: boolean; dx?: number; size?: number } = {},
  ) => {
    const slot = firstSlot(face, key);
    if (!slot || !value) return;
    drawText(page, opts.bold ? latinBold : latin, value, slot.x + (opts.dx ?? 0), slot.y, opts.size ?? slot.size, {
      maxWidth: opts.maxWidth,
      align: opts.align,
    });
  };

  // Parties — top of the left column. Account Number boxes share the cell height,
  // so every party line stays left of the vertical divider (never under Account No.).
  const shipper = slotsOf(face, 'shipper')[0];
  if (shipper) {
    drawBlock(page, latin, data.shipperLines ?? [], shipper, {
      maxLines: Math.max(4, slotsOf(face, 'shipper').length),
      width: () => ACCOUNT_BOX_CLEARANCE,
      sizes: [9, 8, 7, 6.5],
    });
  }
  const consignee = slotsOf(face, 'consignee')[0];
  if (consignee) {
    drawBlock(page, latin, data.consigneeLines ?? [], consignee, {
      maxLines: 5,
      width: () => ACCOUNT_BOX_CLEARANCE,
      sizes: [9, 8, 7, 6.5],
    });
  }

  // Issuing Carrier's Agent: organization name + address, two rows.
  const agentSlots = slotsOf(face, 'agent');
  if (agentSlots[0]) {
    drawText(page, latin, data.companyName ?? '', agentSlots[0].x, agentSlots[0].y, agentSlots[0].size, {
      maxWidth: LEFT_COLUMN_WIDTH,
    });
  }
  if (agentSlots[1]) {
    const detail = [data.companyAddress, data.companyPhone ? `Tel: ${data.companyPhone}` : '']
      .map(usable)
      .filter(Boolean)
      .join('  ');
    drawText(page, latin, detail, agentSlots[1].x, agentSlots[1].y, 8, {
      maxWidth: LEFT_COLUMN_WIDTH,
      minSize: 5.5,
    });
  }

  // AWB numbers — never a job number.
  const mawb = awbSerial(data.mawbNo);
  if (mawb) {
    const top = slotsOf(face, 'mawbNo').find((slot) => slot.y > 700);
    const bottom = slotsOf(face, 'mawbNo').find((slot) => slot.y < 200);
    if (top) drawText(page, latinBold, mawb, AWB_RIGHT, top.y, top.size, { align: 'right', maxWidth: 120 });
    if (bottom) drawText(page, latin, mawb, AWB_RIGHT - 1, bottom.y, bottom.size, { align: 'right', maxWidth: 100 });
    const ref = awbReference(mawb, data.departure || '');
    if (ref) put('awbRef', ref, { bold: true, maxWidth: 130 });
  }

  put('carrier', data.carrier, { maxWidth: 150 });

  // Routing.
  put('departure', data.departure, { maxWidth: 245 });
  put('toCode', data.toCode, { maxWidth: 25 });
  put('byCarrier', data.byCarrier, { maxWidth: 110 });
  put('currency', data.currency, { maxWidth: 32 });
  if (data.prepaidMark) {
    put('prepaidMark', data.prepaidMark, { maxWidth: 24 });
    put('prepaidMarkOther', data.prepaidMark, { maxWidth: 24 });
  }
  put('declaredCarriage', data.declaredCarriage, { maxWidth: 68 });
  put('declaredCustoms', data.declaredCustoms, { maxWidth: 82 });
  put('insurance', data.insurance, { maxWidth: 90 });
  put('destination', data.destination, { maxWidth: 122 });
  // Requested Flight/Date is two cells split at x ≈ 223: flight | date.
  const flightSlot = firstSlot(face, 'flightDate');
  if (flightSlot && data.flightDate) {
    const clean = usable(data.flightDate);
    const flight = clean.match(/[A-Z]{2}\d{2,4}/i)?.[0] ?? '';
    const date = flight ? clean.replace(flight, '').trim() : '';
    if (flight) {
      drawText(page, latin, flight.toUpperCase(), flightSlot.x, flightSlot.y, flightSlot.size, {
        maxWidth: 38,
      });
      if (date) drawText(page, latin, date, flightSlot.x + 43, flightSlot.y, flightSlot.size, { maxWidth: 58 });
    } else {
      drawText(page, latin, clean, flightSlot.x, flightSlot.y, flightSlot.size, { maxWidth: 100 });
    }
  }
  put('accounting', data.accounting, { maxWidth: 190 });

  // Handling information (two rows above the cargo table).
  const handling = firstSlot(face, 'handling');
  if (handling && data.handling) {
    drawBlock(page, latin, data.handling.split(/\n/), handling, {
      maxLines: 2,
      width: () => 360,
    });
  }

  // Cargo row.
  put('pieces', data.pieces, { align: 'right', dx: 20, maxWidth: 28 });
  put('grossWeight', data.grossWeight, { align: 'right', dx: 38.9, maxWidth: 46 });
  if (data.grossWeight) put('weightUnit', 'K');
  put('chargeableWeight', data.chargeableWeight, { align: 'right', dx: 38.9, maxWidth: 46 });
  put('total', data.total, { maxWidth: 60 });
  const nature = firstSlot(face, 'nature');
  if (nature && data.nature) {
    drawBlock(page, latin, String(data.nature).split(/\n/), nature, {
      maxLines: 9,
      width: () => 165,
      sizes: [Math.min(nature.size, 9), 8, 7],
    });
  }
  // Cargo totals row repeats the single cargo line.
  put('piecesTotal', data.pieces, { align: 'right', dx: 20, maxWidth: 28 });
  put('grossTotal', data.grossWeight, { align: 'right', dx: 38.9, maxWidth: 46 });

  // Execution block.
  put('executedOn', data.executedOn, { maxWidth: 90 });
  put('executedAt', data.executedAt, { maxWidth: 110 });
  const signer = usable((data.shipperLines ?? [])[0]);
  put('shipperSign', signer, { maxWidth: 235 });
}
