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
  parseNum,
  resolveOrgBlock,
  scrubFresa,
  type Align,
  type Fonts,
  type TableRow,
} from './catalogDynamicFaceKit';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const TRUCK_CARGO_PICKUP_REQUEST_REPORT_FORMAT_CODE =
  'TRUCK_CARGO_PICKUP_REQUEST_REPORT_FORMAT';

/** Landscape face matching pin (~791×611). */
const PAGE_W = 791;
const PAGE_H = 611;
const MARGIN = 18;
const INSET = 10;
const CONTENT_W = PAGE_W - MARGIN * 2;
const FOOTER_Y = INSET + 3;
const FOOTER_H = 14;
const FLOOR = FOOTER_Y + FOOTER_H + 6;
const META = 6.5;
const BODY = 6.2;
const HDR = 5.2;
const LINE_H = 8;

export function isTruckCargoPickupRequestReportFormatCode(code: string): boolean {
  return code.trim().toUpperCase() === TRUCK_CARGO_PICKUP_REQUEST_REPORT_FORMAT_CODE;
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
    shipperLines: data.shipperLines?.length ? data.shipperLines : demoLines(demo.partyLeft?.lines),
    consigneeLines: data.consigneeLines?.length
      ? data.consigneeLines
      : demoLines(demo.partyMid?.lines).length
        ? demoLines(demo.partyMid?.lines)
        : ['AL NABHA DUBAI', 'PHONE: 04-233456'],
    notifyLines: data.notifyLines?.length
      ? data.notifyLines
      : demoLines(demo.partyNotify?.lines).length
        ? demoLines(demo.partyNotify?.lines)
        : ['3A LOGISTICS', '60 DUBAI UNITED ARAB EMIRATES', 'PHONE: 5 EMAIL: info@ofw-global.com'],
    jobNumber: data.jobNumber || field('Job / Shipment') || 'CCDXBSI18000061',
    shipmentNumber: data.shipmentNumber || 'BDXBSI180112',
    mawbNo: data.mawbNo || field('MBL No.') || 'NSA.JEA.18/26917',
    hblNo: data.hblNo || data.hawbNo || field('HBL No.') || '50013805264',
    placeOfReceipt: data.placeOfReceipt || 'NHAVASHEVA',
    pol:
      data.pol ||
      data.portOfLoading ||
      field('Port of Loading') ||
      'NHAVA SHEVA (JAWAHARLAL NEHRU), INDIA',
    pod: data.pod || data.portOfDischarge || field('Port of Discharge') || 'JEBEL ALI, UAE',
    placeOfDelivery: data.placeOfDelivery || 'DUBAI',
    etd: data.etd || field('ETD') || '12-OCT-18',
    eta: data.eta || field('ETA') || '24-OCT-18',
    carrier: data.carrier || 'MAERSK LINE',
    vesselFlight: data.vesselFlight || field('Vessel / Voyage') || 'NORTHERN GENERAL / 0068',
    loadType: data.loadType || 'LCL',
    freightTermsNote: data.freightTermsNote || 'PREPAID',
    containerNo: data.containerNo || 'TEMU6105051',
    containerType: data.containerType || "40' HC",
    pieces: data.pieces || '16',
    grossWeight: data.grossWeight || '989.00',
    measurement: data.measurement || '3.04',
    commodity: data.commodity || 'STC: 16 PACKAGE(S) 16 PACKAGES(S)',
    marks: data.marks || 'SEC MOBILE P/O:5228040109',
    remarks: data.remarks || 'NOT SURRENDERED',
    invoiceDate: data.invoiceDate || scrubFresa(demo.invoiceDate) || '27-NOV-18',
    tableHeaders: data.tableRows?.length ? data.tableHeaders : demo.tableHeaders,
    tableRows: data.tableRows?.length ? data.tableRows : demo.tableRows,
  };
}

/**
 * Truck Cargo Pickup Request — landscape: letterhead, blue title band,
 * Consignee|Origin Agent + Delivery Agent, 2-col meta, container strip table,
 * growing BL/parties/commodity table + Total, Remarks, KingFisher footer.
 */
export async function generateTruckCargoPickupRequestReportFormatPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isTruckCargoPickupRequestReportFormatCode(code)) return null;

  const layout = getOtherReportsFormatUiLayout(TRUCK_CARGO_PICKUP_REQUEST_REPORT_FORMAT_CODE);
  const src = withDemo(data, layout?.demo);
  const org = await resolveOrgBlock(data, options);
  const printedBy = t(data.printedBy);
  const printedDate = formatPrintedDate(data);

  const consignee = cleanLines(src.consigneeLines).join('\n');
  const originAgent = cleanLines([
    org.company,
    ...org.address.split(/\r?\n/).slice(0, 3),
    org.email ? `EMAIL: ${org.email}` : '',
  ]).join('\n');
  const deliveryAgent = cleanLines(src.notifyLines).join('\n') || cleanLines(src.shipperLines).join('\n');

  const jobNo = t(src.jobNumber || src.shipmentNumber);
  const shipDate = t(src.invoiceDate);
  const pol = t(src.pol || src.portOfLoading);
  const pod = t(src.pod || src.portOfDischarge);
  const note = t(src.freightTermsNote);
  const ppcc = /prepaid/i.test(note) ? 'PREPAID' : /collect/i.test(note) ? 'COLLECT' : note;

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const fonts: Fonts = { font, bold };
  const logo = await embedOrganizationPdfLogo(pdf, org.logoUrl, {
    maxHeight: 34,
    allowProductFallback: true,
  });

  const flow = new PdfFlow({
    pdf,
    pageSize: [PAGE_W, PAGE_H],
    inset: INSET,
    floor: FLOOR,
    continuationHeader: (page) =>
      drawContinuationHeader(page, org, fonts, 'Truck - Cargo Pickup Request', {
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
      logoMaxW: 90,
      logoMaxH: 34,
      companyMaxW: 300,
    }),
  );

  drawTitleBand(flow, {
    x: MARGIN,
    width: CONTENT_W,
    text: 'Truck - Cargo Pickup Request',
    fill: ACCENT_BLUE,
    ink: WHITE,
    size: 11,
    bold,
    gapAfter: 5,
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
      padY: 2.5,
      fill: PANEL_BLUE,
      labelW: labelW(['Consignee', 'Origin Agent']),
      parties: [
        ['Consignee', consignee],
        ['Origin Agent', originAgent],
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
      padY: 2.5,
      fill: FILL_GREY,
      labelW: labelW(['Delivery Agent']),
      parties: [['Delivery Agent', deliveryAgent]],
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
      padY: 2,
      fill: FILL_GREY,
      labelRight: false,
    },
    [
      ['Job No', withDate(jobNo, shipDate)],
      ['MBL No', withDate(t(src.mawbNo), '')],
      ['HBL No', withDate(t(src.hblNo || src.hawbNo), '')],
      ['Place of Receipt', t(src.placeOfReceipt)],
      ['Port of Loading', pol],
      ['Port of Discharge', pod],
      ['Port of Final Destination', pod || t(src.placeOfDelivery)],
      ['Place of Delivery', t(src.placeOfDelivery)],
      ['ETD', t(src.etd)],
      ['ETA', t(src.eta)],
      ['Carrier', t(src.carrier)],
      ['Vessel / Voyage', vesselLine(src)],
      ['Service Type', t(src.loadType)],
      ['PP/CC', ppcc],
    ],
    fonts,
  );
  flow.consume(4);

  // Container strip
  const ctrHeaders = [
    'Container No',
    'Type',
    'Description',
    'No of Pcs',
    'Gross Weight',
    'Volume (CBM)',
  ];
  const ctrShares = [0.16, 0.1, 0.38, 0.12, 0.12, 0.12];
  const ctrWidths = ctrShares.map((s) => CONTENT_W * s);
  drawTable(
    flow,
    {
      x: MARGIN,
      widths: ctrWidths,
      headerFill: PANEL_GREY,
      headerInk: INK,
      border: ACCENT_BLUE,
      size: BODY,
      hdrSize: HDR,
      lineH: LINE_H,
      hdrLineH: 6.5,
      padX: 2,
      padY: 2,
      align: ['l', 'l', 'l', 'r', 'r', 'r'] as Align[],
    },
    ctrHeaders,
    [
      {
        cells: [
          t(src.containerNo),
          t(src.containerType),
          t(src.commodity),
          t(src.pieces),
          t(src.grossWeight),
          t(src.measurement),
        ],
      },
    ],
    fonts,
  );
  flow.consume(4);

  const partyBlock = [
    partyLine('CO', cleanLines(src.consigneeLines)),
    partyLine('SH', cleanLines(src.shipperLines)),
    partyLine('NT', cleanLines(src.notifyLines).length ? cleanLines(src.notifyLines) : ['SAME AS CONSIGNEE']),
  ]
    .filter(Boolean)
    .join('\n');

  const houseHeaders = [
    'BL No',
    'Origin',
    'Destination',
    'Shipper / Consignee / Notify',
    'Commodity Description',
    'Marks No',
    'No of Pcs',
    'Volume (CBM)',
    'Weight',
    'Remarks',
  ];
  const houseShares = [0.1, 0.07, 0.08, 0.18, 0.16, 0.1, 0.07, 0.08, 0.08, 0.08];
  const houseWidths = houseShares.map((s) => CONTENT_W * s);
  const pcs = t(src.pieces);
  const vol = t(src.measurement);
  const wt = t(src.grossWeight);
  const houseRows: TableRow[] = [
    {
      cells: [
        t(src.hblNo || src.hawbNo),
        pol.slice(0, 12) || 'INNSA',
        pod.slice(0, 12) || 'AEJEA',
        partyBlock,
        t(src.commodity),
        t(src.marks),
        pcs,
        vol,
        wt,
        t(src.remarks),
      ],
    },
    {
      bold: true,
      cells: [
        '',
        '',
        '',
        '',
        '',
        'Total',
        pcs || String(Math.round(parseNum(pcs)) || ''),
        vol,
        wt,
        '',
      ],
    },
  ];

  drawTable(
    flow,
    {
      x: MARGIN,
      widths: houseWidths,
      headerFill: PANEL_GREY,
      headerInk: INK,
      border: ACCENT_BLUE,
      size: BODY,
      hdrSize: HDR,
      lineH: LINE_H,
      hdrLineH: 6.5,
      padX: 1.5,
      padY: 1.8,
      align: ['l', 'l', 'l', 'l', 'l', 'l', 'r', 'r', 'r', 'l'] as Align[],
    },
    houseHeaders,
    houseRows,
    fonts,
  );
  flow.consume(4);

  drawParagraph(flow, `Remarks ${t(src.remarks)}`.trim(), {
    font,
    size: META,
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

function partyLine(prefix: string, lines: string[]): string {
  const body = lines.filter(Boolean).join('\n');
  if (!body) return '';
  return `(${prefix}) ${body}`;
}
