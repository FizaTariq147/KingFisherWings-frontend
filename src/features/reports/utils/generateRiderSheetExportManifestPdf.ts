import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { resolveCommercialPdfLogoUrl } from '../constants/reportBranding.constants';
import { getOtherReportsFormatUiLayout } from '../data/otherReportsFormatUiLayouts';
import { resolveReportOrgChrome } from './resolveReportOrgChrome';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const RIDER_SHEET_EXPORT_MANIFEST_CODE =
  'RIDER_SHEET_FOR_EXPORT_MANIFEST_REPORT_FORMAT';

/** Portrait A4 matching Fresa rider-sheet-for-export-manifest sample. */
const PAGE_W = 594;
const PAGE_H = 841.9;
const BORDER_INSET = 14;
const MARGIN_X = 28;
const NAVY = rgb(0.055, 0.302, 0.584);
const TITLE_BLUE = rgb(0.12, 0.42, 0.7);
const HEADER_BLUE = rgb(0.55, 0.78, 0.95);
const ORANGE = rgb(0.965, 0.635, 0.106);
const RED = rgb(0.871, 0.122, 0.145);
const INK = rgb(0.08, 0.08, 0.08);
const MUTED = rgb(0.35, 0.35, 0.35);
const RULE = rgb(0.12, 0.12, 0.12);
const WHITE = rgb(1, 1, 1);
const FOOTER_H = 18;
const ELLIPSIS = '...';
const BODY = 8;
const META = 8.5;
const HDR = 7.5;
const LINE_H = 10;
const PAD_X = 5;
const PAD_Y = 5;
const MAX_LINES = 12;
const LOGO_MAX_H = 42;
const LOGO_MAX_W = 100;

const COL_HEADERS = [
  'Container No',
  'Container Type',
  'Actual Seal',
  'Description',
] as const;

const COL_SHARES = [0.22, 0.2, 0.18, 0.4] as const;

export function isRiderSheetExportManifestCode(code: string): boolean {
  const needle = code.trim().toUpperCase();
  if (!needle) return false;
  if (needle === RIDER_SHEET_EXPORT_MANIFEST_CODE) return true;
  const twenty = needle.match(/^(.*_REPORT)_(\d+)FORMAT$/);
  if (twenty && `${twenty[1]}_FORMAT` === RIDER_SHEET_EXPORT_MANIFEST_CODE) return true;
  return needle.replace(/_20FORMAT$/, '_FORMAT') === RIDER_SHEET_EXPORT_MANIFEST_CODE;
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

function withDate(value: string, date: string): string {
  const v = value.trim();
  const d = date.trim();
  if (v && d) return `${v} / ${d}`;
  return v || d;
}

type ContainerRow = string[];

function buildContainerRows(data: InvoiceFormatPdfData): ContainerRow[] {
  if (data.tableRows?.length) {
    return data.tableRows.map((row) => {
      const cells = row.map((c) => safePdfText(c || '', ''));
      while (cells.length < 4) cells.push('');
      return cells.slice(0, 4);
    });
  }
  if (data.containerRows?.length) {
    return data.containerRows.map((r) => [
      safePdfText(data.containerNo || '', ''),
      safePdfText(data.containerType || '', ''),
      safePdfText(r.marks || data.sealNo || '', ''),
      safePdfText(r.description || '', ''),
    ]);
  }
  const no = safePdfText(data.containerNo || '', data.entityBound ? '' : 'MAEU9876543');
  const type = safePdfText(data.containerType || '', data.entityBound ? '' : "20' STANDARD");
  const seal = safePdfText(data.sealNo || '', data.entityBound ? '' : 'SL001234');
  const desc =
    safePdfText(data.commodity || data.remarks || '', '').trim() ||
    (data.entityBound ? '' : 'CONSOLE CONTAINER');
  if (!no && !type && !seal && !desc && data.entityBound) return [];
  return [[no, type, seal, desc]];
}

/**
 * Dynamic Rider Sheet for Export Manifest:
 * blue title with job no, meta labels, container table with growing rows,
 * page border + colorful footer — no measured clip/overlap.
 */
export async function generateRiderSheetExportManifestPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isRiderSheetExportManifestCode(code)) return null;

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
  const jobDate = safePdfText(data.invoiceDate || data.etd || '', '');
  const pol = pickField(
    data,
    demoGrid,
    [/Port of Loading|POL/i],
    data.pol || data.portOfLoading,
  );
  const pod = pickField(
    data,
    demoGrid,
    [/Port of Discharge|POD/i],
    data.pod || data.portOfDischarge,
  );
  const carrier = pickField(data, demoGrid, [/^Carrier$/i], data.carrier);
  const vessel = pickField(data, demoGrid, [/Vessel|Voyage|Flight/i], data.vesselFlight);

  const rows = buildContainerRows(data);

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const logo = await embedOrganizationPdfLogo(pdf, logoUrl, {
    maxHeight: LOGO_MAX_H,
    allowProductFallback: true,
  });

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

  const page = pdf.addPage([PAGE_W, PAGE_H]);

  page.drawRectangle({
    x: BORDER_INSET,
    y: BORDER_INSET,
    width: PAGE_W - BORDER_INSET * 2,
    height: PAGE_H - BORDER_INSET * 2,
    borderColor: RULE,
    borderWidth: 1.1,
  });

  // Letterhead — logo left, company right (no collide / clip)
  let y = PAGE_H - BORDER_INSET - 10;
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

  const companyMaxW = Math.min(270, contentW * 0.48);
  const right = PAGE_W - MARGIN_X;
  let ry = y - 2;
  if (companyName) {
    const name = truncateToWidth(bold, companyName.toUpperCase(), 12, companyMaxW);
    page.drawText(name, {
      x: right - measure(bold, name, 12),
      y: ry - 12,
      size: 12,
      font: bold,
      color: NAVY,
    });
    ry -= 15;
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
  y = Math.min(y - (logo.image ? logoDrawH : 0), ry) - 10;

  // Blue title
  const titleH = 24;
  page.drawRectangle({
    x: MARGIN_X,
    y: y - titleH,
    width: contentW,
    height: titleH,
    color: TITLE_BLUE,
  });
  page.drawRectangle({
    x: MARGIN_X,
    y: y - titleH,
    width: contentW,
    height: titleH,
    borderColor: RULE,
    borderWidth: 0.7,
  });
  const title = `RIDER SHEET FOR EXPORT MANIFEST / JOB NO - ${jobNo || '—'}`;
  const titleLines = wrapText(bold, title, 10, contentW - 16, 2);
  titleLines.forEach((line, i) => {
    const tw = measure(bold, line, 10);
    page.drawText(line, {
      x: MARGIN_X + (contentW - tw) / 2,
      y: y - 10 - i * 11,
      size: 10,
      font: bold,
      color: WHITE,
    });
  });
  y -= titleH + 14;

  // Meta fields
  const labelW = 120;
  const valueW = contentW - labelW - 8;
  const fields: Array<[string, string]> = [
    ['Job No', withDate(jobNo, jobDate || (!data.entityBound ? '23-NOV-18' : ''))],
    ['Port of Loading', pol || (!data.entityBound ? 'CHENNAI (EX MADRAS), INDIA' : '')],
    ['Port of Discharge', pod || (!data.entityBound ? 'JEBEL ALI, UAE' : '')],
    ['Carrier', carrier || (!data.entityBound ? 'CMA CGM & ANL LLC' : '')],
    ['Vessel / Voyage', vessel || (!data.entityBound ? 'MAERSK CHARLIE / V033' : '')],
  ];
  for (const [label, value] of fields) {
    page.drawText(`${label} :`, {
      x: MARGIN_X,
      y,
      size: META,
      font: bold,
      color: INK,
    });
    const lines = wrapText(font, value, META, valueW, 3);
    lines.forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN_X + labelW,
        y: y - i * (META + 2),
        size: META,
        font,
        color: INK,
      });
    });
    y -= Math.max(1, lines.length) * (META + 2) + 6;
  }
  y -= 6;

  // Container table
  const headerH = 18;
  page.drawRectangle({
    x: MARGIN_X,
    y: y - headerH,
    width: contentW,
    height: headerH,
    color: HEADER_BLUE,
  });
  page.drawRectangle({
    x: MARGIN_X,
    y: y - headerH,
    width: contentW,
    height: headerH,
    borderColor: RULE,
    borderWidth: 0.65,
  });
  let x = MARGIN_X;
  COL_HEADERS.forEach((label, i) => {
    const w = colW[i]!;
    if (i > 0) {
      page.drawLine({
        start: { x, y: y - headerH },
        end: { x, y },
        thickness: 0.45,
        color: RULE,
      });
    }
    page.drawText(label, {
      x: x + PAD_X,
      y: y - 12,
      size: HDR,
      font: bold,
      color: INK,
    });
    x += w;
  });
  y -= headerH;

  const floor = BORDER_INSET + FOOTER_H + 16;
  for (const row of rows) {
    const cellLines = row.map((cell, i) =>
      wrapText(font, cell, BODY, colW[i]! - PAD_X * 2, MAX_LINES),
    );
    const lineCount = Math.max(1, ...cellLines.map((l) => l.length || 1));
    const rowH = PAD_Y * 2 + lineCount * LINE_H;
    if (y - rowH < floor) break;
    const bottom = y - rowH;
    page.drawRectangle({
      x: MARGIN_X,
      y: bottom,
      width: contentW,
      height: rowH,
      borderColor: RULE,
      borderWidth: 0.6,
    });
    let cx = MARGIN_X;
    cellLines.forEach((lines, i) => {
      const w = colW[i]!;
      if (i > 0) {
        page.drawLine({
          start: { x: cx, y: bottom },
          end: { x: cx, y },
          thickness: 0.45,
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
  }

  // Colorful footer
  const footerY = BORDER_INSET + 6;
  const navyW = contentW * 0.4;
  const orangeW = contentW * 0.3;
  const redW = contentW - navyW - orangeW;
  const textY = footerY + 5.5;
  const size = 7;
  page.drawRectangle({
    x: MARGIN_X,
    y: footerY,
    width: navyW,
    height: FOOTER_H,
    color: NAVY,
  });
  page.drawRectangle({
    x: MARGIN_X + navyW,
    y: footerY,
    width: orangeW,
    height: FOOTER_H,
    color: ORANGE,
  });
  page.drawRectangle({
    x: MARGIN_X + navyW + orangeW,
    y: footerY,
    width: redW,
    height: FOOTER_H,
    color: RED,
  });
  const left = `User : ${printedBy || '—'}`;
  const mid = printedDate;
  const powered = 'Powered By : KingFisher Wings';
  const pageLabel = 'Page 1 of 1';
  page.drawText(truncateToWidth(font, left, size, navyW - 10), {
    x: MARGIN_X + 5,
    y: textY,
    size,
    font,
    color: WHITE,
  });
  const midText = truncateToWidth(font, mid, size, orangeW - 10);
  page.drawText(midText, {
    x: MARGIN_X + navyW + (orangeW - measure(font, midText, size)) / 2,
    y: textY,
    size,
    font,
    color: WHITE,
  });
  page.drawText(
    truncateToWidth(font, powered, size, redW - measure(bold, pageLabel, size) - 16),
    {
      x: MARGIN_X + navyW + orangeW + 5,
      y: textY,
      size,
      font,
      color: WHITE,
    },
  );
  page.drawText(pageLabel, {
    x: MARGIN_X + contentW - measure(bold, pageLabel, size) - 6,
    y: textY,
    size,
    font: bold,
    color: WHITE,
  });

  const bytes = await pdf.save();
  return new Blob([bytes], { type: 'application/pdf' });
}
