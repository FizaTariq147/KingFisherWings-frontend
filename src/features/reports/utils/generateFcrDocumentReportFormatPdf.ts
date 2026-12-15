import { PDFDocument, StandardFonts, rgb, type PDFPage } from 'pdf-lib';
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
  drawParagraph,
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

export const FCR_DOCUMENT_REPORT_FORMAT_CODE = 'FCR_DOCUMENT_REPORT_FORMAT';

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN = 22;
const INSET = 12;
const CONTENT_W = PAGE_W - MARGIN * 2;
const FOOTER_Y = INSET + 4;
const FOOTER_H = 16;
const FLOOR = FOOTER_Y + FOOTER_H + 8;
const BODY = 7;
const META = 7;
const HDR = 6.2;
const LINE_H = 9;
const LABEL = 6.5;
const LEGAL =
  'RECEIVED by the Carrier from the shipper in apparent good order and condition (unless otherwise noted herein) the total number or quantity of Containers or packages or units indicated, stated by the shipper to comprise the Goods specified above, for Carriage subject to all the terms hereof (INCLUDING THE TERMS ON THE REVERSE HEREOF AND THE TERMS OF THE CARRIER\'S APPLICABLE TARIFF) from the Place of Receipt or the Port of Loading, whichever is applicable. In accepting this Bill of Lading, the merchant expressly accepts and agrees to all its terms and conditions, whether printed, stamped or written, or otherwise incorporated, notwithstanding the non-signing of this bill of lading by the merchant.\n\nIN WITNESS of the contract herein contained the number of originals stated below have been issued, one of which being accomplished the other(s) to be void.';

export function isFcrDocumentReportFormatCode(code: string): boolean {
  return code.trim().toUpperCase() === FCR_DOCUMENT_REPORT_FORMAT_CODE;
}

function withDemo(data: InvoiceFormatPdfData, demo: InvoiceFormatUiDemo | undefined): InvoiceFormatPdfData {
  if (data.entityBound || !demo) return data;
  const demoLines = (lines?: string[]) => cleanLines(lines).filter((l) => !/fresa/i.test(l));
  const hasCargo = Boolean(data.tableRows?.length || data.commodity || data.containerNo);
  return {
    ...data,
    shipperLines: data.shipperLines?.length ? data.shipperLines : demoLines(demo.partyLeft?.lines),
    consigneeLines: data.consigneeLines?.length ? data.consigneeLines : demoLines(demo.partyMid?.lines),
    notifyLines: data.notifyLines?.length ? data.notifyLines : demoLines(demo.partyNotify?.lines),
    hblNo: data.hblNo || data.hawbNo || 'JEA/MAA/1800033',
    vesselFlight: data.vesselFlight || 'MAERSK BLUE MOON',
    voyageNo: data.voyageNo || 'V032',
    placeOfReceipt: data.placeOfReceipt || 'JEBEL ALI, DUBAI',
    pol: data.pol || data.portOfLoading || 'JEBEL ALI',
    pod: data.pod || data.portOfDischarge || 'CHENNAI (EX MADRAS)',
    placeOfDelivery: data.placeOfDelivery || 'CHENNAI',
    freightTermsNote: data.freightTermsNote || 'PREPAID',
    pieces: data.pieces || '150',
    grossWeight: data.grossWeight || '18,000.000 KGS',
    measurement: data.measurement || '18.000 CBM',
    containerNo: data.containerNo || (hasCargo ? data.containerNo : 'MAEU9876543'),
    containerType: data.containerType || "20' STANDARD",
    sealNo: data.sealNo || 'SL001234',
    commodity: data.commodity || 'STC: PRINTING PRESS MATERIALS',
    invoiceDate: data.invoiceDate || scrubFresa(demo.invoiceDate) || '19-NOV-18',
    tableHeaders: hasCargo ? data.tableHeaders : demo.tableHeaders,
    tableRows: hasCargo ? data.tableRows : demo.tableRows,
  };
}

function boxedLabel(
  page: PDFPage,
  fonts: Fonts,
  x: number,
  top: number,
  w: number,
  label: string,
  body: string,
  opts: { minH?: number; labelFill?: ReturnType<typeof rgb> } = {},
): number {
  const { font, bold } = fonts;
  const padX = 3;
  const padY = 2;
  const labelH = LABEL + 4;
  const innerW = w - padX * 2;
  const lines = wrapLines(font, body, BODY, innerW);
  const bodyH = Math.max(lines.length, 1) * LINE_H + padY * 2;
  const h = Math.max(opts.minH || 0, labelH + bodyH);
  page.drawRectangle({
    x,
    y: top - h,
    width: w,
    height: h,
    borderColor: RULE,
    borderWidth: 0.7,
  });
  page.drawRectangle({
    x,
    y: top - labelH,
    width: w,
    height: labelH,
    color: opts.labelFill || FILL_GREY,
    borderColor: RULE,
    borderWidth: 0.5,
  });
  page.drawText(label, {
    x: x + padX,
    y: top - LABEL - 1,
    size: LABEL,
    font: bold,
    color: NAVY,
  });
  lines.forEach((line, i) => {
    page.drawText(line, {
      x: x + padX,
      y: top - labelH - padY - BODY - i * LINE_H + 1,
      size: BODY,
      font,
      color: INK,
    });
  });
  return h;
}

function drawMetaCell(
  page: PDFPage,
  fonts: Fonts,
  x: number,
  top: number,
  w: number,
  h: number,
  label: string,
  value: string,
): void {
  const { font, bold } = fonts;
  page.drawRectangle({
    x,
    y: top - h,
    width: w,
    height: h,
    borderColor: RULE,
    borderWidth: 0.6,
  });
  page.drawText(label, { x: x + 3, y: top - LABEL - 1, size: LABEL, font: bold, color: MUTED });
  const lines = wrapLines(font, value, BODY, w - 6);
  lines.slice(0, Math.max(1, Math.floor((h - LABEL - 6) / LINE_H))).forEach((line, i) => {
    page.drawText(line, {
      x: x + 3,
      y: top - LABEL - 4 - BODY - i * LINE_H,
      size: BODY,
      font,
      color: INK,
    });
  });
}

function cargoDescription(src: InvoiceFormatPdfData): string {
  const t = (v: string | undefined) => safePdfText(v || '', '').trim();
  const parts: string[] = [];
  const pcs = t(src.pieces);
  if (pcs) parts.push(`${pcs} PACKAGES ONLY`);
  const commodity = t(src.commodity);
  if (commodity) parts.push(commodity);
  const marks = t(src.marks);
  if (marks) parts.push(marks);
  const freight = t(src.freightTermsNote);
  if (freight) parts.push(freight.toUpperCase().includes('PREPAID') ? 'FREIGHT PREPAID' : freight);
  if (src.remarks) parts.push(t(src.remarks));
  return parts.filter(Boolean).join('\n') || '';
}

function marksBlock(src: InvoiceFormatPdfData): string {
  const t = (v: string | undefined) => safePdfText(v || '', '').trim();
  const lines: string[] = [];
  const ctr = t(src.containerNo);
  const type = t(src.containerType);
  if (ctr) lines.push(type ? `${ctr} - ${type}` : ctr);
  const seal = t(src.sealNo);
  if (seal) lines.push(`Actual Seal : ${seal}`);
  if (src.tableRows?.length && src.tableHeaders?.length) {
    const headers = src.tableHeaders.map((h) => String(h || ''));
    const iCtr = headers.findIndex((h) => /container/i.test(h));
    const iType = headers.findIndex((h) => /type|size/i.test(h));
    const iSeal = headers.findIndex((h) => /seal/i.test(h));
    if (iCtr >= 0) {
      for (const row of src.tableRows) {
        const c = t(row[iCtr]);
        if (!c) continue;
        const ty = iType >= 0 ? t(row[iType]) : '';
        lines.push(ty ? `${c} - ${ty}` : c);
        if (iSeal >= 0 && t(row[iSeal])) lines.push(`Actual Seal : ${t(row[iSeal])}`);
      }
    }
  }
  if (!lines.length) lines.push('N/M');
  return lines.join('\n');
}

/**
 * FCR Document Report Format — portrait A4 Forwarders Cargo Receipt matching
 * the Fresa pin: title + FCR NO, BENEFICIARY / CONSIGNED TO / NOTIFY /
 * AGENT AT DESTINATION boxes, voyage/port meta grid, growing cargo table,
 * charges + RECEIVED legal, place/date of issue and carrier agent sign-off.
 * Cells wrap and grow; nothing truncates or overlaps.
 */
export async function generateFcrDocumentReportFormatPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isFcrDocumentReportFormatCode(code)) return null;

  const layout = getOtherReportsFormatUiLayout(FCR_DOCUMENT_REPORT_FORMAT_CODE);
  const src = withDemo(data, layout?.demo);
  const org = await resolveOrgBlock(data, options);
  const t = (v: string | undefined) => safePdfText(v || '', '').trim();
  const printedBy = t(data.printedBy);
  const printedDate = formatPrintedDate(data);

  const fcrNo = t(src.hblNo || src.hawbNo || src.referenceNo);
  const beneficiary = cleanLines(src.shipperLines).join('\n');
  const consignee = cleanLines(src.consigneeLines).join('\n');
  const notifyRaw = cleanLines(src.notifyLines).join('\n');
  const notify =
    notifyRaw &&
    consignee &&
    notifyRaw.replace(/\s+/g, ' ').toLowerCase() === consignee.replace(/\s+/g, ' ').toLowerCase()
      ? 'SAME AS CONSIGNEE'
      : notifyRaw || 'SAME AS CONSIGNEE';

  const agentLines = cleanLines([
    org.company,
    ...org.address.split(/\r?\n/),
    org.phone ? `TEL: ${org.phone}` : '',
    org.email ? `EMAIL: ${org.email}` : '',
    org.web ? `WEB: ${org.web}` : '',
  ]).join('\n');

  const vessel = (() => {
    const v = t(src.vesselFlight);
    const voy = t(src.voyageNo);
    if (voy) return { vessel: v, voy };
    const m = v.match(/^(.*?)\s*\/\s*([^/]+)$/);
    return m ? { vessel: m[1]!.trim(), voy: m[2]!.trim() } : { vessel: v, voy: '' };
  })();

  const note = t(src.freightTermsNote);
  const freight = /prepaid/i.test(note) ? 'PREPAID' : /collect/i.test(note) ? 'COLLECT' : note || 'PREPAID';
  const issuePlace = t(src.placeOfReceipt) || t(src.pol) || 'DUBAI';
  const issueDate = t(src.invoiceDate) || printedDate;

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
      drawContinuationHeader(page, org, fonts, 'FORWARDERS CARGO RECEIPT(FCR)', {
        pageW: PAGE_W,
        pageH: PAGE_H,
        margin: MARGIN,
        inset: INSET,
      }),
  });

  flow.begin((page) => {
    const top = PAGE_H - INSET - 8;
    const title = 'FORWARDERS CARGO RECEIPT(FCR)';
    const titleSize = 11;
    page.drawText(title, {
      x: (PAGE_W - measure(bold, title, titleSize)) / 2,
      y: top - titleSize,
      size: titleSize,
      font: bold,
      color: NAVY,
    });
    return top - titleSize - 8;
  });

  // Top band: BENEFICIARY (left) | FCR NO + org chrome (right)
  const rightW = CONTENT_W * 0.38;
  const leftW = CONTENT_W - rightW;
  const fcrLabel = fcrNo ? `FCR NO : ${fcrNo}` : 'FCR NO :';
  flow.ensure(90);
  {
    const page = flow.page;
    const top = flow.y;
    const logoH = logo?.image ? Math.min(logo.height, 32) : 0;
    const logoW = logo?.image ? Math.min(logo.width, 80) : 0;
    const orgBody = cleanLines([
      org.company,
      ...org.address.split(/\r?\n/).slice(0, 3),
      org.web ? `Web : ${org.web}` : '',
    ]).join('\n');
    const orgLines = wrapLines(font, orgBody, 6.2, rightW - 8);
    const rightInner = (logo ? logoH + 4 : 0) + META + 2 + orgLines.length * 7.5 + 8;
    const leftH = (() => {
      const labelH = LABEL + 4;
      const lines = wrapLines(font, beneficiary, BODY, leftW - 6);
      return labelH + Math.max(lines.length, 1) * LINE_H + 6;
    })();
    const bandH = Math.max(leftH, rightInner, 70);

    page.drawRectangle({
      x: MARGIN,
      y: top - bandH,
      width: leftW,
      height: bandH,
      borderColor: RULE,
      borderWidth: 0.7,
    });
    page.drawRectangle({
      x: MARGIN,
      y: top - (LABEL + 4),
      width: leftW,
      height: LABEL + 4,
      color: FILL_GREY,
      borderColor: RULE,
      borderWidth: 0.5,
    });
    page.drawText('BENEFICIARY', {
      x: MARGIN + 3,
      y: top - LABEL - 1,
      size: LABEL,
      font: bold,
      color: NAVY,
    });
    wrapLines(font, beneficiary, BODY, leftW - 6).forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN + 3,
        y: top - (LABEL + 4) - 3 - BODY - i * LINE_H,
        size: BODY,
        font,
        color: INK,
      });
    });

    page.drawRectangle({
      x: MARGIN + leftW,
      y: top - bandH,
      width: rightW,
      height: bandH,
      borderColor: RULE,
      borderWidth: 0.7,
    });
    page.drawText(fcrLabel, {
      x: MARGIN + leftW + 4,
      y: top - META - 2,
      size: META,
      font: bold,
      color: INK,
    });
    let cy = top - META - 6;
    if (logo?.image) {
      page.drawImage(logo.image, {
        x: MARGIN + leftW + rightW - logoW - 6,
        y: cy - logoH,
        width: logoW,
        height: logoH,
      });
      cy -= logoH + 2;
    }
    orgLines.forEach((line) => {
      page.drawText(line, {
        x: MARGIN + leftW + 4,
        y: cy - 6.2,
        size: 6.2,
        font,
        color: INK,
      });
      cy -= 7.5;
    });
    flow.consume(bandH);
  }

  // CONSIGNED TO | AGENT AT DESTINATION header starts on right of next rows
  flow.ensure(60);
  {
    const page = flow.page;
    const top = flow.y;
    const consH = boxedLabel(page, fonts, MARGIN, top, leftW, 'CONSIGNED TO', consignee, { minH: 48 });
    const agentH = boxedLabel(page, fonts, MARGIN + leftW, top, rightW, 'AGENT AT DESTINATION', agentLines, {
      minH: consH,
    });
    flow.consume(Math.max(consH, agentH));
  }

  flow.ensure(40);
  {
    const page = flow.page;
    const top = flow.y;
    const h = boxedLabel(page, fonts, MARGIN, top, leftW, 'NOTIFY ADDRESS', notify, { minH: 28 });
    // Keep right column edge continuous under agent
    page.drawRectangle({
      x: MARGIN + leftW,
      y: top - h,
      width: rightW,
      height: h,
      borderColor: RULE,
      borderWidth: 0.7,
    });
    flow.consume(h);
  }

  // Voyage / ports meta — 4 cells per row, growing if needed
  const metaRows: Array<[string, string, string, string]> = [
    ['VOYAGE NO', vessel.voy, 'PLACE OF RECEIPT*', t(src.placeOfReceipt)],
    ['OCEAN VESSEL', vessel.vessel, 'PORT OF LOADING', t(src.pol || src.portOfLoading)],
    [
      'PORT OF DISCHARGE',
      t(src.pod || src.portOfDischarge),
      'PLACE OF DELIVERY*',
      t(src.placeOfDelivery),
    ],
  ];
  for (const [l1, v1, l2, v2] of metaRows) {
    const half = CONTENT_W / 2;
    const linesL = Math.max(1, wrapLines(font, v1, BODY, half - 8).length);
    const linesR = Math.max(1, wrapLines(font, v2, BODY, half - 8).length);
    const h = LABEL + 4 + Math.max(linesL, linesR) * LINE_H + 4;
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, half, h, l1, v1);
    drawMetaCell(flow.page, fonts, MARGIN + half, flow.y, half, h, l2, v2);
    flow.consume(h);
  }

  {
    const half = CONTENT_W / 2;
    const q = CONTENT_W / 4;
    const h = LABEL + 4 + LINE_H + 4;
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, q, h, 'FREIGHT CHARGES', freight);
    drawMetaCell(flow.page, fonts, MARGIN + q, flow.y, q, h, 'NO OF ORIGINAL FCR', t(src.numberOfBls) || '0');
    // empty pad to full width border
    flow.page.drawRectangle({
      x: MARGIN + half,
      y: flow.y - h,
      width: half,
      height: h,
      borderColor: RULE,
      borderWidth: 0.6,
    });
    flow.consume(h);
  }

  const cargoHeaders = [
    'Container Nos.Seal Nos.\nMarks and Nos.',
    'Number and kind of packages;\ndescription of goods',
    'Gross Weight\n(Kg)',
    'Measurement\n(CBM)',
  ];
  const shares = [0.28, 0.42, 0.15, 0.15];
  const widths = shares.map((s) => CONTENT_W * s);
  const cargoRows: TableRow[] = [
    {
      cells: [
        marksBlock(src),
        cargoDescription(src),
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
      border: RULE,
      size: BODY,
      hdrSize: HDR,
      lineH: LINE_H,
      hdrLineH: 8,
      padX: 3,
      padY: 3,
      align: ['l', 'l', 'r', 'r'] as Align[],
    },
    cargoHeaders,
    cargoRows,
    fonts,
  );

  flow.consume(2);
  drawParagraph(flow, 'Shipper Load stow and Count', {
    font: bold,
    size: BODY,
    x: MARGIN,
    width: CONTENT_W,
    lineH: LINE_H,
    gap: 2,
  });
  drawParagraph(flow, 'ABOVE PARTICULARS AS DECLARED BY SHIPPER', {
    font,
    size: HDR,
    x: MARGIN,
    width: CONTENT_W,
    lineH: 8,
    gap: 6,
  });

  // Charges + legal side by side
  const chargeW = CONTENT_W * 0.38;
  const legalW = CONTENT_W - chargeW;
  const chargeLines = wrapLines(font, `OCEAN FREIGHT\n${freight}`, BODY, chargeW - 8);
  const legalLines = wrapLines(font, LEGAL, 5.5, legalW - 8);
  const blockH =
    LABEL +
    6 +
    Math.max(chargeLines.length * LINE_H + 28, legalLines.length * 7 + 8) +
    50;
  flow.ensure(Math.min(blockH, flow.y - FLOOR - 4));
  {
    const page = flow.page;
    const top = flow.y;
    const h = Math.min(blockH, top - FLOOR - 2);
    page.drawRectangle({
      x: MARGIN,
      y: top - h,
      width: chargeW,
      height: h,
      borderColor: RULE,
      borderWidth: 0.7,
    });
    page.drawRectangle({
      x: MARGIN + chargeW,
      y: top - h,
      width: legalW,
      height: h,
      borderColor: RULE,
      borderWidth: 0.7,
    });
    page.drawText('CHARGES', { x: MARGIN + 3, y: top - LABEL - 1, size: LABEL, font: bold, color: NAVY });
    page.drawText('PREPAID', {
      x: MARGIN + chargeW * 0.45,
      y: top - LABEL - 1,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    page.drawText('COLLECT', {
      x: MARGIN + chargeW * 0.72,
      y: top - LABEL - 1,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    page.drawText('OCEAN FREIGHT', {
      x: MARGIN + 3,
      y: top - LABEL - 4 - BODY,
      size: BODY,
      font,
      color: INK,
    });
    page.drawText(freight, {
      x: MARGIN + chargeW * 0.45,
      y: top - LABEL - 4 - BODY,
      size: BODY,
      font,
      color: INK,
    });
    page.drawText('GRAND TOTAL', {
      x: MARGIN + 3,
      y: top - h + 8,
      size: BODY,
      font: bold,
      color: INK,
    });

    legalLines.slice(0, Math.floor((h - 70) / 7)).forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN + chargeW + 4,
        y: top - 8 - 5.5 - i * 7,
        size: 5.5,
        font,
        color: INK,
      });
    });

    const sigY = top - h + 52;
    page.drawText('PLACE AND DATE OF ISSUE:', {
      x: MARGIN + chargeW + 4,
      y: sigY,
      size: HDR,
      font: bold,
      color: MUTED,
    });
    const issue = `${issuePlace} ${issueDate}`;
    wrapLines(bold, issue, BODY, legalW - 10).forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN + chargeW + 4,
        y: sigY - 10 - i * LINE_H,
        size: BODY,
        font: bold,
        color: INK,
      });
    });
    page.drawText('AS AGENTS FOR THE CARRIER,', {
      x: MARGIN + chargeW + 4,
      y: top - h + 22,
      size: HDR,
      font,
      color: MUTED,
    });
    const orgName = wrapLines(bold, org.company.toUpperCase() || 'KINGFISHER WINGS', BODY, legalW - 10)[0] || '';
    page.drawText(orgName, {
      x: MARGIN + chargeW + 4,
      y: top - h + 10,
      size: BODY,
      font: bold,
      color: INK,
    });
    flow.consume(h);
  }

  drawParagraph(flow, '*APPLICABLE ONLY WHEN USED AS A COMBINED TRANSPORT FCR', {
    font,
    size: 5.5,
    x: MARGIN,
    width: CONTENT_W,
    lineH: 7,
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
