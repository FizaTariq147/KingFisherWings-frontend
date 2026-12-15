import { PDFDocument, StandardFonts } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { getDeliveryOrderFormatUiLayout } from '../data/deliveryOrderFormatUiLayouts';
import type { InvoiceFormatUiDemo } from '../types/invoiceFormatUiLayout.types';
import {
  ACCENT_BLUE,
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

export const DELIVERY_CONFIRMATION_REPORT_FORMAT_CODE = 'DELIVERY_CONFIRMATION_REPORT_FORMAT';
/** Catalogue-hidden Fresa RPM pin that shares this face. */
export const DELIVERY_CONFIRMATION_RPM_REF_153_CODE = 'DELIVERY_CONFIRMATION_RPM_REF_153';

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN = 28;
const INSET = 14;
const CONTENT_W = PAGE_W - MARGIN * 2;
const FOOTER_Y = INSET + 4;
const FOOTER_H = 18;
const FLOOR = FOOTER_Y + FOOTER_H + 10;
const META = 7.5;
const BODY = 8;
const LINE_H = 9.6;

export function isDeliveryConfirmationReportFormatCode(code: string): boolean {
  const needle = code.trim().toUpperCase();
  return (
    needle === DELIVERY_CONFIRMATION_REPORT_FORMAT_CODE ||
    needle === DELIVERY_CONFIRMATION_RPM_REF_153_CODE
  );
}

function withDemo(data: InvoiceFormatPdfData, demo: InvoiceFormatUiDemo | undefined): InvoiceFormatPdfData {
  if (data.entityBound || !demo) return data;
  const demoLines = (lines?: string[]) => cleanLines(lines).filter((l) => !/fresa/i.test(l));
  const shipper = data.shipperLines?.length ? data.shipperLines : demoLines(demo.partyMid?.lines);
  const pin = {
    mawbNo: 'MAEU9812678888',
    eta: '10-FEB-19',
    etd: '01-FEB-19',
    containerNo: 'TTNU1982735',
    vesselFlight: 'MSC MARINA / 982W',
    shipmentNumber: 'B/SI/19/0039',
    jobNumber: 'CSI190007',
    placeOfReceipt: 'DAMMAM',
    pol: 'JEBEL ALI, UNITED ARAB EMIRATES',
    pod: 'CHENNAI (EX MADRAS), INDIA',
    placeOfDelivery: 'CHENNAI',
    carrier: 'SAFMARINE',
    loadType: 'LCL',
    freightTermsNote: 'PREPAID',
    hblNo: 'DMMMAA20190202',
  };
  return {
    ...pin,
    ...Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined && v !== '')),
    consigneeLines: data.consigneeLines?.length ? data.consigneeLines : demoLines(demo.partyLeft?.lines),
    shipperLines: shipper,
    billToName: data.billToName || scrubFresa(demo.billToName) || (shipper[0] ?? ''),
    billToAddress: data.billToAddress || shipper.slice(1).join('\n'),
    jobNumber: data.jobNumber || scrubFresa(demo.invoiceNo) || pin.jobNumber,
    hblNo: data.hblNo || data.hawbNo || pin.hblNo,
  };
}

function containerNumbers(src: InvoiceFormatPdfData): string {
  const t = (v: string | undefined) => safePdfText(v || '', '').trim();
  const headers = (src.tableHeaders || []).map((h) => String(h || ''));
  const iCtr = headers.findIndex((h) => /container/i.test(h));
  if (src.tableRows?.length && iCtr >= 0) {
    const nos = src.tableRows.map((r) => t(r[iCtr])).filter(Boolean);
    if (nos.length) return nos.join(', ');
  }
  return t(src.containerNo);
}

function dispatchLetter(src: InvoiceFormatPdfData): string {
  const custom = safePdfText(src.remarks || '', '').trim();
  if (custom) return custom.startsWith('Dear') ? custom : `Dear Sir,\n${custom}`;
  const pod = safePdfText(src.pod || src.portOfDischarge || '', '').trim() || 'destination';
  const delivery = safePdfText(src.placeOfDelivery || '', '').trim() || pod;
  return (
    `Dear Sir,\n` +
    `We are pleased to inform you the dispatch of shipment from ${pod} To ${delivery} ` +
    `Truck Number , Driver Name we offer three working days grace period for further movement ` +
    `please contact our office.`
  );
}

/**
 * Delivery Confirmation Report Format — portrait A4 matching pin
 * delivery-confirmation-report-format / rpm_ref_153: org letterhead, cyan
 * `DELIVERY CONFIRMATION / BL NO - {hbl}` band, Client|Notify, Consignee|Shipper,
 * Deliver To, 2-col meta, Dear Sir letter, KingFisher footer. Party rows grow
 * independently so long addresses never overlap neighbours.
 */
export async function generateDeliveryConfirmationReportFormatPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isDeliveryConfirmationReportFormatCode(code)) return null;

  const layout = getDeliveryOrderFormatUiLayout(DELIVERY_CONFIRMATION_REPORT_FORMAT_CODE);
  const src = withDemo(data, layout?.demo);
  const org = await resolveOrgBlock(data, options);
  const t = (v: string | undefined) => safePdfText(v || '', '').trim();
  const printedBy = t(data.printedBy);
  const printedDate = formatPrintedDate(data);

  const hbl = t(src.hblNo || src.hawbNo);
  const title = hbl ? `DELIVERY CONFIRMATION / BL NO - ${hbl}` : 'DELIVERY CONFIRMATION';

  const vessel = (() => {
    const v = t(src.vesselFlight);
    const voyage = t(src.voyageNo);
    return v && voyage && !v.includes(voyage) ? `${v} / ${voyage}` : v || voyage;
  })();
  const note = t(src.freightTermsNote);
  const ppcc = /prepaid/i.test(note) ? 'PREPAID' : /collect/i.test(note) ? 'COLLECT' : note;
  const pol = t(src.pol || src.portOfLoading);
  const pod = t(src.pod || src.portOfDischarge);

  const clientLines = cleanLines([
    t(src.billToName),
    ...t(src.billToAddress).split(/\r?\n/),
    t(src.billToPhone) ? `PHONE: ${t(src.billToPhone)}` : '',
    t(src.billToEmail) ? `EMAIL: ${t(src.billToEmail)}` : '',
  ]).join('\n');

  const notifyText = cleanLines(src.notifyLines).join('\n') || clientLines;
  const consignee = cleanLines(src.consigneeLines).join('\n');
  const shipper = cleanLines(src.shipperLines).join('\n');
  // Pin uses a dedicated Deliver To block; fall back to consignee then notify.
  const deliverTo = consignee || notifyText;

  const metaPairs: Array<[string, string]> = [
    ['MBL No', t(src.mawbNo)],
    ['HBL No', hbl],
    ['ETA', t(src.eta)],
    ['ETD', t(src.etd)],
    ['Container', containerNumbers(src)],
    ['Vessel / Voyage', vessel],
    ['Shipment No', t(src.shipmentNumber)],
    ['Job No', t(src.jobNumber)],
    ['Place of Receipt', t(src.placeOfReceipt)],
    ['Port of Receipt', t(src.placeOfReceipt) || pol],
    ['Port of Loading', pol],
    ['Port of Discharge', pod],
    ['Port of Final Destination', pod || t(src.placeOfDelivery)],
    ['Place of Delivery', t(src.placeOfDelivery) || pod],
    ['Carrier', t(src.carrier)],
    ['Movement Type', t(src.loadType)],
    ['PP/CC', ppcc],
  ];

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
      drawContinuationHeader(page, org, fonts, 'Delivery Confirmation', {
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
    gapAfter: 4,
  });

  const labelW = (labels: string[]) => Math.max(...labels.map((l) => measure(bold, `${l} :`, META))) + 2;
  const partyRow = (parties: Array<[string, string]>) =>
    drawPartyRow(
      flow,
      {
        x: MARGIN,
        width: CONTENT_W,
        size: META,
        lineH: LINE_H,
        padY: 3,
        fill: PANEL_BLUE,
        labelW: labelW(parties.map(([k]) => k)),
        parties,
      },
      fonts,
    );

  partyRow([
    ['Client', clientLines],
    ['Notify', notifyText],
  ]);
  partyRow([
    ['Consignee', consignee],
    ['Shipper', shipper],
  ]);
  partyRow([['Deliver To', deliverTo]]);

  drawFieldGrid(
    flow,
    {
      x: MARGIN,
      width: CONTENT_W,
      cols: 2,
      size: META,
      lineH: LINE_H,
      padY: 2.2,
      fill: PANEL_BLUE,
      labelRight: true,
    },
    metaPairs,
    fonts,
  );

  flow.consume(8);
  drawParagraph(flow, dispatchLetter(src), {
    font,
    size: BODY,
    x: MARGIN,
    width: CONTENT_W,
    lineH: LINE_H,
    gap: 4,
  });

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
