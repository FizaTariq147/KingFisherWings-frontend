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
  drawPartyRow,
  drawTitleBand,
  formatPrintedDate,
  measure,
  normKey,
  resolveOrgBlock,
  scrubFresa,
  type Fonts,
} from './catalogDynamicFaceKit';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const DELIVERY_CONFIRMATION_OSA_CODE = 'DELIVERY_CONFIRMATION_OSA_REPORT_FORMAT';
/** Catalogue-hidden Fresa RPM pin for the same layout. */
export const DELIVERY_CONFIRMATION_OSA_RPM_REF_733_CODE = 'DELIVERY_CONFIRMATION_OSA_RPM_REF_733';

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN = 28;
const INSET = 14;
const CONTENT_W = PAGE_W - MARGIN * 2;
const FOOTER_Y = INSET + 4;
const FOOTER_H = 18;
const FLOOR = FOOTER_Y + FOOTER_H + 10;
const META = 7.5;
const LINE_H = 9.6;

export function isDeliveryConfirmationOsaCode(code: string): boolean {
  const needle = code.trim().toUpperCase();
  return needle === DELIVERY_CONFIRMATION_OSA_CODE || needle === DELIVERY_CONFIRMATION_OSA_RPM_REF_733_CODE;
}

type DemoGrid = Array<{ k: string; v: string }>;

function demoValue(grid: DemoGrid | undefined, nk: string): string {
  for (const row of grid || []) if (normKey(row.k) === nk) return scrubFresa(row.v);
  return '';
}

function withDemo(data: InvoiceFormatPdfData, demo: InvoiceFormatUiDemo | undefined): InvoiceFormatPdfData {
  if (data.entityBound || !demo) return data;
  const grid = demo.fieldGrid as DemoGrid | undefined;
  const demoLines = (lines?: string[]) => cleanLines(lines).filter((l) => !/fresa/i.test(l));
  const shipper = data.shipperLines?.length ? data.shipperLines : demoLines(demo.partyMid?.lines);
  // Catalogue-browse only (never entity-bound): pin meta values, minus any
  // Fresa-identifying text, so the sample grid is not empty.
  const pin = {
    mawbNo: 'MBLCOPY87667888',
    eta: '07-FEB-19',
    etd: '29-JAN-19',
    containerNo: 'ABCU9877666',
    containerType: "20' DC",
    vesselFlight: 'CMA CGM / 9887',
    shipmentNumber: 'B/EXP/19/0254',
    pol: 'CHENNAI (EX MADRAS), INDIA',
    pod: 'JEBEL ALI, UNITED ARAB EMIRATES',
    placeOfDelivery: 'JEBEL ALI, UNITED ARAB EMIRATES',
    carrier: 'CMA CGM',
    loadType: 'FCL',
    freightTermsNote: 'PREPAID',
    incoterm: 'CFR',
  };
  return {
    ...pin,
    ...Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined && v !== '')),
    consigneeLines: data.consigneeLines?.length ? data.consigneeLines : demoLines(demo.partyLeft?.lines),
    shipperLines: shipper,
    jobNumber: data.jobNumber || demoValue(grid, 'jobno') || scrubFresa(demo.invoiceNo),
    hblNo: data.hblNo || data.hawbNo || demoValue(grid, 'hblno'),
    billToName: data.billToName || (shipper[0] ?? ''),
    billToAddress: data.billToAddress || shipper.slice(1).join('\n'),
  };
}

function containerSummary(src: InvoiceFormatPdfData): { numbers: string; sizeText: string } {
  const t = (v: string | undefined) => safePdfText(v || '', '').trim();
  const headers = (src.tableHeaders || []).map((h) => String(h || ''));
  const iCtr = headers.findIndex((h) => /container/i.test(h));
  const iType = headers.findIndex((h) => /type|size/i.test(h));
  if (src.tableRows?.length && iCtr >= 0) {
    const rows = src.tableRows.filter((r) => t(r[iCtr]));
    if (rows.length) {
      const counts = new Map<string, number>();
      for (const r of rows) {
        const type = iType >= 0 ? t(r[iType]) : '';
        counts.set(type, (counts.get(type) || 0) + 1);
      }
      return {
        numbers: rows.map((r) => t(r[iCtr])).join(', '),
        sizeText: Array.from(counts.entries())
          .map(([type, n]) => (type ? `${n} x ${type}` : String(n)))
          .join(', '),
      };
    }
  }
  const no = t(src.containerNo);
  const type = t(src.containerType);
  return { numbers: no, sizeText: no ? (type ? `1 x ${type}` : '1') : '' };
}

/**
 * Delivery Confirmation OSA — portrait A4: org letterhead, blue title band
 * `DELIVERY CONFIRMATION / BL NO - {hbl}`, Origin Agent | Client, Consignee |
 * Shipper, Deliver To, 2-col meta grid, wrapping Remarks and the colourful
 * KingFisher footer. Every party block grows with its own text so one long
 * address can never overlap its neighbour.
 */
export async function generateDeliveryConfirmationOsaPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isDeliveryConfirmationOsaCode(code)) return null;

  const layout = getDeliveryOrderFormatUiLayout(DELIVERY_CONFIRMATION_OSA_CODE);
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
  const ctr = containerSummary(src);

  const clientLines = cleanLines([
    t(src.billToName),
    ...t(src.billToAddress).split(/\r?\n/),
    t(src.billToPhone) ? `PHONE: ${t(src.billToPhone)}` : '',
    t(src.billToEmail) ? `EMAIL: ${t(src.billToEmail)}` : '',
  ]).join('\n');

  const metaPairs: Array<[string, string]> = [
    ['MBL No', t(src.mawbNo)],
    ['HBL No', hbl],
    ['ETA', t(src.eta)],
    ['ETD', t(src.etd)],
    ['Container', ctr.numbers],
    ['Vessel / Voyage', vessel],
    ['Shipment No', t(src.shipmentNumber)],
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
    ['INCO Terms', t(src.incoterm)],
    ['ATD', ''],
    ['ATA', ''],
    ['No. & Size of Containers', ctr.sizeText],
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

  const consignee = cleanLines(src.consigneeLines).join('\n');
  const shipper = cleanLines(src.shipperLines).join('\n');
  const deliverTo = cleanLines(src.notifyLines).join('\n');

  partyRow([
    ['Origin Agent', ''],
    ['Client', clientLines],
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

  partyRow([['Remarks', t(src.remarks)]]);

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
