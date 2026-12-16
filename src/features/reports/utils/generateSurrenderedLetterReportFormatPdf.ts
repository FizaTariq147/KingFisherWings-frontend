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
  PdfFlow,
  WHITE,
  cleanLines,
  drawBarFooter,
  drawContinuationHeader,
  drawFieldGrid,
  drawLetterhead,
  drawParagraph,
  drawPartyRow,
  drawTitleBand,
  formatPrintedDate,
  measure,
  resolveOrgBlock,
  scrubFresa,
  type Fonts,
} from './catalogDynamicFaceKit';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const SURRENDERED_LETTER_REPORT_FORMAT_CODE = 'SURRENDERED_LETTER_REPORT_FORMAT';

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN = 28;
const INSET = 12;
const CONTENT_W = PAGE_W - MARGIN * 2;
const FOOTER_Y = INSET + 4;
const FOOTER_H = 16;
const FLOOR = FOOTER_Y + FOOTER_H + 8;
const META = 7.5;
const BODY = 8;
const LINE_H = 10;

const TERMS = [
  'PLEASE FIND ATTACHED HEREWITH THE HBL SURRENDER COPY',
  'TRUST THE ABOVE IS CLEAR AND KINDLY ACKNOWLEDGE RECEIPT OF THIS MESSAGE.',
];

export function isSurrenderedLetterReportFormatCode(code: string): boolean {
  return code.trim().toUpperCase() === SURRENDERED_LETTER_REPORT_FORMAT_CODE;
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
        : ['ABC CORP. LTD. DXB', 'AL MAKTHOOM BUILDING NEAR NAIF ROAD, DEIRA DUBAI UAE'],
    consigneeLines: data.consigneeLines?.length
      ? data.consigneeLines
      : demoLines(demo.partyMid?.lines).length
        ? demoLines(demo.partyMid?.lines)
        : ['TEAM SHIPPING CO LLC', 'DUBAI'],
    jobNumber: data.jobNumber || field('Job / Shipment') || 'CCDXBSI18000060',
    mawbNo: data.mawbNo || field('MBL No.') || '98000001',
    hblNo: data.hblNo || data.hawbNo || field('HBL No.') || '50013805264',
    placeOfReceipt: data.placeOfReceipt || 'CHENNAI',
    pol: data.pol || data.portOfLoading || field('Port of Loading') || 'CHENNAI (EX MADRAS), INDIA',
    pod: data.pod || data.portOfDischarge || field('Port of Discharge') || 'JEBEL ALI, UAE',
    placeOfDelivery: data.placeOfDelivery || 'JEBEL ALI, UAE',
    etd: data.etd || field('ETD') || '17-NOV-18',
    eta: data.eta || field('ETA') || '23-NOV-18',
    vesselFlight: data.vesselFlight || field('Vessel / Voyage') || 'MAERSK CHARLIE / V033',
    loadType: data.loadType || field('Service Type') || 'LCL',
    freightTermsNote: data.freightTermsNote || 'PREPAID',
    invoiceDate: data.invoiceDate || scrubFresa(demo.invoiceDate) || '23-NOV-18',
  };
}

/**
 * Surrendered Letter — portrait A4: letterhead, blue SURRENDER NOTICE / JOB NO
 * band, To recipient, Shipper|Consignee, 2-col meta, Terms paragraphs (full wrap),
 * KingFisher footer. Nothing truncates or overlaps.
 */
export async function generateSurrenderedLetterReportFormatPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isSurrenderedLetterReportFormatCode(code)) return null;

  const layout = getOtherReportsFormatUiLayout(SURRENDERED_LETTER_REPORT_FORMAT_CODE);
  const src = withDemo(data, layout?.demo);
  const org = await resolveOrgBlock(data, options);
  const printedBy = t(data.printedBy);
  const printedDate = formatPrintedDate(data);

  const jobNo = t(src.jobNumber || src.shipmentNumber);
  const title = jobNo ? `SURRENDER NOTICE / JOB NO - ${jobNo}` : 'SURRENDER NOTICE';
  const shipDate = t(src.invoiceDate);
  const pol = t(src.pol || src.portOfLoading);
  const pod = t(src.pod || src.portOfDischarge);
  const note = t(src.freightTermsNote);
  const ppcc = /prepaid/i.test(note) ? 'PREPAID' : /collect/i.test(note) ? 'COLLECT' : note;

  // To = org (agent receiving surrender notice) on pin; prefer bill-to/notify then org
  const toLines = cleanLines(
    src.notifyLines?.length
      ? src.notifyLines
      : [org.company, ...org.address.split(/\r?\n/), org.email ? `EMAIL: ${org.email}` : ''],
  );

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
      drawContinuationHeader(page, org, fonts, 'Surrender Notice', {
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
    size: 11,
    bold,
    gapAfter: 8,
  });

  drawParagraph(flow, 'To', {
    font: bold,
    size: BODY,
    x: MARGIN,
    width: CONTENT_W,
    lineH: LINE_H,
    gap: 2,
  });
  for (const line of toLines) {
    drawParagraph(flow, line, {
      font,
      size: BODY,
      x: MARGIN,
      width: CONTENT_W,
      lineH: LINE_H,
    });
  }
  flow.consume(8);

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
      ['Job No', withDate(jobNo, shipDate)],
      ['MBL No', withDate(t(src.mawbNo), '')],
      ['HBL No', withDate(t(src.hblNo || src.hawbNo), '')],
      ['D/O No', t(src.referenceNo)],
      ['Place of Receipt', t(src.placeOfReceipt)],
      ['Port of Loading', pol],
      ['Port of Discharge', pod],
      ['Port of Final Destination', t(src.placeOfDelivery) || pod],
      ['Place of Delivery', t(src.placeOfDelivery) || pod],
      ['ETD', t(src.etd)],
      ['ETA', t(src.eta)],
      ['Vessel / Voyage', vesselLine(src)],
      ['Service Type', t(src.loadType)],
      ['PP/CC', ppcc],
    ],
    fonts,
  );
  flow.consume(10);

  drawParagraph(flow, 'Terms and Conditions', {
    font: bold,
    size: BODY,
    x: MARGIN,
    width: CONTENT_W,
    lineH: LINE_H,
    color: INK,
    gap: 6,
  });

  const custom = t(src.remarks || src.freightTermsNote);
  const paras =
    custom && !/prepaid|collect/i.test(custom) ? custom.split(/\n+/).filter(Boolean) : TERMS;
  for (const para of paras) {
    drawParagraph(flow, para, {
      font,
      size: BODY,
      x: MARGIN,
      width: CONTENT_W,
      lineH: LINE_H,
      color: MUTED,
      gap: 6,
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
