import { PDFDocument, StandardFonts } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { getOtherReportsFormatUiLayout } from '../data/otherReportsFormatUiLayouts';
import type { InvoiceFormatUiDemo } from '../types/invoiceFormatUiLayout.types';
import {
  FILL_GREY,
  INK,
  NAVY,
  RULE,
  PdfFlow,
  cleanLines,
  drawBarFooter,
  drawContinuationHeader,
  drawLetterhead,
  drawParagraph,
  drawTable,
  formatNum,
  formatPrintedDate,
  measure,
  normKey,
  parseNum,
  resolveOrgBlock,
  scrubFresa,
  wrapLines,
  type Fonts,
  type TableRow,
} from './catalogDynamicFaceKit';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const CONSOL_IGM_FILLING_LETTER_JASPER_CODE = 'CONSOL_IGM_FILLING_LETTER_JASPER_REPORT_FORMAT';

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN = 28;
const INSET = 14;
const CONTENT_W = PAGE_W - MARGIN * 2;
const FOOTER_Y = INSET + 4;
const FOOTER_H = 18;
const FLOOR = FOOTER_Y + FOOTER_H + 10;
const BODY = 8;
const META = 7.5;
const TITLE = 'CONSOL IGM FILLING LETTER';

const TABLE_HEADERS = ['S.No.', 'Consignee', 'HBL No.', 'DATE', 'Qty', 'Gr. Wt. Type'];
const TABLE_SHARES = [0.07, 0.37, 0.18, 0.12, 0.09, 0.17];

const ENCLOSED = 'Enclosed herewith Please find a copy of MBL and HBL For your ready reference.';
const CLOSING = [
  "Kindly file the manifest as per above H.B/Ls with Separate Consignee's Name, Marks & No and Commodity.",
  'Kindly issue the Examination order/Delivery orders against surrendering of the original /express Master B/L Dully endorsed by us.',
  'We hereby indemnify you and yours Principles for all liabilities of customs/port penalties our splitting this shipment.',
];

export function isConsolIgmFillingLetterJasperCode(code: string): boolean {
  const needle = code.trim().toUpperCase();
  if (!needle) return false;
  return needle === CONSOL_IGM_FILLING_LETTER_JASPER_CODE;
}

type DemoGrid = Array<{ k: string; v: string }>;

function demoValue(grid: DemoGrid | undefined, nk: string): string {
  for (const row of grid || []) if (normKey(row.k) === nk) return scrubFresa(row.v);
  return '';
}

function withDemo(data: InvoiceFormatPdfData, demo: InvoiceFormatUiDemo | undefined): InvoiceFormatPdfData {
  if (data.entityBound || !demo) return data;
  const grid = demo.fieldGrid as DemoGrid | undefined;
  const demoLines = (lines?: string[]) => cleanLines(lines).filter((l) => !/fresa/i.test(l));
  const hasContainers = Boolean(data.tableRows?.length || data.containerNo);
  return {
    ...data,
    consigneeLines: data.consigneeLines?.length ? data.consigneeLines : demoLines(demo.partyMid?.lines),
    mawbNo: data.mawbNo || demoValue(grid, 'mblno'),
    hblNo: data.hblNo || data.hawbNo || demoValue(grid, 'hblno'),
    vesselFlight: data.vesselFlight || demoValue(grid, 'vessel/voyage'),
    igmNo: data.igmNo || demoValue(grid, 'igmno'),
    eta: data.eta || demoValue(grid, 'eta'),
    invoiceDate: data.invoiceDate || scrubFresa(demo.invoiceDate),
    pieces: data.pieces || demoValue(grid, 'no.ofpackages'),
    grossWeight: data.grossWeight || demoValue(grid, 'grossweight'),
    tableHeaders: hasContainers ? data.tableHeaders : demo.tableHeaders,
    tableRows: hasContainers ? data.tableRows : demo.tableRows,
  };
}

type ContainerEntry = { container: string; type: string; qty: string; weight: string };

/** Container rows from a header-mapped table, else the single live container. */
function containerEntries(src: InvoiceFormatPdfData): ContainerEntry[] {
  const t = (v: string | undefined) => safePdfText(v || '', '').trim();
  const headers = (src.tableHeaders || []).map((h) => String(h || ''));
  const idx = (re: RegExp) => headers.findIndex((h) => re.test(h));
  const iCtr = idx(/container/i);
  if (src.tableRows?.length && iCtr >= 0) {
    const iType = idx(/type|size/i);
    const iQty = idx(/pkg|piece|qty/i);
    const iWt = idx(/weight|wt/i);
    return src.tableRows
      .map((r) => ({
        container: t(r[iCtr]),
        type: iType >= 0 ? t(r[iType]) : '',
        qty: iQty >= 0 ? t(r[iQty]) : '',
        weight: iWt >= 0 ? t(r[iWt]) : '',
      }))
      .filter((e) => e.container || e.type || e.qty || e.weight);
  }
  return [
    {
      container: t(src.containerNo),
      type: t(src.containerType),
      qty: t(src.pieces),
      weight: t(src.grossWeight),
    },
  ];
}

function weightText(raw: string): string {
  const n = parseNum(raw);
  return n ? formatNum(n, 3) : raw;
}

/**
 * Consol IGM Filling Letter (Jasper) — portrait A4 customs letter: org
 * letterhead, centred underlined title, addressee, 2-col meta grid, enclosed
 * paragraph, container strip + growing consignee table with Sub Total, legal
 * paragraphs, sign-off and KingFisher footer. Nothing truncates; rows grow and
 * page-break.
 */
export async function generateConsolIgmFillingLetterJasperPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isConsolIgmFillingLetterJasperCode(code)) return null;

  const layout = getOtherReportsFormatUiLayout(CONSOL_IGM_FILLING_LETTER_JASPER_CODE);
  const src = withDemo(data, layout?.demo);
  const org = await resolveOrgBlock(data, options);
  const t = (v: string | undefined) => safePdfText(v || '', '').trim();
  const printedBy = t(data.printedBy);
  const printedDate = formatPrintedDate(data);

  const vessel = (() => {
    const v = t(src.vesselFlight);
    const voy = t(src.voyageNo);
    if (voy) return { vessel: v, voy };
    const m = v.match(/^(.*?)\s*\/\s*([^/]+)$/);
    return m ? { vessel: m[1]!.trim(), voy: m[2]!.trim() } : { vessel: v, voy: '' };
  })();

  const metaRows: string[][] = [
    ['ARRIVED VSL M.V', vessel.vessel, 'VOY', vessel.voy],
    ['IGM NO. & DATE', t(src.igmNo), 'ETA', t(src.eta)],
    ['MBL NO', t(src.mawbNo), 'MBL DATE', ''],
    ['ITEM NO', '', 'IMO NO', ''],
    ['VESSEL CALL SIGN', '', 'CARNO', ''],
  ];

  const consignee = cleanLines(src.consigneeLines).join('\n');
  const hbl = t(src.hblNo || src.hawbNo);
  const hblDate = t(src.shippedOnBoardDate || src.onBoardDate || src.invoiceDate);
  const containers = containerEntries(src);

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const fonts: Fonts = { font, bold };
  const logo = await embedOrganizationPdfLogo(pdf, org.logoUrl, {
    maxHeight: 42,
    allowProductFallback: true,
  });

  const flow = new PdfFlow({
    pdf,
    pageSize: [PAGE_W, PAGE_H],
    inset: INSET,
    floor: FLOOR,
    continuationHeader: (page) =>
      drawContinuationHeader(page, org, fonts, TITLE, {
        pageW: PAGE_W,
        pageH: PAGE_H,
        margin: MARGIN,
        inset: INSET,
      }),
  });
  flow.begin((page) =>
    drawLetterhead(page, logo, org, fonts, {
      pageW: PAGE_W,
      margin: MARGIN,
      top: PAGE_H - INSET - 10,
      logoMaxW: 100,
      logoMaxH: 42,
    }),
  );

  // Header rule
  flow.page.drawLine({
    start: { x: MARGIN, y: flow.y },
    end: { x: PAGE_W - MARGIN, y: flow.y },
    thickness: 0.7,
    color: RULE,
  });
  flow.consume(10);

  // Centred, underlined title (wraps instead of shredding on very narrow fonts).
  const titleSize = 13;
  for (const line of wrapLines(bold, TITLE, titleSize, CONTENT_W)) {
    flow.ensure(titleSize + 8);
    const w = measure(bold, line, titleSize);
    const x = MARGIN + (CONTENT_W - w) / 2;
    flow.page.drawText(line, { x, y: flow.y - titleSize, size: titleSize, font: bold, color: INK });
    flow.page.drawLine({
      start: { x, y: flow.y - titleSize - 3 },
      end: { x: x + w, y: flow.y - titleSize - 3 },
      thickness: 0.8,
      color: INK,
    });
    flow.consume(titleSize + 8);
  }
  flow.consume(4);

  drawParagraph(flow, 'The Assistant Commissioner of Customs.', {
    font,
    size: BODY,
    x: MARGIN,
    width: CONTENT_W,
    lineH: 11,
  });
  drawParagraph(flow, 'Nhava Sheva.', {
    font,
    size: BODY,
    x: MARGIN,
    width: CONTENT_W,
    lineH: 11,
    gap: 8,
  });

  drawMetaBox(flow, fonts, metaRows);
  flow.consume(10);

  drawParagraph(flow, ENCLOSED, { font, size: BODY, x: MARGIN, width: CONTENT_W, lineH: 11, gap: 8 });

  const tableStyle = {
    x: MARGIN,
    widths: TABLE_SHARES.map((s) => CONTENT_W * s),
    headerFill: FILL_GREY,
    headerInk: INK,
    border: INK,
    size: META,
    hdrSize: META,
    lineH: 9.6,
    hdrLineH: 9.6,
    padX: 3,
    padY: 3,
    align: ['l', 'l', 'l', 'l', 'r', 'r'] as Array<'l' | 'r' | 'c'>,
  };

  containers.forEach((entry, ci) => {
    const size = [entry.container, entry.type].filter(Boolean).join('/');
    // Keep the strip with at least the header + first row.
    flow.ensure(60);
    const label = 'CONTAINER NO & SIZE:';
    flow.page.drawText(label, { x: MARGIN, y: flow.y - BODY, size: BODY, font: bold, color: INK });
    const valueX = MARGIN + measure(bold, label, BODY) + 14;
    const valueLines = wrapLines(font, size, BODY, PAGE_W - MARGIN - valueX);
    (valueLines.length ? valueLines : ['']).forEach((line, li) => {
      if (line) {
        flow.page.drawText(line, { x: valueX, y: flow.y - BODY - li * 11, size: BODY, font, color: INK });
      }
    });
    flow.consume(Math.max(1, valueLines.length) * 11 + 4);

    const qtyNum = parseNum(entry.qty);
    const wtNum = parseNum(entry.weight);
    const rows: TableRow[] = [
      { cells: [String(ci + 1), consignee, hbl, hblDate, entry.qty, weightText(entry.weight)] },
      {
        cells: ['', 'Sub Total :', '', '', qtyNum ? String(qtyNum) : '', wtNum ? formatNum(wtNum, 3) : ''],
        bold: true,
      },
    ];
    drawTable(flow, tableStyle, TABLE_HEADERS, rows, fonts);
    flow.consume(12);
  });

  flow.consume(8);
  for (const para of CLOSING) {
    drawParagraph(flow, para, { font, size: BODY, x: MARGIN, width: CONTENT_W, lineH: 11, gap: 2 });
  }
  flow.consume(4);
  drawParagraph(flow, 'Thanking you for your kind cooperation', {
    font,
    size: BODY,
    x: MARGIN,
    width: CONTENT_W,
    lineH: 11,
    gap: 14,
  });
  flow.ensure(46);
  drawParagraph(flow, 'Yours Faithfully.', { font: bold, size: BODY, x: MARGIN, width: CONTENT_W, lineH: 12 });
  if (org.company) {
    drawParagraph(flow, `For ${org.company.toUpperCase()}`, {
      font: bold,
      size: BODY,
      x: MARGIN,
      width: CONTENT_W,
      lineH: 12,
      color: NAVY,
    });
  }

  const total = flow.pages.length;
  flow.pages.forEach((page, i) => {
    drawBarFooter(
      page,
      fonts,
      { x: MARGIN, width: CONTENT_W, y: FOOTER_Y, h: FOOTER_H },
      {
        left: `Printed By : ${printedBy}`,
        mid: `Printed Date : ${printedDate}`,
        right: `Powered by KingFisher Wings   Page ${i + 1} of ${total}`,
      },
    );
  });

  const bytes = await pdf.save();
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}

/** Boxed 4-col label|value | label|value grid; each row grows with its tallest cell. */
function drawMetaBox(flow: PdfFlow, fonts: Fonts, rows: string[][]): void {
  const { font, bold } = fonts;
  const widths = [0.2, 0.3, 0.16, 0.34].map((s) => CONTENT_W * s);
  const padX = 4;
  const padY = 3;
  const lineH = 9.8;
  const mid = MARGIN + widths[0]! + widths[1]!;
  for (const row of rows) {
    const cells = widths.map((w, i) =>
      wrapLines(i % 2 === 0 ? bold : font, row[i] ?? '', META, Math.max(10, w - padX * 2)),
    );
    const n = Math.max(1, ...cells.map((c) => c.length));
    const h = n * lineH + padY * 2;
    flow.ensure(h);
    const page = flow.page;
    const top = flow.y;
    page.drawRectangle({
      x: MARGIN,
      y: top - h,
      width: CONTENT_W,
      height: h,
      borderColor: INK,
      borderWidth: 0.5,
    });
    page.drawLine({ start: { x: mid, y: top - h }, end: { x: mid, y: top }, thickness: 0.5, color: INK });
    let x = MARGIN;
    cells.forEach((lines, ci) => {
      lines.forEach((line, li) => {
        page.drawText(line, {
          x: x + padX,
          y: top - padY - META - li * lineH,
          size: META,
          font: ci % 2 === 0 ? bold : font,
          color: INK,
        });
      });
      x += widths[ci]!;
    });
    flow.consume(h);
  }
}
