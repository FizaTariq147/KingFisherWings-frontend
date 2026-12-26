import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import pinPdfUrl from '../assets/HBL_Sea_Waybill_Pin_Page1.pdf?url';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { buildHblValues } from '../catalogue/buildHblValues';
import { appendAttachedCargo } from '../catalogue/generateCatalogueFacePdf';
import { numberToWords } from '../catalogue/numberWords';
import { cleanLines, measure, resolveOrgBlock, wrapLines } from './catalogDynamicFaceKit';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

/**
 * HBL Sea Waybill (non-negotiable) — KingFisher's own form, not a Fresa format.
 * The pinned page holds only the form: grid, labels and conditions, without any
 * sample shipment. Live values are printed in the form's typewriter face.
 */
export const HBL_SEA_WAYBILL_CODE = 'HBL_SEA_WAYBILL';

export function isHblSeaWaybillCode(code: string | null | undefined): boolean {
  return /^HBL_SEA_WAYBILL$/i.test(String(code || '').trim());
}

const INK = rgb(0, 0, 0);
/** Pin mid-page watermark (COPY / Non Negotiable) — pale blue. */
const WATERMARK = rgb(0.84, 0.89, 0.976);
const BODY = 9;
const CARGO = 8;
const ATTACHED_NOTE = 'AS PER ATTACHED LIST';

/** Form content box. */
const FORM = {
  right: 575.9,
  rule: 0.5,
} as const;

/**
 * Major pin section rules (from TP-251218 page-1 constructPath).
 * Restroked so the hairlines of the pinned page stay visible in print.
 */
const PIN_H_RULES: ReadonlyArray<readonly [number, number, number]> = [
  // [x1, x2, y]
  [23.1, 575.9, 780.2],
  [298.4, 574.7, 749.0],
  [23.1, 575.9, 706.0],
  [298.4, 574.7, 653.0],
  [23.1, 575.9, 630.0],
  [23.1, 575.9, 555.2],
  [23.1, 575.9, 534.0],
  [23.1, 575.9, 513.0],
  [23.1, 575.9, 491.0],
  [23.1, 575.9, 479.0],
  [23.1, 575.9, 297.5],
  [23.1, 575.9, 276.0],
  [23.1, 575.9, 125.5],
  [288.2, 574.5, 106.0],
  [288.2, 574.5, 85.5],
  [348.6, 575.3, 64.5],
  [23.1, 288.1, 38.0],
  [325.9, 575.3, 32.5],
];

const PIN_V_RULES: ReadonlyArray<readonly [number, number, number]> = [
  // [x, y1, y2]
  [298.4, 555.7, 780.2],
  [207.1, 491.4, 555.2],
  [391.3, 492.8, 555.2],
  [177.7, 104.4, 275.9],
  [288.2, 37.5, 275.9],
  [353.2, 104.4, 275.9],
  [464.4, 104.4, 275.9],
  [119.1, 459.3, 479.1],
  [176.2, 459.3, 479.1],
  [414.3, 459.3, 479.1],
  [500.0, 459.3, 479.1],
];

type Fonts = { font: PDFFont; bold: PDFFont; mono: PDFFont; monoBold: PDFFont };

function t(v: string | undefined | null): string {
  return safePdfText(String(v || ''), '').trim();
}

/** Restroke internal section rules only — never invent an outer page frame. */
function strokePinGrid(page: PDFPage): void {
  for (const [x1, x2, y] of PIN_H_RULES) {
    page.drawLine({
      start: { x: x1, y },
      end: { x: x2, y },
      thickness: FORM.rule,
      color: INK,
    });
  }
  for (const [x, y1, y2] of PIN_V_RULES) {
    page.drawLine({
      start: { x, y: y1 },
      end: { x, y: y2 },
      thickness: FORM.rule,
      color: INK,
    });
  }
}

type LineOptions = { size?: number; font?: PDFFont; right?: boolean };

/** One line, made smaller until all of it fits its box. Returns the printed width. */
function putLine(
  page: PDFPage,
  fonts: Fonts,
  x: number,
  y: number,
  text: string,
  maxW: number,
  { size = BODY, font = fonts.mono, right = false }: LineOptions = {},
): number {
  const value = t(text).replace(/\s+/g, ' ');
  if (!value) return 0;
  const full = measure(font, value, size);
  const fitted = full > maxW ? (size * maxW) / full : size;
  const width = Math.min(full, maxW);
  page.drawText(value, { x: right ? x - width : x, y, size: fitted, font, color: INK });
  return width;
}

type Box = { x: number; y: number; w: number; /** lowest baseline */ floor: number; size?: number; min?: number };

/** Wrapped lines at the largest size that shows all of the text, or null when it cannot fit. */
function fitBlock(font: PDFFont, text: string, box: Box): { lines: string[]; size: number } | null {
  const largest = box.size ?? BODY;
  for (let size = largest; size >= (box.min ?? 5); size -= 0.25) {
    const lines = wrapLines(font, text, size, box.w);
    if (box.y - (lines.length - 1) * (size + 0.5) >= box.floor) return { lines, size };
  }
  return null;
}

/** Prints a block; returns false, with nothing printed, when it does not fit. */
function putBlock(page: PDFPage, fonts: Fonts, text: string, box: Box): boolean {
  const fitted = fitBlock(fonts.mono, text, box);
  fitted?.lines.forEach((line, i) => {
    page.drawText(line, {
      x: box.x,
      y: box.y - i * (fitted.size + 0.5),
      size: fitted.size,
      font: fonts.mono,
      color: INK,
    });
  });
  return Boolean(fitted);
}

const assetCache = new Map<string, ArrayBuffer>();

async function loadAssetBytes(url: string, relativeFromCwd: string): Promise<ArrayBuffer> {
  const cached = assetCache.get(relativeFromCwd);
  if (cached) return cached.slice(0);
  let bytes: ArrayBuffer | undefined;
  try {
    const res = await fetch(url);
    if (res.ok) bytes = await res.arrayBuffer();
  } catch {
    // Vitest/Node path fallback
  }
  if (!bytes) {
    const { readFile } = await import('node:fs/promises');
    const { join } = await import('node:path');
    let filePath = join(process.cwd(), relativeFromCwd);
    if (typeof url === 'string' && url.includes('assets/')) {
      const idx = url.indexOf('src/features/reports/assets/');
      if (idx >= 0) filePath = join(process.cwd(), url.slice(idx).split('?')[0]);
    }
    const buf = await readFile(filePath);
    bytes = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  }
  assetCache.set(relativeFromCwd, bytes.slice(0));
  return bytes.slice(0);
}

async function loadPinPage1Bytes(): Promise<ArrayBuffer> {
  return loadAssetBytes(pinPdfUrl, 'src/features/reports/assets/HBL_Sea_Waybill_Pin_Page1.pdf');
}

/** "COPY" over "Non Negotiable", painted before the cargo so it never covers a value. */
function paintCopyWatermark(page: PDFPage, fonts: Fonts): void {
  const boxX = 127.3;
  const boxW = 308.23;
  const copy = 'COPY';
  const copySize = 64;
  const copyW = measure(fonts.bold, copy, copySize);
  page.drawText(copy, {
    x: boxX + (boxW - copyW) / 2,
    y: 368,
    size: copySize,
    font: fonts.bold,
    color: WATERMARK,
  });
  const nn = 'Non Negotiable';
  const nnSize = 16;
  const nnW = measure(fonts.font, nn, nnSize);
  page.drawText(nn, {
    x: boxX + (boxW - nnW) / 2,
    y: 348,
    size: nnSize,
    font: fonts.font,
    color: WATERMARK,
  });
}

/** Lines of the cargo box. Returns true when something has to go to the attached list. */
function putCargo(page: PDFPage, fonts: Fonts, values: ReturnType<typeof buildHblValues>): boolean {
  const v = values.text;
  const rows = values.tables.charges.filter((row) => row.container);
  let attached = false;

  const listed = rows.length <= 8;
  const step = CARGO + 1;
  const top = listed ? Math.max(323.2, 302 + (rows.length - 1) * step) : 323.2;
  const single = rows.length === 1;
  if (listed) {
    rows.forEach((row, i) => {
      const y = top - i * step;
      const type = i ? '' : [single ? v.containerType : '', v.loadType?.toUpperCase()].filter(Boolean).join(' ');
      const typeW = type ? Math.min(measure(fonts.mono, type, CARGO), 110) : 0;
      putLine(page, fonts, 26, y, row.container ?? '', 78, { size: CARGO });
      const sealW = putLine(page, fonts, 108, y, row.sealNo ? `/ ${row.sealNo}` : '', 380 - typeW, { size: CARGO });
      putLine(page, fonts, Math.max(182, 108 + sealW + 8), y, type, typeW, { size: CARGO });
    });
  } else {
    putLine(page, fonts, 26, top, ATTACHED_NOTE, 200, { size: CARGO });
    attached = true;
  }

  const floor = top + step + 3;
  const column = (text: string, box: Omit<Box, 'floor' | 'min'>) => {
    if (putBlock(page, fonts, text, { ...box, floor, min: 6 })) return;
    attached = true;
    putBlock(page, fonts, ATTACHED_NOTE, { ...box, floor });
  };
  column(v.marks ?? '', { x: 26, y: 445.5, w: 90, size: CARGO });
  column([v.containerCountType, v.packages].filter(Boolean).join('\n'), { x: 121, y: 445.5, w: 54, size: 7.25 });

  putLine(page, fonts, 180, 453.5, '"SHIPPER\'S LOAD,COUNT,SEALED & WEIGHT S.T.C."', 230, { size: CARGO });
  const terms = [v.freightText && `=${v.freightText}=`, v.loadType?.toUpperCase()].filter(Boolean).join('\n');
  const goods = { x: 180, y: 444.5, w: 230, size: CARGO, min: 6 };
  if (!putBlock(page, fonts, [v.commodity, terms].filter(Boolean).join('\n'), { ...goods, floor })) {
    attached = true;
    putBlock(page, fonts, [ATTACHED_NOTE, terms].filter(Boolean).join('\n'), { ...goods, floor });
  }

  const amount = (value: string | undefined, unit: string, x: number, w: number) => {
    if (!value) return;
    putLine(page, fonts, x, 445.5, value, w, { size: CARGO, right: true });
    putLine(page, fonts, x, 435, unit, w, { size: CARGO, right: true });
  };
  amount(v.weightNumber, v.weightUnit || 'KGS', 497, 80);
  amount(v.volumeNumber, 'CBM', 573, 70);
  return attached;
}

/** The form with the job's values; cargo that does not fit continues on an attached list. */
export async function generateHblSeaWaybillPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isHblSeaWaybillCode(code)) return null;

  const org = await resolveOrgBlock(data, options);
  const values = buildHblValues(data);
  const v = values.text;
  const pinDoc = await PDFDocument.load(await loadPinPage1Bytes(), { ignoreEncryption: true });
  const out = await PDFDocument.create();
  const [page] = await out.copyPages(pinDoc, [0]);
  out.addPage(page);

  const [font, bold, mono, monoBold] = await Promise.all(
    [StandardFonts.Helvetica, StandardFonts.HelveticaBold, StandardFonts.Courier, StandardFonts.CourierBold].map(
      (name) => out.embedFont(name),
    ),
  );
  const fonts = { font, bold, mono, monoBold } as Fonts;
  const logo = await embedOrganizationPdfLogo(out, org.logoUrl || options.logoUrl || data.logoUrl, {
    maxHeight: 36,
    allowProductFallback: true,
  });

  strokePinGrid(page);
  paintCopyWatermark(page, fonts);

  const block = (lines: string[] | undefined, x: number, y: number, floor: number) =>
    putBlock(page, fonts, cleanLines(lines).join('\n'), { x, y, w: 262, floor, min: 4 });
  const line = (text: string | undefined, x: number, y: number, w: number) =>
    putLine(page, fonts, x, y, text ?? '', w);

  const booking = t(data.bookingNo || data.referenceNo);
  const reference = t(data.referenceNo);
  block(data.shipperLines, 31, 765, 710);
  line(booking, 308, 764, 122);
  line(data.hblNo || data.hawbNo, 440, 764, 132);
  block(
    [
      data.jobNumber ? `JOB: ${data.jobNumber}` : '',
      reference && reference !== booking ? `REF: ${reference}` : '',
    ],
    308,
    730,
    710,
  );

  block(data.consigneeLines, 31, 690, 634);
  block([org.company, ...org.address.split(/\r?\n/), org.phone && `TEL : ${org.phone}`], 308, 690, 657);
  const loading = t(data.portOfLoading || data.pol);
  const discharge = t(data.portOfDischarge || data.pod);
  const origin = t((data as { countryOfOrigin?: string }).countryOfOrigin) || loading;
  line(origin, 308, 635, 262);

  block(data.notifyLines, 31, 614, 559);
  block(t(data.remarks).split(/\r?\n/), 308, 614, 559);

  // Some records repeat the vessel name in the voyage field.
  const vessel = v.vessel || t(data.carrier);
  const voyage = [v.voyage, t(data.voyageNo)].find((n) => n && n.toUpperCase() !== vessel.toUpperCase());
  line(v.preCarriage, 28, 538.5, 175);
  line(t(data.placeOfReceipt) || loading, 212.5, 538.5, 175);
  line(discharge, 396.8, 538.5, 175);
  line(voyage ? `${vessel} V# ${voyage}` : vessel, 28, 517.6, 175);
  line(loading, 212.5, 517.6, 175);
  line(t(data.placeOfDelivery) || discharge, 396.8, 517.6, 175);

  const attached = putCargo(page, fonts, values);

  const count = Number(v.containerCount) || 0;
  const total = count
    ? `${numberToWords(count)}(${count}) CONTAINER${count === 1 ? '' : 'S'} ONLY`
    : v.piecesWords;
  line(total, 195, 289.5, 375);

  if (v.freight) line('FREIGHT ALL AS ARRANGED', 30.4, 259.3, 144);
  line(v.originals || 'NIL', 295.9, 89.9, 122);
  line(v.onBoard, 427.7, 89.9, 144);
  line(v.issuePlaceDate, 352.9, 68.3, 218);
  const carrier = org.company || t(data.carrier);
  if (carrier) {
    putLine(page, fonts, 317.6, 54.5, `${carrier.toUpperCase()} AS CARRIER`, 254, { size: 8, font: fonts.monoBold });
  }
  page.drawText(`of ${attached ? 3 : 2}`, { x: 301.1, y: 19, size: 9, font: fonts.font, color: INK });

  if (logo?.image) {
    // The right edge stays inside the form.
    const lh = Math.min(logo.height, 32);
    const lw = Math.min(logo.width, 70);
    page.drawImage(logo.image, {
      x: Math.max(500, FORM.right - 2.5 - lw),
      y: 842 - 10 - lh,
      width: lw,
      height: lh,
    });
  }

  const bytes = await out.save();
  const form = new Blob([bytes as BlobPart], { type: 'application/pdf' });
  return attached ? appendAttachedCargo(form, data) : form;
}
