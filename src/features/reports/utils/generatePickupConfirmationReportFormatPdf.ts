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
  RULE,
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

export const PICKUP_CONFIRMATION_REPORT_FORMAT_CODE = 'PICKUP_CONFIRMATION_REPORT_FORMAT';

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
const LINE_H = 9;

export function isPickupConfirmationReportFormatCode(code: string): boolean {
  return code.trim().toUpperCase() === PICKUP_CONFIRMATION_REPORT_FORMAT_CODE;
}

function withDemo(
  data: InvoiceFormatPdfData,
  demo: InvoiceFormatUiDemo | undefined,
): InvoiceFormatPdfData {
  if (data.entityBound || !demo) return data;
  const demoLines = (lines?: string[]) => cleanLines(lines).filter((l) => !/fresa/i.test(l));
  const shipper = data.shipperLines?.length
    ? data.shipperLines
    : demoLines(demo.partyLeft?.lines).length
      ? demoLines(demo.partyLeft?.lines)
      : [
          'CLARION SHIPPING SERVICES LLC',
          'PALACE TOWER 1, OFFICE 1802 AND 1803',
          'DUBAI ACADEMIC CITY RD - UNITED ARAB EMIRATES',
          'PHONE: 971 4 333 3852',
        ];
  const consignee = data.consigneeLines?.length
    ? data.consigneeLines
    : demoLines(demo.partyMid?.lines).length
      ? demoLines(demo.partyMid?.lines)
      : ['BLUEMAX SHIPPING SERVICES PVT. LTD.', 'CHENNAI INDIA', 'PHONE: 4556785445'];
  return {
    ...data,
    shipperLines: shipper,
    consigneeLines: consignee,
    shipmentNumber: data.shipmentNumber || 'BDXBSE180055',
    jobNumber: data.jobNumber || 'CCDXBSE18000045',
    mawbNo: data.mawbNo || '987877777',
    hblNo: data.hblNo || data.hawbNo || 'JEA/MAA/1800033',
    placeOfReceipt: data.placeOfReceipt || 'JEBEL ALI, DUBAI',
    pol: data.pol || data.portOfLoading || 'JEBEL ALI',
    pod: data.pod || data.portOfDischarge || 'CHENNAI (EX MADRAS)',
    placeOfDelivery: data.placeOfDelivery || 'CHENNAI',
    etd: data.etd || '23-NOV-18',
    eta: data.eta || '30-NOV-18',
    carrier: data.carrier || 'MAERSK LINE',
    vesselFlight: data.vesselFlight || 'MAERSK BLUE MOON',
    voyageNo: data.voyageNo || 'V032',
    loadType: data.loadType || 'FCL',
    freightTermsNote: data.freightTermsNote || 'PREPAID',
    containerNo: data.containerNo || 'MAEU9876543',
    containerType: data.containerType || "20' STANDARD",
    pieces: data.pieces || '150',
    grossWeight: data.grossWeight || '18,000.000',
    measurement: data.measurement || '18.000',
    invoiceDate: data.invoiceDate || scrubFresa(demo.invoiceDate) || '17-NOV-18',
    commodity:
      data.commodity ||
      "STC: PRINTING PRESS MATERIALS HS CODE: 9600000 EXPRESS RELEASE ALL DESTINATION CHARGES ARE CONSIGNEE'S A/C FREIGHT PREPAID",
  };
}

/**
 * Pickup Confirmation — portrait A4: org letterhead, blue title band, growing
 * Shipper|Consignee, 2-col shipment meta, Routing Details table, Actual
 * Container table with wrapping Description, KingFisher footer. Nothing
 * truncates or overlaps.
 */
export async function generatePickupConfirmationReportFormatPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isPickupConfirmationReportFormatCode(code)) return null;

  const layout = getOtherReportsFormatUiLayout(PICKUP_CONFIRMATION_REPORT_FORMAT_CODE);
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
  const note = t(src.freightTermsNote);
  const ppcc = /prepaid/i.test(note) ? 'PREPAID' : /collect/i.test(note) ? 'COLLECT' : note;
  const pol = t(src.pol || src.portOfLoading);
  const pod = t(src.pod || src.portOfDischarge);
  const shipDate = t(src.invoiceDate);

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
      drawContinuationHeader(page, org, fonts, 'Pickup Confirmation', {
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
    text: 'Pickup Confirmation',
    fill: ACCENT_BLUE,
    ink: WHITE,
    size: 12,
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
      labelW: labelW(['Shipper', 'Consignee']),
      parties: [
        ['Shipper', cleanLines(src.shipperLines).join('\n')],
        ['Consignee', cleanLines(src.consigneeLines).join('\n')],
      ],
    },
    fonts,
  );

  const metaPairs: Array<[string, string]> = [
    ['Shipment No', `${t(src.shipmentNumber)}${shipDate ? ` / ${shipDate}` : ''}`],
    ['Job No', `${t(src.jobNumber)}${shipDate ? ` / ${shipDate}` : ''}`],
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
    metaPairs,
    fonts,
  );
  flow.consume(6);

  drawParagraph(flow, 'Routing Details', {
    font: bold,
    size: META,
    x: MARGIN,
    width: CONTENT_W,
    lineH: LINE_H,
    gap: 3,
  });

  const routeHeaders = [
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
  const routeShares = [0.06, 0.08, 0.1, 0.08, 0.08, 0.12, 0.08, 0.06, 0.14, 0.08, 0.12];
  const routeWidths = routeShares.map((s) => CONTENT_W * s);
  const routeRows: TableRow[] = [
    {
      cells: [
        '10',
        'SEA',
        pol,
        t(src.etd),
        t(src.etd),
        pod,
        t(src.eta),
        '',
        t(src.vesselFlight),
        'PLANNED',
        t(src.remarks) || 'VIA COLOMBO',
      ],
    },
  ];
  drawTable(
    flow,
    {
      x: MARGIN,
      widths: routeWidths,
      headerFill: PANEL_GREY,
      headerInk: INK,
      border: RULE,
      size: 5.8,
      hdrSize: 5.2,
      lineH: 7.5,
      hdrLineH: 6.5,
      padX: 1.5,
      padY: 2,
      align: ['c', 'c', 'l', 'c', 'c', 'l', 'c', 'c', 'l', 'c', 'l'] as Align[],
    },
    routeHeaders,
    routeRows,
    fonts,
  );
  flow.consume(8);

  drawParagraph(flow, 'Actual Container', {
    font: bold,
    size: META,
    x: MARGIN,
    width: CONTENT_W,
    lineH: LINE_H,
    gap: 3,
  });

  const ctrHeaders = [
    'Container',
    'Type',
    'Loaded\nDate',
    'Description',
    'Loaded\nDate',
    'No of\nPcs',
    'Gross\nWeight',
    'Volume',
  ];
  const ctrShares = [0.12, 0.1, 0.08, 0.36, 0.08, 0.08, 0.1, 0.08];
  const ctrWidths = ctrShares.map((s) => CONTENT_W * s);
  const ctrRows: TableRow[] = [
    {
      cells: [
        t(src.containerNo),
        t(src.containerType),
        shipDate,
        t(src.commodity),
        shipDate,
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
      widths: ctrWidths,
      headerFill: PANEL_GREY,
      headerInk: INK,
      border: RULE,
      size: BODY,
      hdrSize: HDR,
      lineH: LINE_H,
      hdrLineH: 7.2,
      padX: 2,
      padY: 2.5,
      align: ['l', 'l', 'c', 'l', 'c', 'c', 'r', 'r'] as Align[],
    },
    ctrHeaders,
    ctrRows,
    fonts,
  );

  const total = flow.pages.length;
  flow.pages.forEach((page, i) => {
    drawBarFooter(
      page,
      fonts,
      { x: MARGIN, width: CONTENT_W, y: FOOTER_Y, h: FOOTER_H },
      {
        left: `User : ${printedBy}`,
        mid: `Printed Date : ${printedDate}`,
        right: `Powered by KingFisher Wings   Page ${i + 1} of ${total}`,
      },
    );
  });

  const bytes = await pdf.save();
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}
