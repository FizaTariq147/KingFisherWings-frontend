import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { resolveCommercialPdfLogoUrl } from '../constants/reportBranding.constants';
import { getOtherReportsFormatUiLayout } from '../data/otherReportsFormatUiLayouts';
import { code128BitString } from '../templates/referenceAccurate/code128Vector';
import { resolveReportOrgChrome } from './resolveReportOrgChrome';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const BARCODE_AWB_CODE = 'BARCODE_AWB_REPORT_FORMAT';

/** Landscape sticker page matching Fresa barcode-awb-report-format. */
const PAGE_W = 1012.5;
const PAGE_H = 399.8;
const MARGIN_X = 36;
const INK = rgb(0, 0, 0);
const MUTED = rgb(0.25, 0.25, 0.25);
const NAVY = rgb(0.055, 0.302, 0.584);
const RULE = rgb(0.05, 0.05, 0.05);
const ELLIPSIS = '...';
const LOGO_MAX_H = 36;
const LOGO_MAX_W = 90;
const BARCODE_QUIET = 10;

export function isBarcodeAwbCode(code: string): boolean {
  const needle = code.trim().toUpperCase();
  if (!needle) return false;
  if (needle === BARCODE_AWB_CODE) return true;
  const twenty = needle.match(/^(.*_REPORT)_(\d+)FORMAT$/);
  if (twenty && `${twenty[1]}_FORMAT` === BARCODE_AWB_CODE) return true;
  return needle.replace(/_20FORMAT$/, '_FORMAT') === BARCODE_AWB_CODE;
}

function measure(font: PDFFont, text: string, size: number): number {
  if (!text) return 0;
  return font.widthOfTextAtSize(text, size);
}

function truncateToWidth(font: PDFFont, text: string, size: number, maxWidth: number): string {
  if (!text || maxWidth <= 0) return '';
  if (measure(font, text, size) <= maxWidth) return text;
  let out = text;
  while (out.length > 0 && measure(font, `${out}${ELLIPSIS}`, size) > maxWidth) {
    out = out.slice(0, -1);
  }
  return out ? `${out}${ELLIPSIS}` : '';
}

function pickField(
  data: InvoiceFormatPdfData,
  demoGrid: Array<{ k: string; v: string }> | undefined,
  keys: RegExp[],
  live?: string,
): string {
  const liveVal = safePdfText(live || '', '').trim();
  if (liveVal) return liveVal;
  if (data.entityBound) return '';
  for (const row of demoGrid || []) {
    if (keys.some((re) => re.test(row.k))) {
      const v = safePdfText(row.v || '', '').trim();
      if (v) return v;
    }
  }
  return '';
}

/** Prefer a 3-letter IATA code from free-text port/airport strings. */
function airportCode(raw: string, fallback = ''): string {
  const text = safePdfText(raw, '').trim().toUpperCase();
  if (!text) return fallback;
  const paren = text.match(/\(([A-Z]{3})\)/);
  if (paren) return paren[1]!;
  const token = text.match(/\b([A-Z]{3})\b/);
  if (token && !/THE|AND|FOR|AIR|INT|UAE|IND|USA/.test(token[1]!)) return token[1]!;
  if (/CHENNAI|MADRAS/.test(text)) return 'MAA';
  if (/DUBAI|DXB/.test(text)) return 'DXB';
  return fallback || text.slice(0, 3);
}

function digitsOnly(raw: string): string {
  return safePdfText(raw, '').replace(/\D/g, '');
}

function drawCode128(
  page: PDFPage,
  x: number,
  y: number,
  width: number,
  height: number,
  value: string,
): void {
  const bits = code128BitString(value);
  if (!bits || width < 1 || height < 1) return;
  const padded = `${'0'.repeat(BARCODE_QUIET)}${bits}${'0'.repeat(BARCODE_QUIET)}`;
  const moduleWidth = width / padded.length;
  let index = 0;
  while (index < padded.length) {
    if (padded[index] !== '1') {
      index += 1;
      continue;
    }
    const start = index;
    while (index < padded.length && padded[index] === '1') index += 1;
    page.drawRectangle({
      x: x + start * moduleWidth,
      y,
      width: (index - start) * moduleWidth,
      height,
      color: INK,
    });
  }
}

function centerText(
  page: PDFPage,
  text: string,
  font: PDFFont,
  size: number,
  centerX: number,
  y: number,
  color = INK,
): void {
  if (!text) return;
  const tw = measure(font, text, size);
  page.drawText(text, {
    x: centerX - tw / 2,
    y,
    size,
    font,
    color,
  });
}

/**
 * Dynamic Barcode AWB landscape sticker:
 * org letterhead, dual Code128 + human-readable MAWB, bordered info grid
 * (AIRWAY BILL / DESTINATION / PIECES / WEIGHT / HAWB / ORIGIN) — matches
 * Fresa barcode-awb sample structure with live data.
 */
export async function generateBarcodeAwbPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isBarcodeAwbCode(code)) return null;

  const layout = getOtherReportsFormatUiLayout(code);
  const demoGrid = layout?.demo?.fieldGrid;

  let orgChrome: Awaited<ReturnType<typeof resolveReportOrgChrome>> | null = null;
  try {
    orgChrome = await resolveReportOrgChrome();
  } catch {
    orgChrome = null;
  }

  const companyName = safePdfText(
    data.companyName?.trim() || orgChrome?.company?.trim() || '',
    '',
  );
  const companyAddress = safePdfText(
    data.companyAddress?.trim() || orgChrome?.address?.trim() || '',
    '',
  );
  const companyPhone = safePdfText(
    data.companyPhone?.trim() || orgChrome?.phone?.trim() || '',
    '',
  );
  const companyEmail = safePdfText(
    data.companyEmail?.trim() || orgChrome?.email?.trim() || '',
    '',
  );
  const logoUrl =
    options.logoUrl?.trim() ||
    data.logoUrl?.trim() ||
    orgChrome?.logoUrl?.trim() ||
    resolveCommercialPdfLogoUrl() ||
    undefined;

  const rawMawb =
    pickField(
      data,
      demoGrid,
      [/MAWB|AWB|Airway|Barcode/i],
      data.mawbNo || data.bookingNo || data.referenceNo || data.shipmentNumber,
    ) || (!data.entityBound ? '1760000128200001' : '');
  const barcodeValue = digitsOnly(rawMawb) || safePdfText(rawMawb, '').replace(/\s+/g, '');
  const awbDisplay =
    digitsOnly(rawMawb).slice(0, 11) ||
    safePdfText(rawMawb, '').replace(/\s+/g, '').slice(0, 14);

  const destination =
    airportCode(
      pickField(data, demoGrid, [/Dest|POD|Arrival|Discharge/i], data.pod || data.portOfDischarge),
      data.entityBound ? '' : 'MAA',
    ) || (!data.entityBound ? 'MAA' : '');
  const origin =
    airportCode(
      pickField(data, demoGrid, [/Origin|POL|Departure|Loading/i], data.pol || data.portOfLoading),
      data.entityBound ? '' : 'DXB',
    ) || (!data.entityBound ? 'DXB' : '');

  const piecesRaw = pickField(data, demoGrid, [/Pieces|Pkgs|Packages/i], data.pieces);
  const piecesNum = Number(String(piecesRaw || '').replace(/[^\d.]/g, '')) || 0;
  const piecesLabel = piecesRaw
    ? /\//.test(piecesRaw)
      ? piecesRaw
      : piecesNum > 0
        ? `1 / ${piecesNum}`
        : piecesRaw
    : data.entityBound
      ? ''
      : '1 / 3';

  const weight = pickField(data, demoGrid, [/Weight|G\.?W/i], data.grossWeight);
  const hawb = pickField(data, demoGrid, [/HAWB|HBL/i], data.hawbNo || data.hblNo);
  const productCode = pickField(data, demoGrid, [/Product|Commodity/i], data.commodity);
  const carrier =
    pickField(data, demoGrid, [/Airline|Carrier/i], data.carrier) ||
    (!data.entityBound ? 'AIRLINE' : '');

  const printedBy = safePdfText(data.printedBy || '', '');
  const printedDate = safePdfText(
    data.printedDate ||
      new Date().toLocaleString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
        timeZoneName: 'short',
      }),
    '',
  );

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const serif = await pdf.embedFont(StandardFonts.TimesRomanBold);
  const logo = await embedOrganizationPdfLogo(pdf, logoUrl, {
    maxHeight: LOGO_MAX_H,
    allowProductFallback: true,
  });

  const page = pdf.addPage([PAGE_W, PAGE_H]);
  const contentW = PAGE_W - MARGIN_X * 2;
  const centerX = PAGE_W / 2;

  // Compact letterhead
  let y = PAGE_H - 14;
  let logoDrawW = logo.width;
  let logoDrawH = logo.height;
  if (logo.image) {
    if (logoDrawW > LOGO_MAX_W) {
      const s = LOGO_MAX_W / logoDrawW;
      logoDrawW *= s;
      logoDrawH *= s;
    }
    if (logoDrawH > LOGO_MAX_H) {
      const s = LOGO_MAX_H / logoDrawH;
      logoDrawW *= s;
      logoDrawH *= s;
    }
    page.drawImage(logo.image, {
      x: MARGIN_X,
      y: y - logoDrawH,
      width: logoDrawW,
      height: logoDrawH,
    });
  }
  const companyMaxW = 320;
  const right = PAGE_W - MARGIN_X;
  let ry = y - 2;
  if (companyName) {
    const name = truncateToWidth(bold, companyName.toUpperCase(), 11, companyMaxW);
    page.drawText(name, {
      x: right - measure(bold, name, 11),
      y: ry - 11,
      size: 11,
      font: bold,
      color: NAVY,
    });
    ry -= 13;
  }
  for (const raw of [companyAddress, companyPhone, companyEmail].filter(Boolean)) {
    const line = truncateToWidth(font, raw, 7, companyMaxW);
    page.drawText(line, {
      x: right - measure(font, line, 7),
      y: ry - 7,
      size: 7,
      font,
      color: MUTED,
    });
    ry -= 9;
  }
  y = Math.min(y - (logo.image ? logoDrawH : 0), ry) - 6;

  // Carrier name (replaces sample airline logo mark — no Fresa/AA asset)
  if (carrier) {
    centerText(page, carrier.toUpperCase(), bold, 14, centerX, y - 14, NAVY);
    y -= 22;
  }

  // Dual barcodes + human-readable (reference sample)
  const barcodeW = Math.min(420, contentW * 0.45);
  const barcodeH = 42;
  const barcodeX = centerX - barcodeW / 2;
  if (barcodeValue) {
    drawCode128(page, barcodeX, y - barcodeH, barcodeW, barcodeH, barcodeValue);
    y -= barcodeH + 4;
    centerText(page, barcodeValue, serif, 22, centerX, y - 20);
    y -= 26;
    drawCode128(page, barcodeX, y - barcodeH, barcodeW, barcodeH, barcodeValue);
    y -= barcodeH + 4;
    centerText(page, barcodeValue, serif, 14, centerX, y - 14);
    y -= 22;
  }

  // Info grid
  const gridTop = y;
  const gridW = Math.min(520, contentW * 0.62);
  const gridX = centerX - gridW / 2;
  const row1 = 48;
  const row2 = 52;
  const row3 = 70;
  const gridH = row1 + row2 + row3;
  const colMid = gridX + gridW * 0.48;

  page.drawRectangle({
    x: gridX,
    y: gridTop - gridH,
    width: gridW,
    height: gridH,
    borderColor: RULE,
    borderWidth: 1.1,
  });

  // Row 1: AIRWAY BILL NO.
  page.drawLine({
    start: { x: gridX, y: gridTop - row1 },
    end: { x: gridX + gridW, y: gridTop - row1 },
    thickness: 0.9,
    color: RULE,
  });
  centerText(page, 'AIRWAY BILL NO.', font, 8, centerX, gridTop - 12, MUTED);
  centerText(page, awbDisplay, bold, 18, centerX, gridTop - 36);

  // Row 2: DESTINATION | TOTAL NO. OF PIECES
  page.drawLine({
    start: { x: gridX, y: gridTop - row1 - row2 },
    end: { x: gridX + gridW, y: gridTop - row1 - row2 },
    thickness: 0.9,
    color: RULE,
  });
  page.drawLine({
    start: { x: colMid, y: gridTop - row1 - row2 },
    end: { x: colMid, y: gridTop - row1 },
    thickness: 0.9,
    color: RULE,
  });
  const leftCx = gridX + (colMid - gridX) / 2;
  const rightCx = colMid + (gridX + gridW - colMid) / 2;
  centerText(page, 'DESTINATION', font, 7.5, leftCx, gridTop - row1 - 12, MUTED);
  centerText(page, destination, bold, 16, leftCx, gridTop - row1 - 36);
  centerText(page, 'TOTAL NO. OF PIECES', font, 7.5, rightCx, gridTop - row1 - 12, MUTED);
  centerText(page, piecesLabel, bold, 16, rightCx, gridTop - row1 - 36);

  // Row 3: WEIGHT / PRODUCT CODE | HAWB / ORIGIN
  page.drawLine({
    start: { x: colMid, y: gridTop - gridH },
    end: { x: colMid, y: gridTop - row1 - row2 },
    thickness: 0.9,
    color: RULE,
  });
  const row3Top = gridTop - row1 - row2;
  centerText(page, 'WEIGHT', font, 7.5, leftCx, row3Top - 12, MUTED);
  if (weight) centerText(page, weight, bold, 12, leftCx, row3Top - 28);
  centerText(
    page,
    productCode ? `PRODUCT CODE : ${productCode}` : 'PRODUCT CODE :',
    font,
    8,
    leftCx,
    gridTop - gridH + 10,
    MUTED,
  );

  centerText(page, 'HAWB NO.', font, 7.5, rightCx, row3Top - 12, MUTED);
  if (hawb) centerText(page, hawb, bold, 12, rightCx, row3Top - 28);
  centerText(
    page,
    origin ? `ORIGIN ${origin}` : 'ORIGIN',
    bold,
    11,
    rightCx,
    gridTop - gridH + 10,
  );

  // Footer
  const footerY = 14;
  const size = 7;
  const left = `Printed By : ${printedBy || '—'}`;
  const mid = printedDate;
  const pageLabel = 'Page 1 of 1';
  page.drawText(truncateToWidth(font, left, size, contentW * 0.35), {
    x: MARGIN_X,
    y: footerY,
    size,
    font,
    color: MUTED,
  });
  const midText = truncateToWidth(font, mid, size, contentW * 0.3);
  page.drawText(midText, {
    x: centerX - measure(font, midText, size) / 2,
    y: footerY,
    size,
    font,
    color: MUTED,
  });
  page.drawText(pageLabel, {
    x: PAGE_W - MARGIN_X - measure(bold, pageLabel, size),
    y: footerY,
    size,
    font: bold,
    color: MUTED,
  });

  const bytes = await pdf.save();
  return new Blob([bytes], { type: 'application/pdf' });
}
