import { PDFDocument, StandardFonts } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { getOtherReportsFormatUiLayout } from '../data/otherReportsFormatUiLayouts';
import type { InvoiceFormatUiDemo } from '../types/invoiceFormatUiLayout.types';
import {
  ACCENT_BLUE,
  PANEL_BLUE,
  PdfFlow,
  WHITE,
  drawBarFooter,
  drawContinuationHeader,
  drawFieldGrid,
  drawLetterhead,
  drawParagraph,
  drawTitleBand,
  formatPrintedDate,
  resolveOrgBlock,
  scrubFresa,
  type Fonts,
} from './catalogDynamicFaceKit';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const SAILING_CONFIRMATION_REPORT_FORMAT_CODE = 'SAILING_CONFIRMATION_REPORT_FORMAT';

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN = 28;
const INSET = 14;
const CONTENT_W = PAGE_W - MARGIN * 2;
const FOOTER_Y = INSET + 4;
const FOOTER_H = 18;
const FLOOR = FOOTER_Y + FOOTER_H + 10;
const META = 7.5;
const BODY = 8.5;
const LINE_H = 10;

export function isSailingConfirmationReportFormatCode(code: string): boolean {
  return code.trim().toUpperCase() === SAILING_CONFIRMATION_REPORT_FORMAT_CODE;
}

function withDemo(
  data: InvoiceFormatPdfData,
  demo: InvoiceFormatUiDemo | undefined,
): InvoiceFormatPdfData {
  if (data.entityBound || !demo) return data;
  return {
    ...data,
    mawbNo: data.mawbNo || 'MBLNO12347890',
    hblNo: data.hblNo || data.hawbNo || 'PLMAAJEA00044',
    eta: data.eta || '25-FEB-19',
    etd: data.etd || '08-FEB-19',
    containerNo: data.containerNo || 'TCNU9876577',
    vesselFlight: data.vesselFlight || 'MSC MARINA',
    voyageNo: data.voyageNo || '987W',
    shipmentNumber: data.shipmentNumber || scrubFresa(demo.invoiceNo) || 'B/EXP/19/0257',
    jobNumber: data.jobNumber || 'CEXP190152',
    placeOfReceipt: data.placeOfReceipt || 'CHENNAI',
    pol: data.pol || data.portOfLoading || 'CHENNAI (EX MADRAS), INDIA',
    pod: data.pod || data.portOfDischarge || 'JEBEL ALI, UNITED ARAB EMIRATES',
    placeOfDelivery: data.placeOfDelivery || 'JEBEL ALI, UNITED ARAB EMIRATES',
    carrier: data.carrier || 'SAFMARINE',
    loadType: data.loadType || 'LCL',
    freightTermsNote: data.freightTermsNote || 'PREPAID',
    invoiceDate: data.invoiceDate || scrubFresa(demo.invoiceDate) || '07-FEB-19',
  };
}

function sailingLetter(src: InvoiceFormatPdfData): string {
  const custom = safePdfText(src.remarks || '', '').trim();
  if (custom) return custom.startsWith('Dear') ? custom : `Dear Sir,\n${custom}`;
  const t = (v: string | undefined) => safePdfText(v || '', '').trim();
  const mbl = t(src.mawbNo);
  const hbl = t(src.hblNo || src.hawbNo);
  const ctr = t(src.containerNo);
  const etd = t(src.etd);
  const voyage = t(src.voyageNo);
  const eta = t(src.eta);
  return [
    'Dear Sir,',
    'We are pleased to advice you the dispatch of your shipment as undone.',
    `MBL No: ${mbl}, HBL No: ${hbl}, Container No: ${ctr} Sailed onboard on ${etd} Voyage No: ${voyage} expected to arrive in ${eta} our invoice no amount would be obliged with your early payment.`,
  ].join('\n');
}

/**
 * Sailing Confirmation — portrait A4: org letterhead, blue title band
 * `SAILING CONFIRMATION / BL NO - {hbl}`, growing 2-col meta grid, Dear Sir
 * sailing letter (wraps fully), KingFisher footer. Long ports / BL / vessel
 * values grow; nothing truncates or overlaps.
 */
export async function generateSailingConfirmationReportFormatPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isSailingConfirmationReportFormatCode(code)) return null;

  const layout = getOtherReportsFormatUiLayout(SAILING_CONFIRMATION_REPORT_FORMAT_CODE);
  const src = withDemo(data, layout?.demo);
  const org = await resolveOrgBlock(data, options);
  const t = (v: string | undefined) => safePdfText(v || '', '').trim();
  const printedBy = t(data.printedBy);
  const printedDate = formatPrintedDate(data);

  const hbl = t(src.hblNo || src.hawbNo);
  const title = hbl ? `SAILING CONFIRMATION / BL NO - ${hbl}` : 'SAILING CONFIRMATION';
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
    maxHeight: 42,
    allowProductFallback: true,
  });

  const flow = new PdfFlow({
    pdf,
    pageSize: [PAGE_W, PAGE_H],
    inset: INSET,
    floor: FLOOR,
    continuationHeader: (page) =>
      drawContinuationHeader(page, org, fonts, 'Sailing Confirmation', {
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

  const metaPairs: Array<[string, string]> = [
    ['MBL No', t(src.mawbNo)],
    ['HBL No', hbl],
    ['ETA', t(src.eta)],
    ['ETD', t(src.etd)],
    ['Container', t(src.containerNo)],
    ['Vessel / Voyage', vessel],
    ['Shipment No', `${t(src.shipmentNumber)}${shipDate ? ` / ${shipDate}` : ''}`],
    ['Job No', t(src.jobNumber)],
    ['Place of Receipt', t(src.placeOfReceipt)],
    ['Port of Receipt', pol],
    ['Port of Loading', pol],
    ['Port of Discharge', pod],
    ['Port of Final Destination', pod || t(src.placeOfDelivery)],
    ['Place of Delivery', t(src.placeOfDelivery) || pod],
    ['Carrier', t(src.carrier)],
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
      lineH: LINE_H - 0.5,
      padY: 2.4,
      fill: PANEL_BLUE,
      labelRight: false,
    },
    metaPairs,
    fonts,
  );
  flow.consume(12);

  const letter = sailingLetter(src);
  for (const para of letter.split(/\n+/)) {
    drawParagraph(flow, para, {
      font: para.startsWith('Dear') ? bold : font,
      size: BODY,
      x: MARGIN,
      width: CONTENT_W,
      lineH: LINE_H,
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
        mid: `Printed Date : ${printedDate}`,
        right: `Powered by KingFisher Wings   Page ${i + 1} of ${total}`,
      },
    );
  });

  const bytes = await pdf.save();
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}
