import { PDFDocument, StandardFonts, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { getOtherReportsFormatUiLayout } from '../data/otherReportsFormatUiLayouts';
import type { InvoiceFormatUiDemo } from '../types/invoiceFormatUiLayout.types';
import {
  ACCENT_BLUE,
  CYAN,
  INK,
  NAVY,
  PANEL_BLUE,
  PANEL_GREY,
  PdfFlow,
  WHITE,
  cleanLines,
  drawBarFooter,
  drawFieldGrid,
  drawLetterhead,
  drawPartyRow,
  drawTable,
  drawTitleBand,
  formatPrintedDate,
  measure,
  normKey,
  resolveOrgBlock,
  scrubFresa,
  wrapLines,
  type Align,
  type TableRow,
} from './catalogDynamicFaceKit';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const CARTING_CONFIRMATION_REPORT_FORMAT_CODE = 'CARTING_CONFIRMATION_REPORT_FORMAT';

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN = 28;
const INSET = 14;
const CONTENT_W = PAGE_W - MARGIN * 2;
const FOOTER_Y = INSET + 4;
const FOOTER_H = 18;
const FLOOR = FOOTER_Y + FOOTER_H + 10;
const META = 7.5;
const BODY = 7;

const ROUTE_HEADERS = [
  'Line No',
  'Sea / Air / Road',
  'POL',
  'ETD',
  'ATD',
  'POD',
  'ETA',
  'ATA',
  'Vessel / Flight Name',
  'Status',
  'Remarks',
];
const ROUTE_SHARES = [0.06, 0.07, 0.11, 0.09, 0.09, 0.13, 0.09, 0.09, 0.12, 0.07, 0.08];
const CTR_HEADERS = [
  'Container',
  'Type',
  'Loaded Date',
  'Description',
  'Loaded Date',
  'No of Pcs',
  'Gross Weight',
  'Volume',
];
const CTR_SHARES = [0.14, 0.09, 0.09, 0.3, 0.09, 0.08, 0.11, 0.1];

export function isCartingConfirmationReportFormatCode(code: string): boolean {
  return code.trim().toUpperCase() === CARTING_CONFIRMATION_REPORT_FORMAT_CODE;
}

type DemoGrid = Array<{ k: string; v: string }>;

function demoValue(grid: DemoGrid | undefined, nk: string): string {
  for (const row of grid || []) if (normKey(row.k) === nk) return scrubFresa(row.v);
  return '';
}

function padRow(cells: string[], n: number): string[] {
  const out = cells.slice(0, n).map((c) => String(c ?? '').replace(/\r/g, '').trim());
  while (out.length < n) out.push('');
  return out;
}

function withDemo(data: InvoiceFormatPdfData, demo: InvoiceFormatUiDemo | undefined): InvoiceFormatPdfData {
  if (data.entityBound || !demo) return data;
  const grid = demo.fieldGrid as DemoGrid | undefined;
  const row = demo.tableRows?.[0] || [];
  const hasCargo = Boolean(
    data.tableRows?.length || data.containerNo || data.commodity || data.pieces || data.grossWeight,
  );
  const demoLines = (lines?: string[]) => cleanLines(lines).filter((l) => !/fresa/i.test(l));
  return {
    ...data,
    shipperLines: data.shipperLines?.length ? data.shipperLines : demoLines(demo.partyLeft?.lines),
    consigneeLines: data.consigneeLines?.length ? data.consigneeLines : demoLines(demo.partyMid?.lines),
    shipmentNumber: data.shipmentNumber || demoValue(grid, 'job/shipment'),
    mawbNo: data.mawbNo || demoValue(grid, 'mblno'),
    hblNo: data.hblNo || data.hawbNo || demoValue(grid, 'hblno'),
    vesselFlight: data.vesselFlight || demoValue(grid, 'vessel/voyage'),
    pol: data.pol || data.portOfLoading || demoValue(grid, 'portofloading'),
    pod: data.pod || data.portOfDischarge || demoValue(grid, 'portofdischarge'),
    etd: data.etd || demoValue(grid, 'etd'),
    eta: data.eta || demoValue(grid, 'eta'),
    loadType: data.loadType || (demoValue(grid, 'servicetype').split('/')[0]?.trim() ?? ''),
    containerNo: data.containerNo || (hasCargo ? '' : scrubFresa(row[0])),
    containerType: data.containerType || (hasCargo ? '' : scrubFresa(row[1])),
    pieces: data.pieces || (hasCargo ? '' : scrubFresa(row[3])),
    grossWeight: data.grossWeight || (hasCargo ? '' : scrubFresa(row[4])),
    measurement: data.measurement || (hasCargo ? '' : scrubFresa(row[5])),
  };
}

/**
 * Carting Confirmation Report Format (pin structure): org letterhead,
 * `Carting Confirmation` blue band, Shipper | Consignee, 2-col meta grid,
 * Routing Details table, Actual Container table — all cells grow with their
 * text and page-break between rows (no truncate / overlap).
 */
export async function generateCartingConfirmationReportFormatPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isCartingConfirmationReportFormatCode(code)) return null;

  const layout = getOtherReportsFormatUiLayout(CARTING_CONFIRMATION_REPORT_FORMAT_CODE);
  const src = withDemo(data, layout?.demo);
  const org = await resolveOrgBlock(data, options);
  const printedBy = safePdfText(data.printedBy || '', '');
  const printedDate = formatPrintedDate(data);
  const t = (v: string | undefined) => safePdfText(v || '', '').trim();

  const vessel = (() => {
    const v = t(src.vesselFlight);
    const voyage = t(src.voyageNo);
    return v && voyage && !v.includes(voyage) ? `${v} / ${voyage}` : v || voyage;
  })();
  const note = t(src.freightTermsNote);
  const ppcc = /prepaid/i.test(note) ? 'PREPAID' : /collect/i.test(note) ? 'COLLECT' : note;
  const pol = t(src.pol || src.portOfLoading);
  const pod = t(src.pod || src.portOfDischarge);

  const metaPairs: Array<[string, string]> = [
    ['Shipment No', t(src.shipmentNumber)],
    ['Job No', t(src.jobNumber)],
    ['MBL No', t(src.mawbNo)],
    ['HBL No', t(src.hblNo || src.hawbNo)],
    ['Place of Receipt', t(src.placeOfReceipt)],
    ['Port of Loading', pol],
    ['Port of Discharge', pod],
    ['Port of Final Destination', pod || t(src.placeOfDelivery)],
    ['Place of Delivery', t(src.placeOfDelivery) || pod],
    ['ETD', t(src.etd)],
    ['Carrier', t(src.carrier)],
    ['ETA', t(src.eta)],
    ['Vessel / Voyage', vessel],
    ['Movement Type', t(src.loadType)],
    ['PP/CC', ppcc],
  ];

  const routeRow = (() => {
    const any = pol || pod || t(src.etd) || t(src.eta) || vessel;
    return any ? ['1', '', pol, t(src.etd), '', pod, t(src.eta), '', vessel, '', ''] : [];
  })();
  const routeRows: string[][] = routeRow.length ? [routeRow] : [padRow([], ROUTE_HEADERS.length)];

  const ctrRows: string[][] = (() => {
    if (src.tableRows?.length) return src.tableRows.map((r) => padRow(r, CTR_HEADERS.length));
    const container = t(src.containerNo);
    const type = t(src.containerType);
    const desc = t(src.commodity);
    const pcs = t(src.pieces);
    const gross = t(src.grossWeight);
    const vol = t(src.measurement);
    if (container || type || desc || pcs || gross || vol) {
      return [[container, type, '', desc, '', pcs, gross, vol]];
    }
    return [padRow([], CTR_HEADERS.length)];
  })();

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const fonts = { font, bold };
  const logo = await embedOrganizationPdfLogo(pdf, org.logoUrl, {
    maxHeight: 42,
    allowProductFallback: true,
  });

  const title = 'Carting Confirmation';
  const flow = new PdfFlow({
    pdf,
    pageSize: [PAGE_W, PAGE_H],
    inset: INSET,
    floor: FLOOR,
    continuationHeader: (page: PDFPage) => {
      const top = PAGE_H - INSET - 12;
      if (org.company) {
        const name = wrapLines(bold, org.company.toUpperCase(), 9, CONTENT_W * 0.5)[0] || '';
        page.drawText(name, { x: MARGIN, y: top - 9, size: 9, font: bold, color: NAVY });
      }
      const cont = `${title} (continued)`;
      page.drawText(cont, {
        x: PAGE_W - MARGIN - measure(bold, cont, 8),
        y: top - 9,
        size: 8,
        font: bold,
        color: INK,
      });
      page.drawLine({
        start: { x: MARGIN, y: top - 16 },
        end: { x: PAGE_W - MARGIN, y: top - 16 },
        thickness: 0.7,
        color: CYAN,
      });
      return top - 24;
    },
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

  drawTitleBand(flow, {
    x: MARGIN,
    width: CONTENT_W,
    text: title,
    fill: ACCENT_BLUE,
    ink: WHITE,
    size: 12,
    bold,
    gapAfter: 6,
  });

  const shipper = cleanLines(src.shipperLines).join('\n');
  const consignee = cleanLines(src.consigneeLines).join('\n');
  drawPartyRow(
    flow,
    {
      x: MARGIN,
      width: CONTENT_W,
      size: META,
      lineH: 9.6,
      padY: 4,
      fill: PANEL_GREY,
      labelW: measure(bold, 'Consignee :', META) + 2,
      parties: [
        ['Shipper', shipper],
        ['Consignee', consignee],
      ],
    },
    fonts,
  );
  flow.consume(2);

  drawFieldGrid(
    flow,
    {
      x: MARGIN,
      width: CONTENT_W,
      cols: 2,
      size: META,
      lineH: 9.6,
      padY: 2.2,
      fill: PANEL_BLUE,
      labelRight: true,
    },
    metaPairs,
    fonts,
  );
  flow.consume(10);

  const sectionTitle = (text: string) => {
    flow.ensure(40);
    flow.page.drawText(text, { x: MARGIN, y: flow.y - 10, size: 10.5, font: bold, color: NAVY });
    flow.consume(16);
  };
  const tableStyle = (shares: number[], align: Align[]) => ({
    x: MARGIN,
    widths: shares.map((s) => CONTENT_W * s),
    headerFill: ACCENT_BLUE,
    headerInk: WHITE,
    border: NAVY,
    size: BODY,
    hdrSize: 6.6,
    lineH: 8.8,
    hdrLineH: 8,
    padX: 2.5,
    padY: 3,
    align,
  });

  sectionTitle('Routing Details');
  drawTable(
    flow,
    tableStyle(ROUTE_SHARES, ['l', 'l', 'l', 'l', 'l', 'l', 'l', 'l', 'l', 'l', 'l']),
    ROUTE_HEADERS,
    routeRows.map<TableRow>((cells) => ({ cells })),
    fonts,
  );
  flow.consume(12);

  sectionTitle('Actual Container');
  drawTable(
    flow,
    tableStyle(CTR_SHARES, ['l', 'l', 'l', 'l', 'l', 'r', 'r', 'r']),
    CTR_HEADERS,
    ctrRows.map<TableRow>((cells) => ({ cells })),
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
