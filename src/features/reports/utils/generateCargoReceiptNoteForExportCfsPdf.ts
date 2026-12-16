import { PDFDocument, StandardFonts } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { getOtherReportsFormatUiLayout } from '../data/otherReportsFormatUiLayouts';
import type { InvoiceFormatUiDemo } from '../types/invoiceFormatUiLayout.types';
import {
  ACCENT_BLUE,
  FILL_GREY,
  INK,
  MUTED,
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

export const CARGO_RECEIPT_NOTE_FOR_EXPORT_CFS_REPORT_FORMAT_CODE =
  'CARGO_RECEIPT_NOTE_FOR_EXPORT_CFS_REPORT_FORMAT';

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN = 24;
const INSET = 12;
const CONTENT_W = PAGE_W - MARGIN * 2;
const FOOTER_Y = INSET + 4;
const FOOTER_H = 16;
const FLOOR = FOOTER_Y + FOOTER_H + 8;
const META = 7;
const BODY = 7;
const HDR = 5.8;
const LINE_H = 9.5;

export function isCargoReceiptNoteForExportCfsCode(code: string): boolean {
  return code.trim().toUpperCase() === CARGO_RECEIPT_NOTE_FOR_EXPORT_CFS_REPORT_FORMAT_CODE;
}

function t(v: string | undefined): string {
  return safePdfText(v || '', '').trim();
}

function withDate(value: string, date: string): string {
  if (!value) return date || '';
  if (!date) return value;
  return `${value} / ${date}`;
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
  const demoLines = (lines?: string[]) => cleanLines(lines).filter((l) => !/fresa/i.test(l));
  const field = (key: string) =>
    scrubFresa(demo.fieldGrid?.find((f) => f.k.toLowerCase() === key.toLowerCase())?.v || '');
  return {
    ...data,
    shipperLines: data.shipperLines?.length
      ? data.shipperLines
      : demoLines(demo.partyLeft?.lines).length
        ? demoLines(demo.partyLeft?.lines)
        : [
            '4G LOGISTICS INDIA PVT LTD',
            '10 DBS CENTRE NUNGAMBAKKAM HIGH ROAD',
            'CHENNAI TAMILNADU 600084 INDIA',
          ],
    consigneeLines: data.consigneeLines?.length
      ? data.consigneeLines
      : demoLines(demo.partyMid?.lines),
    shipmentNumber: data.shipmentNumber || field('Job / Shipment') || 'B/EXP/19/0257',
    jobNumber: data.jobNumber || 'CEXP190152',
    mawbNo: data.mawbNo || field('MBL No.') || 'MBLNO12347890',
    hblNo: data.hblNo || data.hawbNo || field('HBL No.') || 'PLMAAJEA00044',
    placeOfReceipt: data.placeOfReceipt || 'CHENNAI',
    pol: data.pol || data.portOfLoading || field('Port of Loading') || 'CHENNAI (EX MADRAS), INDIA',
    pod:
      data.pod ||
      data.portOfDischarge ||
      field('Port of Discharge') ||
      'JEBEL ALI, UNITED ARAB EMIRATES',
    placeOfDelivery: data.placeOfDelivery || 'JEBEL ALI, UNITED ARAB EMIRATES',
    etd: data.etd || field('ETD') || '08-FEB-19',
    eta: data.eta || field('ETA') || '25-FEB-19',
    carrier: data.carrier || 'SAFMARINE',
    vesselFlight: data.vesselFlight || field('Vessel / Voyage') || 'MSC MARINA / 987W',
    freightTermsNote: data.freightTermsNote || 'PREPAID',
    pieces: data.pieces || '15',
    grossWeight: data.grossWeight || '2,400.00',
    measurement: data.measurement || '3.50',
    commodity:
      data.commodity ||
      'STC: VALVE MATERIALS FREIGHT PREPAID ALL DESTINATION CHARGES ARE CONSIGNEE ACCOUNT',
    invoiceDate: data.invoiceDate || scrubFresa(demo.invoiceDate) || '07-FEB-19',
    remarks: data.remarks || 'GOOD CONDITION - SEAWORTHY',
    executedAt: data.executedAt || 'A C MULENGA',
  };
}

/**
 * Cargo Receipt Note For Export CFS — portrait A4: letterhead, blue
 * CARGO RECEIPT NOTE / SHIPMENT NO band, Client|Shipper, CFS Location|From,
 * shipment meta, growing cargo received table, CFS Note + good-condition line,
 * KingFisher footer. Nothing truncates or overlaps.
 */
export async function generateCargoReceiptNoteForExportCfsPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isCargoReceiptNoteForExportCfsCode(code)) return null;

  const layout = getOtherReportsFormatUiLayout(CARGO_RECEIPT_NOTE_FOR_EXPORT_CFS_REPORT_FORMAT_CODE);
  const src = withDemo(data, layout?.demo);
  const org = await resolveOrgBlock(data, options);
  const printedBy = t(data.printedBy);
  const printedDate = formatPrintedDate(data);

  const shipmentNo = t(src.shipmentNumber || src.jobNumber || src.referenceNo);
  const title = shipmentNo
    ? `CARGO RECEIPT NOTE / SHIPMENT NO - ${shipmentNo}`
    : 'CARGO RECEIPT NOTE';
  const shipDate = t(src.invoiceDate);
  const pol = t(src.pol || src.portOfLoading);
  const pod = t(src.pod || src.portOfDischarge);
  const note = t(src.freightTermsNote);
  const ppcc = /prepaid/i.test(note) ? 'PREPAID' : /collect/i.test(note) ? 'COLLECT' : note;

  const client =
    cleanLines(src.consigneeLines).join('\n') || cleanLines(src.shipperLines).join('\n');
  const shipper = cleanLines(src.shipperLines).join('\n');
  const cfsLocation = t(src.executedAt);
  const fromParty = shipper || org.company;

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
      drawContinuationHeader(page, org, fonts, 'Cargo Receipt Note', {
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

  drawTitleBand(flow, {
    x: MARGIN,
    width: CONTENT_W,
    text: title,
    fill: ACCENT_BLUE,
    ink: WHITE,
    size: 10,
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
      labelW: labelW(['Client', 'Shipper']),
      parties: [
        ['Client', client],
        ['Shipper', shipper],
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
      labelW: labelW(['CFS Location', 'From']),
      parties: [
        ['CFS Location', cfsLocation],
        ['From', fromParty],
      ],
    },
    fonts,
  );

  drawFieldGrid(
    flow,
    {
      x: MARGIN,
      width: CONTENT_W,
      cols: 2,
      size: META,
      lineH: LINE_H,
      padY: 2.2,
      fill: FILL_GREY,
      labelRight: false,
    },
    [
      ['Shipment No', withDate(shipmentNo, shipDate)],
      ['Job No', withDate(t(src.jobNumber), '')],
      ['MBL No', withDate(t(src.mawbNo), shipDate)],
      ['HBL No', withDate(t(src.hblNo || src.hawbNo), shipDate)],
      ['Place of Receipt', t(src.placeOfReceipt)],
      ['Port of Loading', pol],
      ['Port of Discharge', pod],
      ['Port of Final Destination', t(src.placeOfDelivery) || pod],
      ['Place of Delivery', t(src.placeOfDelivery) || pod],
      ['ETD', t(src.etd)],
      ['Carrier', t(src.carrier)],
      ['ETA', t(src.eta)],
      ['Vessel / Voyage', vesselLine(src)],
      ['PP/CC', ppcc],
      ['Truck No', t((src as { truckNo?: string }).truckNo)],
      ['Driver Name', t((src as { driverName?: string }).driverName)],
    ],
    fonts,
  );
  flow.consume(6);

  const cargoHeaders = [
    'Cargo Received Date',
    'Description',
    'No of Pcs',
    'Gross Weight',
    'Volume',
  ];
  const shares = [0.16, 0.48, 0.12, 0.12, 0.12];
  const widths = shares.map((s) => CONTENT_W * s);
  const rows: TableRow[] = [
    {
      cells: [
        shipDate,
        t(src.commodity),
        t(src.pieces),
        t(src.grossWeight),
        t(src.measurement),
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
      size: BODY,
      hdrSize: HDR,
      lineH: LINE_H,
      hdrLineH: 7.5,
      padX: 3,
      padY: 3,
      align: ['l', 'l', 'r', 'r', 'r'] as Align[],
    },
    cargoHeaders,
    rows,
    fonts,
  );
  flow.consume(6);

  drawParagraph(flow, `CFS Note : ${t(src.remarks)}`.trim(), {
    font,
    size: META,
    x: MARGIN,
    width: CONTENT_W,
    lineH: LINE_H,
    gap: 10,
  });

  drawParagraph(flow, '* Cargo Received in Good Condition', {
    font: bold,
    size: BODY,
    x: MARGIN,
    width: CONTENT_W,
    lineH: LINE_H,
    color: MUTED,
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
