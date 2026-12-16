import { PDFDocument, StandardFonts } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { getOtherReportsFormatUiLayout } from '../data/otherReportsFormatUiLayouts';
import type { InvoiceFormatUiDemo } from '../types/invoiceFormatUiLayout.types';
import {
  ACCENT_BLUE,
  FILL_GREY,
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
  drawPartyRow,
  drawTable,
  drawTitleBand,
  formatPrintedDate,
  measure,
  resolveOrgBlock,
  scrubFresa,
  type Align,
  type Fonts,
  type TableRow,
} from './catalogDynamicFaceKit';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const SHIPMENT_STATUS_CONFIRMATION_REPORT_FORMAT_CODE =
  'SHIPMENT_STATUS_CONFIRMATION_REPORT_FORMAT';

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN = 24;
const INSET = 12;
const CONTENT_W = PAGE_W - MARGIN * 2;
const FOOTER_Y = INSET + 4;
const FOOTER_H = 16;
const FLOOR = FOOTER_Y + FOOTER_H + 8;
const META = 7;
const BODY = 7.5;
const HDR = 5.6;
const LINE_H = 9.5;

const STATUS_LETTER =
  'We would like to thank you for shipping through us. As per our discussions, have asked our agents to contact your supplier and we have received the following update.';

const STATUS_CLOSING = [
  'To re-confirm the exact vessel arrival pls. contact the customer service 4 days prior to the above mentioned ETA.',
  'Hope to have been of service, and if you need any further clarification Pls. contact the undersigned.',
];

export function isShipmentStatusConfirmationReportFormatCode(code: string): boolean {
  return code.trim().toUpperCase() === SHIPMENT_STATUS_CONFIRMATION_REPORT_FORMAT_CODE;
}

function withDemo(
  data: InvoiceFormatPdfData,
  demo: InvoiceFormatUiDemo | undefined,
): InvoiceFormatPdfData {
  if (data.entityBound || !demo) return data;
  const demoLines = (lines?: string[]) => cleanLines(lines).filter((l) => !/fresa/i.test(l));
  const field = (key: string) =>
    scrubFresa(demo.fieldGrid?.find((f) => f.k.toLowerCase() === key.toLowerCase())?.v || '');
  return {
    ...data,
    shipperLines: data.shipperLines?.length ? data.shipperLines : demoLines(demo.partyLeft?.lines),
    consigneeLines: data.consigneeLines?.length
      ? data.consigneeLines
      : demoLines(demo.partyMid?.lines),
    notifyLines: data.notifyLines?.length ? data.notifyLines : demoLines(demo.partyNotify?.lines),
    shipmentNumber: data.shipmentNumber || field('Job / Shipment') || 'BDXBSFI180130',
    jobNumber: data.jobNumber || field('Job / Shipment') || 'BDXBSFI180130',
    mawbNo: data.mawbNo || field('MBL No.') || 'MBLCOPY87667888',
    hblNo: data.hblNo || data.hawbNo || field('HBL No.') || 'PLMAAJEA00081',
    vesselFlight: data.vesselFlight || field('Vessel / Voyage') || 'EMMA MAERSK / E850',
    pol: data.pol || data.portOfLoading || field('Port of Loading') || 'CHENNAI (EX MADRAS), INDIA',
    pod: data.pod || data.portOfDischarge || field('Port of Discharge') || 'JEBEL ALI, UAE',
    etd: data.etd || field('ETD') || '17-NOV-18',
    eta: data.eta || field('ETA') || '23-NOV-18',
    loadType: data.loadType || field('Service Type') || 'FCL / LCL',
    pieces: data.pieces || field('No. of Packages') || '97',
    grossWeight: data.grossWeight || field('Gross Weight') || '23,000.000',
    measurement: data.measurement || field('Measurement') || '24.800',
    netWeight: data.netWeight || '21,000.000',
    containerNo: data.containerNo || 'MAEU9876543',
    containerType: data.containerType || "20' STANDARD",
    sealNo: data.sealNo || 'SL988888',
    commodity: data.commodity || 'STC: CLOTHES HS CODE: 9678900',
    incoterm: data.incoterm || 'CFR',
    invoiceDate: data.invoiceDate || scrubFresa(demo.invoiceDate) || '17-NOV-18',
    remarks: data.remarks || scrubFresa(demo.letterBody) || '',
    tableHeaders: data.tableRows?.length ? data.tableHeaders : demo.tableHeaders,
    tableRows: data.tableRows?.length ? data.tableRows : demo.tableRows,
  };
}

function t(v: string | undefined): string {
  return safePdfText(v || '', '').trim();
}

function vesselLine(src: InvoiceFormatPdfData): string {
  const v = t(src.vesselFlight);
  const voy = t(src.voyageNo);
  return v && voy && !v.includes(voy) ? `${v} / ${voy}` : v || voy;
}

function containerRows(src: InvoiceFormatPdfData): TableRow[] {
  if (src.tableRows?.length && src.tableHeaders?.length) {
    const headers = src.tableHeaders.map((h) => String(h || ''));
    const idx = (re: RegExp) => headers.findIndex((h) => re.test(h));
    const iCtr = idx(/container/i);
    const iType = idx(/type|size/i);
    const iSeal = idx(/seal/i);
    const iDesc = idx(/desc|goods|commodity/i);
    const iPcs = idx(/pkg|pcs|pieces|qty/i);
    const iWt = idx(/gross|weight/i);
    const iVol = idx(/volume|cbm|meas/i);
    const iNet = idx(/net/i);
    return src.tableRows.map((row) => ({
      cells: [
        t(iCtr >= 0 ? row[iCtr] : ''),
        t(iType >= 0 ? row[iType] : ''),
        t(iDesc >= 0 ? row[iDesc] : src.commodity),
        t(iPcs >= 0 ? row[iPcs] : src.pieces),
        t(iWt >= 0 ? row[iWt] : src.grossWeight),
        t(iVol >= 0 ? row[iVol] : src.measurement),
        '',
        t(iNet >= 0 ? row[iNet] : src.netWeight),
      ],
    }));
  }
  return [
    {
      cells: [
        t(src.containerNo),
        t(src.containerType),
        t(src.commodity),
        t(src.pieces),
        t(src.grossWeight),
        t(src.measurement),
        '',
        t(src.netWeight),
      ],
    },
  ];
}

/**
 * Shipment Status Confirmation — portrait A4 matching the Fresa pin:
 * letterhead, blue `SHIPMENT STATUS INFORMATION - {shipment}` band,
 * To|Date + Shipper|Consignee growing rows, status letter, 2-col meta,
 * Actual Container + Booking Container tables (description wraps), closing
 * paragraphs, KingFisher footer. Nothing truncates or overlaps.
 */
export async function generateShipmentStatusConfirmationReportFormatPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isShipmentStatusConfirmationReportFormatCode(code)) return null;

  const layout = getOtherReportsFormatUiLayout(SHIPMENT_STATUS_CONFIRMATION_REPORT_FORMAT_CODE);
  const src = withDemo(data, layout?.demo);
  const org = await resolveOrgBlock(data, options);
  const printedBy = t(data.printedBy);
  const printedDate = formatPrintedDate(data);

  const shipmentNo = t(src.shipmentNumber || src.jobNumber || src.referenceNo);
  const title = shipmentNo
    ? `SHIPMENT STATUS INFORMATION - ${shipmentNo}`
    : 'SHIPMENT STATUS INFORMATION';
  const pol = t(src.pol || src.portOfLoading);
  const pod = t(src.pod || src.portOfDischarge);
  const toLines = cleanLines(src.consigneeLines).join('\n') || cleanLines(src.notifyLines).join('\n');
  const shipper = cleanLines(src.shipperLines).join('\n');
  const consignee = cleanLines(src.consigneeLines).join('\n');
  const letter = t(src.remarks) || STATUS_LETTER;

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
      drawContinuationHeader(page, org, fonts, 'Shipment Status Information', {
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
    size: 11,
    bold,
    gapAfter: 6,
  });

  const labelW = (labels: string[]) =>
    Math.max(...labels.map((l) => measure(bold, `${l} :`, META))) + 2;

  drawPartyRow(
    flow,
    {
      x: MARGIN,
      width: CONTENT_W,
      size: META,
      lineH: LINE_H,
      padY: 3,
      fill: PANEL_BLUE,
      labelW: labelW(['To', 'Date']),
      parties: [
        ['To', toLines],
        ['Date', t(src.invoiceDate) || printedDate],
      ],
    },
    fonts,
  );

  drawPartyRow(
    flow,
    {
      x: MARGIN,
      width: CONTENT_W,
      size: META,
      lineH: LINE_H,
      padY: 3,
      fill: FILL_GREY,
      labelW: labelW(['Shipper', 'Consignee']),
      parties: [
        ['Shipper', shipper],
        ['Consignee', consignee],
      ],
    },
    fonts,
  );
  flow.consume(6);

  for (const para of letter.split(/\n+/)) {
    drawParagraph(flow, para, {
      font,
      size: BODY,
      x: MARGIN,
      width: CONTENT_W,
      lineH: LINE_H,
      gap: 6,
    });
  }

  const metaPairs: Array<[string, string]> = [
    ['Shipment No', shipmentNo],
    ['Port of Loading', pol],
    ['Port of Discharge', pod],
    ['ETD', t(src.etd)],
    ['ETA', t(src.eta)],
    ['Vessel / Voyage', vesselLine(src)],
    ['Term of Shipment', t(src.incoterm || src.freightTermsNote)],
    ['HBL No', t(src.hblNo || src.hawbNo)],
    ['MBL No', t(src.mawbNo)],
    ['Service Type', t(src.loadType)],
  ];

  drawFieldGrid(
    flow,
    {
      x: MARGIN,
      width: CONTENT_W,
      cols: 2,
      size: META,
      lineH: LINE_H,
      padY: 2.4,
      fill: PANEL_BLUE,
      labelRight: false,
    },
    metaPairs,
    fonts,
  );
  flow.consume(8);

  const cargoHeaders = [
    'Container',
    'Type',
    'Description',
    'No of Pcs',
    'Gross Weight',
    'Volume',
    'Volume Weight',
    'Net Weight',
  ];
  const shares = [0.14, 0.11, 0.26, 0.09, 0.12, 0.09, 0.1, 0.09];
  const widths = shares.map((s) => CONTENT_W * s);
  const rows = containerRows(src);

  drawParagraph(flow, 'Actual Container', {
    font: bold,
    size: META,
    x: MARGIN,
    width: CONTENT_W,
    lineH: LINE_H,
    color: INK,
    gap: 2,
  });
  drawTable(
    flow,
    {
      x: MARGIN,
      widths,
      headerFill: PANEL_GREY,
      headerInk: INK,
      border: ACCENT_BLUE,
      size: BODY - 0.5,
      hdrSize: HDR,
      lineH: LINE_H - 0.5,
      hdrLineH: 7,
      padX: 2,
      padY: 2.5,
      align: ['l', 'l', 'l', 'r', 'r', 'r', 'r', 'r'] as Align[],
    },
    cargoHeaders,
    rows,
    fonts,
  );
  flow.consume(6);

  drawParagraph(flow, 'Booking Container', {
    font: bold,
    size: META,
    x: MARGIN,
    width: CONTENT_W,
    lineH: LINE_H,
    color: INK,
    gap: 2,
  });
  const bookingHeaders = [
    'Container',
    'Type',
    'Description',
    'No of Pcs',
    'Gross Weight',
    'Volume',
    'Volume Weight',
    'Net Weight',
  ];
  const bookingRows: TableRow[] = [
    {
      cells: [
        '',
        '',
        t(src.commodity),
        t(src.pieces) ? `${t(src.pieces)} CARTONS` : '',
        t(src.grossWeight) ? `${t(src.grossWeight)} KGS`.replace(/KGS\s+KGS/i, 'KGS') : '',
        t(src.measurement),
        '',
        t(src.netWeight),
      ],
    },
  ];
  drawTable(
    flow,
    {
      x: MARGIN,
      widths,
      headerFill: PANEL_GREY,
      headerInk: INK,
      border: ACCENT_BLUE,
      size: BODY - 0.5,
      hdrSize: HDR,
      lineH: LINE_H - 0.5,
      hdrLineH: 7,
      padX: 2,
      padY: 2.5,
      align: ['l', 'l', 'l', 'r', 'r', 'r', 'r', 'r'] as Align[],
    },
    bookingHeaders,
    bookingRows,
    fonts,
  );
  flow.consume(10);

  for (const para of STATUS_CLOSING) {
    drawParagraph(flow, para, {
      font,
      size: BODY,
      x: MARGIN,
      width: CONTENT_W,
      lineH: LINE_H,
      gap: 8,
    });
  }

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
