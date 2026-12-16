import { PDFDocument, StandardFonts } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { getOtherReportsFormatUiLayout } from '../data/otherReportsFormatUiLayouts';
import type { InvoiceFormatUiDemo } from '../types/invoiceFormatUiLayout.types';
import {
  ACCENT_BLUE,
  INK,
  PANEL_BLUE,
  PANEL_GREY,
  PdfFlow,
  WHITE,
  cleanLines,
  drawBarFooter,
  drawContinuationHeader,
  drawFieldGrid,
  drawLetterhead,
  drawParagraph,
  drawTable,
  drawTitleBand,
  formatPrintedDate,
  resolveOrgBlock,
  scrubFresa,
  type Align,
  type Fonts,
  type TableRow,
} from './catalogDynamicFaceKit';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const TERMINAL_DEPARTURE_REPORT_TDR_REPORT_FORMAT_CODE =
  'TERMINAL_DEPARTURE_REPORT_TDR_REPORT_FORMAT';

/** Landscape face matching pin (~792×612). */
const PAGE_W = 792;
const PAGE_H = 612;
const MARGIN = 22;
const INSET = 12;
const CONTENT_W = PAGE_W - MARGIN * 2;
const FOOTER_Y = INSET + 3;
const FOOTER_H = 14;
const FLOOR = FOOTER_Y + FOOTER_H + 6;
const META = 7;
const BODY = 6.5;
const HDR = 5.5;
const LINE_H = 8.5;

export function isTerminalDepartureReportTdrCode(code: string): boolean {
  return code.trim().toUpperCase() === TERMINAL_DEPARTURE_REPORT_TDR_REPORT_FORMAT_CODE;
}

function t(v: string | undefined): string {
  return safePdfText(v || '', '').trim();
}

function vesselLine(src: InvoiceFormatPdfData): string {
  const v = t(src.vesselFlight);
  const voy = t(src.voyageNo);
  return v && voy && !v.includes(voy) ? `${v} / ${voy}` : v || voy;
}

function withDemo(
  data: InvoiceFormatPdfData,
  demo: InvoiceFormatUiDemo | undefined,
): InvoiceFormatPdfData {
  if (data.entityBound || !demo) return data;
  const field = (key: string) =>
    scrubFresa(demo.fieldGrid?.find((f) => f.k.toLowerCase() === key.toLowerCase())?.v || '');
  return {
    ...data,
    hblNo: data.hblNo || data.hawbNo || field('HBL No.') || '50013805264',
    referenceNo: data.referenceNo || '50013805264',
    pol: data.pol || data.portOfLoading || field('Port of Loading') || 'JEBEL ALI, UAE',
    pod: data.pod || data.portOfDischarge || field('Port of Discharge') || 'CHENNAI (EX MADRAS), INDIA',
    placeOfDelivery: data.placeOfDelivery || 'CHENNAI (EX MADRAS), INDIA',
    etd: data.etd || field('ETD') || '23-NOV-18',
    vesselFlight: data.vesselFlight || field('Vessel / Voyage') || 'CMA CGM ASHA / V032',
    loadType: data.loadType || 'LCL',
    containerNo: data.containerNo || 'MAEU9876543',
    containerType: data.containerType || "20' STANDARD",
    commodity: data.commodity || '1x20" GP CONSOLE CONTAINERS TO CHENNAI',
    carrier: data.carrier || 'MAEU',
    invoiceDate: data.invoiceDate || scrubFresa(demo.invoiceDate) || '23-NOV-18',
    tableHeaders: data.tableRows?.length ? data.tableHeaders : demo.tableHeaders,
    tableRows: data.tableRows?.length ? data.tableRows : demo.tableRows,
  };
}

function containerSummary(src: InvoiceFormatPdfData): string {
  const type = t(src.containerType) || "20' STANDARD";
  const teu = /40/.test(type) ? 2 : 1;
  return `1 X ${type} (TEU : ${teu})`;
}

function cargoRows(src: InvoiceFormatPdfData): TableRow[] {
  if (src.tableRows?.length && src.tableHeaders?.length) {
    const headers = src.tableHeaders.map((h) => String(h || ''));
    const idx = (re: RegExp) => headers.findIndex((h) => re.test(h));
    const iCtr = idx(/container/i);
    const iType = idx(/type|size/i);
    const iPol = idx(/pol|loading/i);
    const iPod = idx(/pod|discharge|dest/i);
    const iDesc = idx(/desc|goods|commodity/i);
    const iRem = idx(/remark/i);
    return src.tableRows.map((row, i) => ({
      cells: [
        String(i + 1),
        t(iCtr >= 0 ? row[iCtr] : src.containerNo),
        t(iType >= 0 ? row[iType] : src.containerType),
        t(src.loadType),
        t(iPol >= 0 ? row[iPol] : src.pol || src.portOfLoading),
        '',
        t(iPod >= 0 ? row[iPod] : src.pod || src.placeOfDelivery),
        t(iDesc >= 0 ? row[iDesc] : src.commodity),
        t(src.carrier),
        t(iRem >= 0 ? row[iRem] : ''),
      ],
    }));
  }
  return [
    {
      cells: [
        '1',
        t(src.containerNo),
        t(src.containerType),
        t(src.loadType),
        t(src.pol || src.portOfLoading),
        '',
        t(src.pod || src.placeOfDelivery || src.portOfDischarge),
        t(src.commodity),
        t(src.carrier),
        t(src.remarks),
      ],
    },
  ];
}

/**
 * Terminal Departure Report (TDR) — landscape: letterhead, blue title band,
 * Principal|TDR No + POL/Vessel/ETD meta, Container Details summary, growing
 * S.No/Container/commodity table, Thanks & Regards / org, KingFisher footer.
 */
export async function generateTerminalDepartureReportTdrPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isTerminalDepartureReportTdrCode(code)) return null;

  const layout = getOtherReportsFormatUiLayout(TERMINAL_DEPARTURE_REPORT_TDR_REPORT_FORMAT_CODE);
  const src = withDemo(data, layout?.demo);
  const org = await resolveOrgBlock(data, options);
  const printedBy = t(data.printedBy);
  const printedDate = formatPrintedDate(data);

  const principal =
    cleanLines(src.consigneeLines)[0] ||
    cleanLines(src.shipperLines)[0] ||
    org.company;
  const tdrNo = t(src.hblNo || src.hawbNo || src.referenceNo);

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const fonts: Fonts = { font, bold };
  const logo = await embedOrganizationPdfLogo(pdf, org.logoUrl, {
    maxHeight: 36,
    allowProductFallback: true,
  });

  const flow = new PdfFlow({
    pdf,
    pageSize: [PAGE_W, PAGE_H],
    inset: INSET,
    floor: FLOOR,
    continuationHeader: (page) =>
      drawContinuationHeader(page, org, fonts, 'TERMINAL DEPARTURE REPORT', {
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
      top: PAGE_H - INSET - 6,
      logoMaxW: 95,
      logoMaxH: 36,
      companyMaxW: 300,
    }),
  );

  drawTitleBand(flow, {
    x: MARGIN,
    width: CONTENT_W,
    text: 'TERMINAL DEPARTURE REPORT',
    fill: ACCENT_BLUE,
    ink: WHITE,
    size: 12,
    bold,
    gapAfter: 6,
  });

  drawFieldGrid(
    flow,
    {
      x: MARGIN,
      width: CONTENT_W,
      cols: 2,
      size: META,
      lineH: LINE_H,
      padY: 2.5,
      fill: PANEL_BLUE,
      labelRight: false,
      labelW: 100,
    },
    [
      ['Principal', principal],
      ['TDR No', tdrNo],
      ['Port of Loading', t(src.pol || src.portOfLoading)],
      ['Vessel / Voyage', vesselLine(src)],
      ['ETD', t(src.etd)],
      ['', ''],
    ],
    fonts,
  );
  flow.consume(6);

  drawParagraph(flow, 'Container Details', {
    font: bold,
    size: META,
    x: MARGIN,
    width: CONTENT_W,
    lineH: LINE_H,
    gap: 2,
  });
  drawParagraph(flow, containerSummary(src), {
    font,
    size: BODY,
    x: MARGIN,
    width: CONTENT_W,
    lineH: LINE_H,
    gap: 4,
  });

  const headers = [
    'S.No.',
    'Container No',
    'Size/Type',
    'FCL/LCL',
    'POL',
    'TPOD VIA',
    'FPOD',
    'Commodity',
    'Operator',
    'Remarks',
  ];
  const shares = [0.05, 0.12, 0.1, 0.07, 0.1, 0.07, 0.12, 0.18, 0.09, 0.1];
  const widths = shares.map((s) => CONTENT_W * s);

  drawTable(
    flow,
    {
      x: MARGIN,
      widths,
      headerFill: PANEL_GREY,
      headerInk: INK,
      border: ACCENT_BLUE,
      size: BODY,
      hdrSize: HDR,
      lineH: LINE_H,
      hdrLineH: 7,
      padX: 2,
      padY: 2,
      align: ['c', 'l', 'l', 'c', 'l', 'l', 'l', 'l', 'l', 'l'] as Align[],
    },
    headers,
    cargoRows(src),
    fonts,
  );
  flow.consume(10);

  drawParagraph(flow, 'Thanks & Regards', {
    font,
    size: BODY,
    x: MARGIN,
    width: CONTENT_W,
    lineH: LINE_H,
    gap: 4,
  });
  drawParagraph(flow, org.company || 'KingFisher Wings', {
    font: bold,
    size: BODY,
    x: MARGIN,
    width: CONTENT_W,
    lineH: LINE_H,
    gap: 2,
  });

  const total = flow.pages.length;
  flow.pages.forEach((page, i) => {
    drawBarFooter(
      page,
      fonts,
      { x: MARGIN, width: CONTENT_W, y: FOOTER_Y, h: FOOTER_H },
      {
        left: `User : ${printedBy}`,
        mid: printedDate,
        right: `Powered by KingFisher Wings   Page ${i + 1} of ${total}`,
      },
    );
  });

  const bytes = await pdf.save();
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}
