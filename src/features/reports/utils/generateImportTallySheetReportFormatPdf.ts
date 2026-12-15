import { PDFDocument, StandardFonts, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { getOtherReportsFormatUiLayout } from '../data/otherReportsFormatUiLayouts';
import type { InvoiceFormatUiDemo } from '../types/invoiceFormatUiLayout.types';
import {
  FILL_GREY,
  INK,
  MUTED,
  NAVY,
  PANEL_GREY,
  PdfFlow,
  RULE,
  cleanLines,
  drawBarFooter,
  drawContinuationHeader,
  drawFieldGrid,
  drawLetterhead,
  drawTable,
  formatPrintedDate,
  measure,
  normKey,
  resolveOrgBlock,
  scrubFresa,
  wrapLines,
  type Align,
  type Fonts,
  type TableRow,
} from './catalogDynamicFaceKit';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const IMPORT_TALLY_SHEET_REPORT_FORMAT_CODE = 'IMPORT_TALLY_SHEET_REPORT_FORMAT';

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN = 22;
const INSET = 12;
const CONTENT_W = PAGE_W - MARGIN * 2;
const FOOTER_Y = INSET + 4;
const FOOTER_H = 16;
const FLOOR = FOOTER_Y + FOOTER_H + 8;
const BODY = 7;
const META = 7;
const HDR = 6.2;
const LINE_H = 9;
const LABEL = 6.2;

export function isImportTallySheetReportFormatCode(code: string): boolean {
  return code.trim().toUpperCase() === IMPORT_TALLY_SHEET_REPORT_FORMAT_CODE;
}

type DemoGrid = Array<{ k: string; v: string }>;

function demoValue(grid: DemoGrid | undefined, nk: string): string {
  for (const row of grid || []) if (normKey(row.k) === nk) return scrubFresa(row.v);
  return '';
}

const DEMO_ROWS: string[][] = [
  ['JEAMAA20190201', 'NO MARKS', '20', 'PACKAGES', '20', 'PACKAGES', 'GOOD CONDITION'],
  ['B/SI/19/0037', 'CHILLERS', '33', 'PIECES', '33', 'PIECES', '30 + 3 SMALL PIECES'],
  ['B/SI/19/0038', 'BOXES WITH BROWN SHADE', '28', 'BOXES', '28', 'BOXES', '28 CARTONS'],
  [
    'DMMMAA20190202',
    'BROWN WRAP BAGS',
    '5',
    'CARTONS',
    '5',
    'CARTONS',
    'CARGO OKAY, PACKAGE DAMAGE CONDITION INFORM TO CUSTOMER',
  ],
];

function withDemo(
  data: InvoiceFormatPdfData,
  demo: InvoiceFormatUiDemo | undefined,
): InvoiceFormatPdfData {
  if (data.entityBound || !demo) return data;
  const grid = demo.fieldGrid as DemoGrid | undefined;
  return {
    ...data,
    mawbNo: data.mawbNo || demoValue(grid, 'mblno') || 'MAEU9812678888',
    jobNumber: data.jobNumber || 'CSI190007',
    pol: data.pol || data.portOfLoading || demoValue(grid, 'portofloading') || 'JEBEL ALI, UNITED ARAB EMIRATES',
    pod:
      data.pod ||
      data.portOfDischarge ||
      demoValue(grid, 'portofdischarge') ||
      'CHENNAI (EX MADRAS), INDIA',
    vesselFlight: data.vesselFlight || demoValue(grid, 'vesselvoyage') || 'MSC MARINA',
    voyageNo: data.voyageNo || '982W',
    eta: data.eta || demoValue(grid, 'eta') || '10-FEB-19',
    containerNo: data.containerNo || 'TTNU1982735',
    containerType: data.containerType || "20' DC",
    sealNo: data.sealNo || 'SL9878999',
    invoiceDate: data.invoiceDate || scrubFresa(demo.invoiceDate) || '08-FEB-19',
    tableRows: data.tableRows?.length ? data.tableRows : DEMO_ROWS,
  };
}

function boxedBar(
  page: PDFPage,
  fonts: Fonts,
  x: number,
  top: number,
  w: number,
  label: string,
  value: string,
  minH = 22,
): number {
  const { font, bold } = fonts;
  const lines = wrapLines(font, value, BODY, w - measure(bold, `${label} : `, META) - 10);
  const h = Math.max(minH, Math.max(lines.length, 1) * LINE_H + 8);
  page.drawRectangle({
    x,
    y: top - h,
    width: w,
    height: h,
    borderColor: RULE,
    borderWidth: 0.6,
  });
  page.drawText(`${label} :`, {
    x: x + 4,
    y: top - META - 4,
    size: META,
    font: bold,
    color: MUTED,
  });
  const vx = x + 4 + measure(bold, `${label} : `, META);
  lines.forEach((line, i) => {
    page.drawText(line, {
      x: vx,
      y: top - BODY - 4 - i * LINE_H,
      size: BODY,
      font,
      color: INK,
    });
  });
  return h;
}

/**
 * Import Tally Sheet Report Format — portrait A4: org letterhead, IMPORT
 * TALLY SHEET title, 3-col meta (MBL/Job/POL…), Container|Seal bar, growing
 * BL/Marks/Manifested/Received/Remarks table with Total row, KingFisher
 * footer. Remarks and marks wrap; nothing truncates or overlaps.
 */
export async function generateImportTallySheetReportFormatPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isImportTallySheetReportFormatCode(code)) return null;

  const layout = getOtherReportsFormatUiLayout(IMPORT_TALLY_SHEET_REPORT_FORMAT_CODE);
  const src = withDemo(data, layout?.demo);
  const org = await resolveOrgBlock(data, options);
  const t = (v: string | undefined) => safePdfText(v || '', '').trim();
  const printedBy = t(data.printedBy);
  const printedDate = formatPrintedDate(data);

  const vessel = (() => {
    const v = t(src.vesselFlight);
    const voy = t(src.voyageNo);
    return v && voy && !v.includes(voy) ? `${v} / ${voy}` : v || voy;
  })();
  const mbl = t(src.mawbNo);
  const agent = t(org.company);
  const ctr =
    t(src.containerNo) && t(src.containerType)
      ? `${t(src.containerNo)} / ${t(src.containerType)}`
      : t(src.containerNo);

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const fonts: Fonts = { font, bold };
  const logo = await embedOrganizationPdfLogo(pdf, org.logoUrl, {
    maxHeight: 40,
    allowProductFallback: true,
  });

  const flow = new PdfFlow({
    pdf,
    pageSize: [PAGE_W, PAGE_H],
    inset: INSET,
    floor: FLOOR,
    continuationHeader: (page) =>
      drawContinuationHeader(page, org, fonts, 'IMPORT TALLY SHEET', {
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
      top: PAGE_H - INSET - 8,
      logoMaxW: 95,
      logoMaxH: 40,
    }),
  );

  flow.ensure(24);
  {
    const page = flow.page;
    const title = 'IMPORT TALLY SHEET';
    page.drawText(title, {
      x: MARGIN + (CONTENT_W - measure(bold, title, 13)) / 2,
      y: flow.y - 13,
      size: 13,
      font: bold,
      color: NAVY,
    });
    flow.consume(20);
  }

  drawFieldGrid(
    flow,
    {
      x: MARGIN,
      width: CONTENT_W,
      cols: 3,
      size: META,
      lineH: LINE_H,
      padY: 2.2,
      fill: FILL_GREY,
      border: RULE,
      labelRight: false,
    },
    [
      ['MBL No.', mbl],
      ['Job No.', t(src.jobNumber)],
      ['POL', t(src.pol || src.portOfLoading)],
      ['Vessel / Voyage', vessel],
      ['ETA', t(src.eta)],
      ['POD', t(src.pod || src.portOfDischarge)],
      ['Agent', agent],
      ['Discharge Date', t(src.invoiceDate)],
      ['Driver', ''],
    ],
    fonts,
  );
  flow.consume(4);

  flow.ensure(28);
  {
    const page = flow.page;
    const top = flow.y;
    const leftW = CONTENT_W * 0.62;
    const hL = boxedBar(page, fonts, MARGIN, top, leftW, 'Container No.', ctr, 24);
    const hR = boxedBar(
      page,
      fonts,
      MARGIN + leftW,
      top,
      CONTENT_W - leftW,
      'Seal No.',
      t(src.sealNo),
      24,
    );
    flow.consume(Math.max(hL, hR) + 6);
  }

  // Grouped header drawn as first visual via dual-line headers
  const headers = [
    'BL No.',
    'Marks & No.',
    'Manifested\nNo of Pcs',
    'Manifested\nPack Type',
    'Received\nNo of Pcs',
    'Received\nPack Type',
    'Remarks',
  ];
  const shares = [0.14, 0.2, 0.1, 0.1, 0.1, 0.1, 0.26];
  const widths = shares.map((s) => CONTENT_W * s);

  const rawRows =
    src.tableRows?.length && src.tableRows[0]?.length >= 5
      ? src.tableRows
      : data.entityBound
        ? []
        : DEMO_ROWS;

  const cargoRows: TableRow[] = rawRows.map((r) => {
    // Support either 7-col pin shape or shorter demo table shapes
    if (r.length >= 7) {
      return { cells: r.slice(0, 7).map((c) => t(c)) };
    }
    // Fallback remap from shorter grids
    return {
      cells: [
        t(r[0]),
        t(r[1]),
        t(r[3]) || t(r[2]),
        t(r[2]) || '',
        t(r[3]) || t(r[2]),
        t(r[2]) || '',
        t(r[r.length - 1]),
      ],
    };
  });

  if (!cargoRows.length && data.entityBound) {
    cargoRows.push({
      cells: [
        t(src.hblNo || src.hawbNo),
        t(src.marks) || 'NO MARKS',
        t(src.pieces),
        'PACKAGES',
        t(src.pieces),
        'PACKAGES',
        t(src.remarks),
      ],
    });
  }

  let totalPcs = 0;
  for (const row of cargoRows) {
    const n = Number(String(row.cells[2] || '').replace(/,/g, ''));
    if (!Number.isNaN(n)) totalPcs += n;
  }
  cargoRows.push({
    cells: ['', 'Total :', String(totalPcs || ''), '', '', '', ''],
    bold: true,
    fill: PANEL_GREY,
  });

  drawTable(
    flow,
    {
      x: MARGIN,
      widths,
      headerFill: PANEL_GREY,
      headerInk: INK,
      border: RULE,
      size: BODY,
      hdrSize: HDR,
      lineH: LINE_H,
      hdrLineH: 7.5,
      padX: 2.5,
      padY: 3,
      align: ['l', 'l', 'c', 'c', 'c', 'c', 'l'] as Align[],
    },
    headers,
    cargoRows,
    fonts,
  );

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
