import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { resolveCommercialPdfLogoUrl } from '../constants/reportBranding.constants';
import { getSeaDocsExtraFormatUiLayout } from '../data/seaDocsExtraFormatUiLayouts';
import { resolveReportOrgChrome } from './resolveReportOrgChrome';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const JOB_HOUSES_RECORD_LIST_REPORT_FORMAT = 'JOB_HOUSES_RECORD_LIST_REPORT_FORMAT';

const PAGE_W = 594;
const PAGE_H = 841.9;
const MARGIN_X = 28;
const MARGIN_TOP = 36;
const NAVY = rgb(0.059, 0.302, 0.588);
const TITLE_ORANGE = rgb(0.969, 0.635, 0.106);
const HEADER_FILL = rgb(0.92, 0.92, 0.92);
const INK = rgb(0.08, 0.08, 0.08);
const MUTED = rgb(0.35, 0.35, 0.35);
const RULE = rgb(0.12, 0.12, 0.12);
const WHITE = rgb(1, 1, 1);
const FOOTER_H = 18;
const ELLIPSIS = '...';
const BODY = 7;
const META = 8;
const HDR = 6.5;
const LINE_H = 9;
const PAD_X = 3;
const PAD_Y = 4;
const MAX_LINES = 8;
const LOGO_MAX_H = 42;
const LOGO_MAX_W = 100;

const DEFAULT_HEADERS = [
  'House B/L',
  'Shipper',
  'Consignee',
  'PP/CC',
  'POF',
  'Forwarder',
  'Pkgs',
  'Weight',
  'Volume',
] as const;

const COL_SHARES = [0.13, 0.12, 0.12, 0.055, 0.065, 0.12, 0.055, 0.12, 0.115] as const;

/** Id / qty columns: single-line truncate avoids splitting House B/L tokens. */
const TRUNCATE_COL_IDX = new Set([0, 3, 4, 6]);

export function isJobHousesRecordListCode(code: string): boolean {
  const needle = code.trim().toUpperCase();
  if (!needle) return false;
  if (needle === JOB_HOUSES_RECORD_LIST_REPORT_FORMAT) return true;
  if (needle === 'JOB_HOUSE_RECORD_LIST_REPORT_FORMAT') return true;
  return false;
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

function wrapText(
  font: PDFFont,
  text: string,
  size: number,
  maxWidth: number,
  maxLines = MAX_LINES,
): string[] {
  const raw = safePdfText(text, '').replace(/\r\n/g, '\n').trim();
  if (!raw || maxWidth <= 0 || maxLines <= 0) return [];
  const lines: string[] = [];
  const pushWrapped = (cleaned: string) => {
    if (!cleaned) return;
    if (measure(font, cleaned, size) <= maxWidth) {
      if (lines.length < maxLines) lines.push(cleaned);
      return;
    }
    const words = cleaned.split(/\s+/);
    let current = '';
    for (const word of words) {
      if (lines.length >= maxLines) break;
      const next = current ? `${current} ${word}` : word;
      if (measure(font, next, size) <= maxWidth) {
        current = next;
        continue;
      }
      if (current) {
        lines.push(current);
        current = '';
        if (lines.length >= maxLines) break;
      }
      if (measure(font, word, size) <= maxWidth) {
        current = word;
      } else {
        let rest = word;
        while (rest && lines.length < maxLines) {
          let take = rest.length;
          while (take > 1 && measure(font, rest.slice(0, take), size) > maxWidth) take -= 1;
          const piece = truncateToWidth(font, rest.slice(0, take), size, maxWidth);
          if (!piece) break;
          lines.push(piece);
          rest = rest.slice(take);
        }
        current = '';
      }
    }
    if (current && lines.length < maxLines) lines.push(current);
  };
  for (const para of raw.split('\n')) {
    if (lines.length >= maxLines) break;
    pushWrapped(para.replace(/\s+/g, ' ').trim());
  }
  return lines;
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

function parseNum(s: string): number {
  const n = Number(String(s).replace(/,/g, '').trim());
  return Number.isFinite(n) ? n : 0;
}

function buildTable(
  data: InvoiceFormatPdfData,
  layout: ReturnType<typeof getSeaDocsExtraFormatUiLayout>,
): { headers: string[]; rows: string[][] } {
  const headers =
    data.tableHeaders?.map((h) => safePdfText(h, '')) ||
    layout?.demo?.tableHeaders?.map((h) => safePdfText(h, '')) ||
    [...DEFAULT_HEADERS];
  while (headers.length < 9) headers.push('');
  const trimmedHeaders = headers.slice(0, 9);

  if (data.tableRows?.length) {
    return {
      headers: trimmedHeaders,
      rows: data.tableRows.map((row) => {
        const cells = row.map((c) => safePdfText(c || '', ''));
        while (cells.length < 9) cells.push('');
        return cells.slice(0, 9);
      }),
    };
  }
  if (data.entityBound) {
    return { headers: trimmedHeaders, rows: [] };
  }
  const demoRows = layout?.demo?.tableRows || [];
  return {
    headers: trimmedHeaders,
    rows: demoRows.map((row) => {
      const cells = row.map((c) => safePdfText(c || '', ''));
      while (cells.length < 9) cells.push('');
      return cells.slice(0, 9);
    }),
  };
}

function drawColorFooter(
  page: PDFPage,
  font: PDFFont,
  bold: PDFFont,
  marginX: number,
  contentW: number,
  printedBy: string,
  printedDate: string,
  pageNum: number,
  pageTotal: number,
): void {
  const footerY = 22;
  const navyW = contentW * 0.4;
  const orangeW = contentW * 0.3;
  const redW = contentW - navyW - orangeW;
  const textY = footerY + 5.5;
  const size = 7;
  const ORANGE = rgb(0.965, 0.635, 0.106);
  const RED = rgb(0.871, 0.122, 0.145);
  page.drawRectangle({
    x: marginX,
    y: footerY,
    width: navyW,
    height: FOOTER_H,
    color: NAVY,
  });
  page.drawRectangle({
    x: marginX + navyW,
    y: footerY,
    width: orangeW,
    height: FOOTER_H,
    color: ORANGE,
  });
  page.drawRectangle({
    x: marginX + navyW + orangeW,
    y: footerY,
    width: redW,
    height: FOOTER_H,
    color: RED,
  });
  const left = `Printed By : ${printedBy || '—'}`;
  const mid = printedDate;
  const powered = 'KingFisher Wings';
  const pageLabel = `Page ${pageNum} of ${pageTotal}`;
  page.drawText(truncateToWidth(font, left, size, navyW - 10), {
    x: marginX + 5,
    y: textY,
    size,
    font,
    color: WHITE,
  });
  const midText = truncateToWidth(font, mid, size, orangeW - 10);
  page.drawText(midText, {
    x: marginX + navyW + (orangeW - measure(font, midText, size)) / 2,
    y: textY,
    size,
    font,
    color: WHITE,
  });
  page.drawText(truncateToWidth(font, powered, size, redW - measure(bold, pageLabel, size) - 16), {
    x: marginX + navyW + orangeW + 5,
    y: textY,
    size,
    font,
    color: WHITE,
  });
  page.drawText(pageLabel, {
    x: marginX + contentW - measure(bold, pageLabel, size) - 6,
    y: textY,
    size,
    font: bold,
    color: WHITE,
  });
}

function drawTableHeader(
  page: PDFPage,
  bold: PDFFont,
  marginX: number,
  y: number,
  contentW: number,
  colW: number[],
  headers: string[],
): number {
  const headerH = 20;
  page.drawRectangle({
    x: marginX,
    y: y - headerH,
    width: contentW,
    height: headerH,
    color: HEADER_FILL,
  });
  page.drawRectangle({
    x: marginX,
    y: y - headerH,
    width: contentW,
    height: headerH,
    borderColor: RULE,
    borderWidth: 0.65,
  });
  let x = marginX;
  headers.forEach((label, i) => {
    const w = colW[i]!;
    if (i > 0) {
      page.drawLine({
        start: { x, y: y - headerH },
        end: { x, y },
        thickness: 0.45,
        color: RULE,
      });
    }
    const lines = wrapText(bold, label, HDR, w - PAD_X * 2, 2);
    lines.forEach((line, li) => {
      page.drawText(line, {
        x: x + PAD_X,
        y: y - 8 - li * (HDR + 2),
        size: HDR,
        font: bold,
        color: INK,
      });
    });
    x += w;
  });
  return y - headerH;
}

/**
 * Dynamic Job Houses Record List — org letterhead, field grid, growing house table.
 */
export async function generateJobHousesRecordListPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isJobHousesRecordListCode(code)) return null;

  const layout = getSeaDocsExtraFormatUiLayout(code) || getSeaDocsExtraFormatUiLayout(JOB_HOUSES_RECORD_LIST_REPORT_FORMAT);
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
  const companyWeb = safePdfText(
    data.companyWeb?.trim() || orgChrome?.web?.trim() || '',
    '',
  );
  const logoUrl =
    options.logoUrl?.trim() ||
    data.logoUrl?.trim() ||
    orgChrome?.logoUrl?.trim() ||
    resolveCommercialPdfLogoUrl() ||
    undefined;

  const jobNo = pickField(data, demoGrid, [/Job/i], data.jobNumber);
  const asOf = pickField(data, demoGrid, [/As Of|Date/i], data.invoiceDate);
  const customer = pickField(data, demoGrid, [/Customer/i], data.billToName);
  const status = pickField(data, demoGrid, [/Status/i], '');

  const { headers, rows } = buildTable(data, layout);
  const contentW = PAGE_W - MARGIN_X * 2;
  const colW = COL_SHARES.map((s) => contentW * s);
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
      }),
    '',
  );

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const logo = await embedOrganizationPdfLogo(pdf, logoUrl, {
    maxHeight: LOGO_MAX_H,
    allowProductFallback: true,
  });

  const floor = 22 + FOOTER_H + 12;
  let page = pdf.addPage([PAGE_W, PAGE_H]);
  let y = PAGE_H - MARGIN_TOP;

  const drawLetterhead = () => {
    let ly = PAGE_H - MARGIN_TOP;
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
        y: ly - logoDrawH,
        width: logoDrawW,
        height: logoDrawH,
      });
    }
    const companyMaxW = Math.min(270, contentW * 0.48);
    const right = PAGE_W - MARGIN_X;
    let ry = ly - 2;
    if (companyName) {
      const name = truncateToWidth(bold, companyName.toUpperCase(), 11, companyMaxW);
      page.drawText(name, {
        x: right - measure(bold, name, 11),
        y: ry - 11,
        size: 11,
        font: bold,
        color: NAVY,
      });
      ry -= 14;
    }
    for (const line of wrapText(
      font,
      [companyAddress, companyWeb ? `WEB : ${companyWeb}` : ''].filter(Boolean).join('\n'),
      7.5,
      companyMaxW,
      4,
    )) {
      page.drawText(line, {
        x: right - measure(font, line, 7.5),
        y: ry - 7.5,
        size: 7.5,
        font,
        color: MUTED,
      });
      ry -= 10;
    }
    for (const raw of [
      companyPhone ? `PHONE: ${companyPhone}` : '',
      companyEmail ? `EMAIL: ${companyEmail}` : '',
    ].filter(Boolean)) {
      const line = truncateToWidth(font, raw, 7.5, companyMaxW);
      page.drawText(line, {
        x: right - measure(font, line, 7.5),
        y: ry - 7.5,
        size: 7.5,
        font,
        color: MUTED,
      });
      ry -= 10;
    }
    return Math.min(ly - (logo.image ? logoDrawH : 0), ry) - 12;
  };

  y = drawLetterhead();

  const titleH = 22;
  page.drawRectangle({
    x: MARGIN_X,
    y: y - titleH,
    width: contentW,
    height: titleH,
    color: TITLE_ORANGE,
  });
  const titleNeedle = jobNo || '—';
  const title = `JOB HOUSES / RECORD LIST / JOB NO - ${titleNeedle}`;
  const titleLines = wrapText(bold, title, 9.5, contentW - 16, 2);
  titleLines.forEach((line, i) => {
    const tw = measure(bold, line, 9.5);
    page.drawText(line, {
      x: MARGIN_X + (contentW - tw) / 2,
      y: y - 9 - i * 10,
      size: 9.5,
      font: bold,
      color: WHITE,
    });
  });
  y -= titleH + 10;

  const gridFields: Array<[string, string]> = [
    ['Job No.', jobNo],
    ['Customer', customer],
    ['Status', status],
    ['As Of', asOf],
  ].filter(([, v]) => v || !data.entityBound) as Array<[string, string]>;

  const colHalf = contentW / 2 - 8;
  let rowIdx = 0;
  for (let i = 0; i < gridFields.length; i += 2) {
    const left = gridFields[i];
    const right = gridFields[i + 1];
    let rowH = META + 4;
    const leftLines = left
      ? wrapText(font, left[1], META, colHalf - 70, 2)
      : [];
    const rightLines = right
      ? wrapText(font, right[1], META, colHalf - 70, 2)
      : [];
    rowH = Math.max(rowH, Math.max(leftLines.length, rightLines.length) * (META + 2) + 4);
    if (left) {
      page.drawText(`${left[0]} :`, {
        x: MARGIN_X,
        y: y - META,
        size: META,
        font: bold,
        color: INK,
      });
      leftLines.forEach((line, li) => {
        page.drawText(line, {
          x: MARGIN_X + 68,
          y: y - META - li * (META + 2),
          size: META,
          font,
          color: INK,
        });
      });
    }
    if (right) {
      page.drawText(`${right[0]} :`, {
        x: MARGIN_X + contentW / 2,
        y: y - META,
        size: META,
        font: bold,
        color: INK,
      });
      rightLines.forEach((line, li) => {
        page.drawText(line, {
          x: MARGIN_X + contentW / 2 + 68,
          y: y - META - li * (META + 2),
          size: META,
          font,
          color: INK,
        });
      });
    }
    y -= rowH;
    rowIdx += 1;
    if (rowIdx >= 2) break;
  }
  y -= 8;

  const pages: PDFPage[] = [page];
  y = drawTableHeader(page, bold, MARGIN_X, y, contentW, colW, headers);

  let totalPkgs = 0;
  let totalWeight = 0;
  let totalVolume = 0;

  const cellLinesFor = (cell: string, i: number) => {
    const w = colW[i]! - PAD_X * 2;
    if (TRUNCATE_COL_IDX.has(i)) {
      const line = truncateToWidth(font, cell, BODY, w);
      return line ? [line] : [];
    }
    return wrapText(font, cell, BODY, w, MAX_LINES);
  };

  for (const row of rows) {
    const cellLines = row.map((cell, i) => cellLinesFor(cell, i));
    const lineCount = Math.max(1, ...cellLines.map((l) => l.length || 1));
    const rowH = PAD_Y * 2 + lineCount * LINE_H;
    if (y - rowH < floor) {
      page = pdf.addPage([PAGE_W, PAGE_H]);
      pages.push(page);
      y = PAGE_H - MARGIN_TOP - 8;
      y = drawTableHeader(page, bold, MARGIN_X, y, contentW, colW, headers);
    }
    const bottom = y - rowH;
    page.drawRectangle({
      x: MARGIN_X,
      y: bottom,
      width: contentW,
      height: rowH,
      borderColor: RULE,
      borderWidth: 0.55,
    });
    let cx = MARGIN_X;
    cellLines.forEach((lines, i) => {
      const w = colW[i]!;
      if (i > 0) {
        page.drawLine({
          start: { x: cx, y: bottom },
          end: { x: cx, y },
          thickness: 0.4,
          color: RULE,
        });
      }
      lines.forEach((line, li) => {
        page.drawText(line, {
          x: cx + PAD_X,
          y: y - PAD_Y - BODY - li * LINE_H,
          size: BODY,
          font,
          color: INK,
        });
      });
      cx += w;
    });
    y = bottom;
    totalPkgs += parseNum(row[6] || '');
    totalWeight += parseNum(row[7] || '');
    totalVolume += parseNum(row[8] || '');
  }

  if (rows.length) {
    const totH = 22;
    if (y - totH < floor) {
      page = pdf.addPage([PAGE_W, PAGE_H]);
      pages.push(page);
      y = PAGE_H - MARGIN_TOP - 8;
    }
    const totLabel = 'Total:';
    page.drawText(totLabel, {
      x: MARGIN_X + contentW * 0.55,
      y: y - 14,
      size: META,
      font: bold,
      color: INK,
    });
    const totLine = [
      `Pkgs ${totalPkgs || '—'}`,
      `Weight ${totalWeight ? totalWeight.toFixed(3) : '—'}`,
      `Volume ${totalVolume ? totalVolume.toFixed(3) : '—'}`,
    ].join('   ');
    page.drawText(truncateToWidth(font, totLine, META, contentW * 0.4, META), {
      x: MARGIN_X + contentW * 0.62,
      y: y - 14,
      size: META,
      font,
      color: INK,
    });
    y -= totH;
  }

  const pageTotal = pages.length;
  pages.forEach((p, i) => {
    drawColorFooter(p, font, bold, MARGIN_X, contentW, printedBy, printedDate, i + 1, pageTotal);
  });

  const bytes = await pdf.save();
  return new Blob([bytes], { type: 'application/pdf' });
}