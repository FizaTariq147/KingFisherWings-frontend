import { PDFDocument, StandardFonts, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { getOtherReportsFormatUiLayout } from '../data/otherReportsFormatUiLayouts';
import type { InvoiceFormatUiDemo } from '../types/invoiceFormatUiLayout.types';
import {
  FILL_GREY,
  INK,
  MUTED,
  NAVY,
  PANEL_GREY,
  PdfFlow,
  RULE,
  cleanLines,
  drawBarFooter,
  drawContinuationHeader,
  drawLetterhead,
  drawTable,
  formatPrintedDate,
  measure,
  resolveOrgBlock,
  scrubFresa,
  wrapLines,
  type Align,
  type Fonts,
  type TableRow,
} from './catalogDynamicFaceKit';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const PREALERT_USA_JASPER_REPORT_FORMAT_CODE = 'PREALERT_USA_JASPER_REPORT_FORMAT';

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN = 18;
const INSET = 10;
const CONTENT_W = PAGE_W - MARGIN * 2;
const FOOTER_Y = INSET + 2;
const FOOTER_H = 14;
const FLOOR = FOOTER_Y + FOOTER_H + 6;
const BODY = 6.8;
const META = 6.8;
const HDR = 5.8;
const LINE_H = 8.5;
const LABEL = 5.8;

export function isPrealertUsaJasperReportFormatCode(code: string): boolean {
  return code.trim().toUpperCase() === PREALERT_USA_JASPER_REPORT_FORMAT_CODE;
}

function withDemo(
  data: InvoiceFormatPdfData,
  demo: InvoiceFormatUiDemo | undefined,
): InvoiceFormatPdfData {
  if (data.entityBound || !demo) return data;
  const demoLines = (lines?: string[]) => cleanLines(lines).filter((l) => !/fresa/i.test(l));
  return {
    ...data,
    consigneeLines: data.consigneeLines?.length
      ? data.consigneeLines
      : demoLines(demo.partyMid?.lines).length
        ? demoLines(demo.partyMid?.lines)
        : ['BLUEMAX SHIPPING SERVICES PVT. LTD.', 'CHENNAI INDIA', 'PHONE: 4556785445'],
    shipperLines: data.shipperLines?.length
      ? data.shipperLines
      : demoLines(demo.partyLeft?.lines).length
        ? demoLines(demo.partyLeft?.lines)
        : ['CLARION SHIPPING SERVICES LLC'],
    notifyLines: data.notifyLines?.length ? data.notifyLines : ['SAME AS CONSIGNEE'],
    hblNo: data.hblNo || data.hawbNo || 'JEA/MAA/1800033',
    jobNumber: data.jobNumber || 'CCDXBSE18000045',
    shipmentNumber: data.shipmentNumber || 'BDXBSE180055',
    mawbNo: data.mawbNo || '987877777',
    carrier: data.carrier || 'MAERSK LINE',
    vesselFlight: data.vesselFlight || 'MAERSK BLUE MOON',
    voyageNo: data.voyageNo || 'V032',
    pol: data.pol || data.portOfLoading || 'JEBEL ALI',
    placeOfReceipt: data.placeOfReceipt || 'JEBEL ALI, DUBAI',
    pod: data.pod || data.portOfDischarge || 'CHENNAI (EX MADRAS)',
    placeOfDelivery: data.placeOfDelivery || 'CHENNAI',
    eta: data.eta || '30-NOV-18',
    loadType: data.loadType || 'FCL',
    containerNo: data.containerNo || 'MAEU9876543',
    containerType: data.containerType || "20' STANDARD",
    sealNo: data.sealNo || 'SL001234',
    pieces: data.pieces || '150',
    grossWeight: data.grossWeight || '18,000.000',
    measurement: data.measurement || '18.000',
    freightTermsNote: data.freightTermsNote || 'Freight PREPAID',
    commodity:
      data.commodity ||
      "STC: PRINTING PRESS MATERIALS\nHS CODE: 9600000\nEXPRESS RELEASE\nALL DESTINATION CHARGES ARE CONSIGNEE'S A/C\nFREIGHT PREPAID",
    remarks: data.remarks || 'SURRENDER BL REQUIRED',
  };
}

function boxed(
  page: PDFPage,
  fonts: Fonts,
  x: number,
  top: number,
  w: number,
  title: string,
  body: string,
  minH: number,
): number {
  const { font, bold } = fonts;
  const titleH = LABEL + 3;
  const lines = wrapLines(font, body, BODY, w - 6);
  const h = Math.max(minH, titleH + Math.max(lines.length, 1) * LINE_H + 4);
  page.drawRectangle({
    x,
    y: top - h,
    width: w,
    height: h,
    borderColor: RULE,
    borderWidth: 0.55,
  });
  page.drawRectangle({
    x,
    y: top - titleH,
    width: w,
    height: titleH,
    color: FILL_GREY,
    borderColor: RULE,
    borderWidth: 0.4,
  });
  page.drawText(title, {
    x: x + 2,
    y: top - LABEL - 1,
    size: LABEL,
    font: bold,
    color: NAVY,
  });
  lines.forEach((line, i) => {
    page.drawText(line, {
      x: x + 2,
      y: top - titleH - 2 - BODY - i * LINE_H,
      size: BODY,
      font,
      color: INK,
    });
  });
  return h;
}

function dualMeta(
  page: PDFPage,
  fonts: Fonts,
  x: number,
  top: number,
  w: number,
  left: [string, string],
  right: [string, string],
  minH = 28,
): number {
  const { font, bold } = fonts;
  const half = w / 2;
  const titleH = LABEL + 2;
  const lLines = wrapLines(font, left[1], BODY, half - 6);
  const rLines = wrapLines(font, right[1], BODY, half - 6);
  const h = Math.max(minH, titleH + Math.max(lLines.length, rLines.length, 1) * LINE_H + 4);
  page.drawRectangle({
    x,
    y: top - h,
    width: w,
    height: h,
    borderColor: RULE,
    borderWidth: 0.55,
  });
  page.drawLine({
    start: { x: x + half, y: top },
    end: { x: x + half, y: top - h },
    thickness: 0.45,
    color: RULE,
  });
  page.drawRectangle({
    x,
    y: top - titleH,
    width: half,
    height: titleH,
    color: FILL_GREY,
    borderColor: RULE,
    borderWidth: 0.35,
  });
  page.drawRectangle({
    x: x + half,
    y: top - titleH,
    width: half,
    height: titleH,
    color: FILL_GREY,
    borderColor: RULE,
    borderWidth: 0.35,
  });
  page.drawText(left[0], {
    x: x + 2,
    y: top - LABEL,
    size: LABEL - 0.3,
    font: bold,
    color: MUTED,
  });
  page.drawText(right[0], {
    x: x + half + 2,
    y: top - LABEL,
    size: LABEL - 0.3,
    font: bold,
    color: MUTED,
  });
  lLines.forEach((line, i) => {
    page.drawText(line, {
      x: x + 2,
      y: top - titleH - 2 - BODY - i * LINE_H,
      size: BODY,
      font,
      color: INK,
    });
  });
  rLines.forEach((line, i) => {
    page.drawText(line, {
      x: x + half + 2,
      y: top - titleH - 2 - BODY - i * LINE_H,
      size: BODY,
      font,
      color: INK,
    });
  });
  return h;
}

/**
 * Prealert USA Jasper — portrait A4: org letterhead, PRE ALERT title, left
 * TO/Broker/Shipper/Notify/Freight Location/Depot/Remarks stack, right dual
 * meta grid (HBL/MBL/vessel/ports…), TERMS checkboxes, growing container
 * commodity table + Total, KingFisher footer. Nothing truncates or overlaps.
 */
export async function generatePrealertUsaJasperReportFormatPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isPrealertUsaJasperReportFormatCode(code)) return null;

  const layout = getOtherReportsFormatUiLayout(PREALERT_USA_JASPER_REPORT_FORMAT_CODE);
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
      drawContinuationHeader(page, org, fonts, 'PRE ALERT', {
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
      logoMaxH: 36,
    }),
  );

  flow.ensure(22);
  {
    const page = flow.page;
    const title = 'PRE ALERT';
    page.drawText(title, {
      x: MARGIN + (CONTENT_W - measure(bold, title, 14)) / 2,
      y: flow.y - 14,
      size: 14,
      font: bold,
      color: NAVY,
    });
    flow.consume(20);
  }

  const leftW = CONTENT_W * 0.42;
  const rightW = CONTENT_W - leftW;
  const toBody = cleanLines(src.consigneeLines).join('\n');
  const brokerBody = cleanLines([
    t(src.billToName) || 'BLUE MOON LOGISTICS FZE',
    'UNITED STATES OF AMERICA',
  ]).join('\n');
  const shipperBody = cleanLines(src.shipperLines).join('\n');
  const notifyBody = cleanLines(src.notifyLines).join('\n');
  const depot = t(src.pod || src.portOfDischarge);

  flow.ensure(280);
  {
    const page = flow.page;
    const top = flow.y;
    let yL = top;
    const blocks: Array<[string, string, number]> = [
      ['TO', toBody, 48],
      ['BROKER', brokerBody, 36],
      ['SHIPPER', shipperBody, 40],
      ['NOTIFY PARTY', notifyBody, 32],
      ['FREIGHT LOCATION', '', 28],
      ['CONTAINER RETURN DEPOT', depot, 32],
      ['REMARKS', t(src.remarks), 36],
    ];
    for (const [lab, body, minH] of blocks) {
      const h = boxed(page, fonts, MARGIN, yL, leftW, lab, body, minH);
      yL -= h;
    }

    let yR = top;
    const duals: Array<[[string, string], [string, string]]> = [
      [
        ['HOUSE B/L NO.', t(src.hblNo || src.hawbNo)],
        ['EXPORT MANIFEST NO.', t(src.jobNumber)],
      ],
      [
        ['IMPORT HOUSE DOC. NO.', t(src.shipmentNumber)],
        ['IMPORT FILE NO.', t(src.jobNumber)],
      ],
      [
        ['MASTER B/L NO.', t(src.mawbNo)],
        ['AMS REF NO.', ''],
      ],
      [
        ['DOCUMENT NO.', ''],
        ['CARRIER', t(src.carrier)],
      ],
      [
        ['VESSEL / VOYAGE', vessel],
        ['', ''],
      ],
      [
        ['PORT OF LOADING', t(src.pol || src.portOfLoading)],
        ['PLACE OF RECEIPT', t(src.placeOfReceipt)],
      ],
      [
        ['PORT OF DISCHARGE', depot],
        ['ETA PORT OF DISCHARGE', t(src.eta)],
      ],
      [
        ['FINAL PLACE OF DELIVERY', t(src.placeOfDelivery)],
        ['ETA FINAL PLACE OF DELIVERY', t(src.eta)],
      ],
      [
        ['LAST FREE DATE', ''],
        ['G.O. DATE', ''],
      ],
      [
        ['I.T. No.', ''],
        ['I.T. DATE', ''],
      ],
      [
        ['I.T. City', ''],
        ['I.T. DESTINATION', ''],
      ],
      [
        ['SERVICE TYPE', t(src.loadType)],
        ['DELIVERY MODE', ''],
      ],
      [
        ['PICK UP NO.', ''],
        ['LOAD NO.', ''],
      ],
    ];
    for (const [l, r] of duals) {
      const h =
        r[0] === ''
          ? boxed(page, fonts, MARGIN + leftW, yR, rightW, l[0], l[1], 28)
          : dualMeta(page, fonts, MARGIN + leftW, yR, rightW, l, r, 26);
      yR -= h;
    }

    flow.consume(Math.max(top - yL, top - yR) + 4);
  }

  // TERMS
  flow.ensure(22);
  {
    const page = flow.page;
    const prepaid = /prepaid/i.test(t(src.freightTermsNote)) || !data.entityBound;
    page.drawText('TERMS', {
      x: MARGIN,
      y: flow.y - META,
      size: META,
      font: bold,
      color: NAVY,
    });
    page.drawText(prepaid ? '[X] Freight PREPAID' : '[ ] Freight PREPAID', {
      x: MARGIN + 50,
      y: flow.y - META,
      size: BODY,
      font,
      color: INK,
    });
    page.drawText('[X] EXPRESS', {
      x: MARGIN + 180,
      y: flow.y - META,
      size: BODY,
      font,
      color: INK,
    });
    flow.consume(18);
  }

  const headers = [
    'Container No.',
    'Type',
    'Actual Seal',
    'Commodity Desc',
    'No of Pcs',
    'No of Pallet',
    'G.Weight',
    'Volume',
  ];
  const shares = [0.12, 0.1, 0.1, 0.32, 0.09, 0.09, 0.1, 0.08];
  const widths = shares.map((s) => CONTENT_W * s);
  const pcs = t(src.pieces);
  const wt = t(src.grossWeight);
  const vol = t(src.measurement);
  const cargoRows: TableRow[] = [
    {
      cells: [
        t(src.containerNo),
        t(src.containerType),
        t(src.sealNo),
        t(src.commodity),
        pcs,
        '',
        wt,
        vol,
      ],
    },
    {
      cells: ['', '', '', 'Total :', pcs, '', wt, vol],
      bold: true,
      fill: PANEL_GREY,
    },
  ];
  drawTable(
    flow,
    {
      x: MARGIN,
      widths,
      headerFill: PANEL_GREY,
      headerInk: INK,
      border: RULE,
      size: BODY,
      hdrSize: HDR,
      lineH: LINE_H,
      hdrLineH: 7,
      padX: 2,
      padY: 2.5,
      align: ['l', 'l', 'l', 'l', 'c', 'c', 'r', 'r'] as Align[],
    },
    headers,
    cargoRows,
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
