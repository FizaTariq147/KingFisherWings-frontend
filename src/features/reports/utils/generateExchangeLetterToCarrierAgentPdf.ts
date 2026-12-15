import { PDFDocument, StandardFonts, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { getOtherReportsFormatUiLayout } from '../data/otherReportsFormatUiLayouts';
import type { InvoiceFormatUiDemo } from '../types/invoiceFormatUiLayout.types';
import {
  ACCENT_BLUE,
  INK,
  PdfFlow,
  WHITE,
  cleanLines,
  drawBarFooter,
  drawContinuationHeader,
  drawLetterhead,
  drawParagraph,
  drawTitleBand,
  formatPrintedDate,
  measure,
  resolveOrgBlock,
  scrubFresa,
  wrapLines,
  type Fonts,
} from './catalogDynamicFaceKit';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const EXCHANGE_LETTER_TO_CARRIER_AGENT_CODE =
  'EXCHANGE_LETTER_TO_CARRIER_AGENT_REPORT_FORMAT';

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN = 36;
const INSET = 14;
const CONTENT_W = PAGE_W - MARGIN * 2;
const FOOTER_Y = INSET + 4;
const FOOTER_H = 18;
const FLOOR = FOOTER_Y + FOOTER_H + 10;
const BODY = 9;
const META = 8.5;
const LINE_H = 12;

export function isExchangeLetterToCarrierAgentCode(code: string): boolean {
  const needle = code.trim().toUpperCase();
  return needle === EXCHANGE_LETTER_TO_CARRIER_AGENT_CODE;
}

function withDemo(data: InvoiceFormatPdfData, demo: InvoiceFormatUiDemo | undefined): InvoiceFormatPdfData {
  if (data.entityBound || !demo) return data;
  const demoLines = (lines?: string[]) => cleanLines(lines).filter((l) => !/fresa/i.test(l));
  return {
    ...data,
    consigneeLines: data.consigneeLines?.length ? data.consigneeLines : demoLines(demo.partyMid?.lines),
    hblNo: data.hblNo || data.hawbNo || scrubFresa(demo.invoiceNo) || 'MAA/JEA/1800003A',
    invoiceDate: data.invoiceDate || scrubFresa(demo.invoiceDate) || '11-JAN-19',
  };
}

function putRight(page: PDFPage, fonts: Fonts, text: string, y: number, size: number): void {
  const w = measure(fonts.font, text, size);
  page.drawText(text, {
    x: PAGE_W - MARGIN - w,
    y: y - size,
    size,
    font: fonts.font,
    color: INK,
  });
}

/**
 * Exchange Letter To Carrier Agent — portrait A4 letter matching the Fresa pin:
 * org letterhead, blue `EXCHANGE LETTER` band, Date (right), To / Ref / BL No,
 * consigned + DO-request + indemnity paragraphs (wrap), Sincerely / For {org},
 * KingFisher footer. Long BL / consignee / company names grow; nothing truncates.
 */
export async function generateExchangeLetterToCarrierAgentPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isExchangeLetterToCarrierAgentCode(code)) return null;

  const layout = getOtherReportsFormatUiLayout(EXCHANGE_LETTER_TO_CARRIER_AGENT_CODE);
  const src = withDemo(data, layout?.demo);
  const org = await resolveOrgBlock(data, options);
  const t = (v: string | undefined) => safePdfText(v || '', '').trim();
  const printedBy = t(data.printedBy);
  const printedDate = formatPrintedDate(data);

  const blNo = t(src.hblNo || src.hawbNo || src.mawbNo);
  const letterDate = t(src.invoiceDate || src.printedDate) || printedDate;
  const orgName = t(org.company) || 'KingFisher Wings';
  const consigneeName =
    cleanLines(src.consigneeLines)[0] ||
    t(src.billToName) ||
    '';
  const toLines = cleanLines(src.shipperLines).length
    ? cleanLines(src.shipperLines)
    : cleanLines([t(src.carrier)]);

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
      drawContinuationHeader(page, org, fonts, 'Exchange Letter', {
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
    text: 'EXCHANGE LETTER',
    fill: ACCENT_BLUE,
    ink: WHITE,
    size: 12,
    bold,
    gapAfter: 10,
  });

  flow.ensure(LINE_H + 4);
  putRight(flow.page, fonts, `Date: ${letterDate}`, flow.y, META);
  flow.consume(LINE_H + 10);

  drawParagraph(flow, 'To', {
    font: bold,
    size: BODY,
    x: MARGIN,
    width: CONTENT_W,
    lineH: LINE_H,
    gap: 2,
  });
  if (toLines.length) {
    for (const line of toLines) {
      drawParagraph(flow, line, {
        font,
        size: BODY,
        x: MARGIN,
        width: CONTENT_W,
        lineH: LINE_H,
      });
    }
  } else {
    flow.consume(LINE_H * 2);
  }
  flow.consume(8);

  drawParagraph(flow, 'Ref: Request for issuance of delivery order', {
    font,
    size: BODY,
    x: MARGIN,
    width: CONTENT_W,
    lineH: LINE_H,
    gap: 8,
  });

  const blLabel = 'Bill of Lading No: ';
  const blLabelW = measure(bold, blLabel, BODY);
  flow.ensure(LINE_H);
  flow.page.drawText(blLabel, {
    x: MARGIN,
    y: flow.y - BODY,
    size: BODY,
    font: bold,
    color: INK,
  });
  const blLines = wrapLines(bold, blNo || '—', BODY, CONTENT_W - blLabelW);
  blLines.forEach((line, i) => {
    if (i > 0) flow.ensure(LINE_H);
    flow.page.drawText(line, {
      x: MARGIN + (i === 0 ? blLabelW : 0),
      y: flow.y - BODY,
      size: BODY,
      font: bold,
      color: INK,
    });
    flow.consume(LINE_H);
  });
  flow.consume(10);

  drawParagraph(
    flow,
    `Above bill of lading has been consigned to ${orgName} and the original bill has been surrendered at origin`,
    { font, size: BODY, x: MARGIN, width: CONTENT_W, lineH: LINE_H, gap: 10 },
  );

  drawParagraph(flow, 'We hereby request to issue the delivery order in the name of', {
    font,
    size: BODY,
    x: MARGIN,
    width: CONTENT_W,
    lineH: LINE_H,
    gap: 4,
  });
  if (consigneeName) {
    drawParagraph(flow, consigneeName, {
      font: bold,
      size: BODY,
      x: MARGIN,
      width: CONTENT_W,
      lineH: LINE_H,
      gap: 4,
    });
    const rest = cleanLines(src.consigneeLines).slice(1);
    for (const line of rest) {
      drawParagraph(flow, line, {
        font,
        size: BODY,
        x: MARGIN,
        width: CONTENT_W,
        lineH: LINE_H,
      });
    }
  } else {
    flow.consume(LINE_H * 2);
  }
  flow.consume(10);

  drawParagraph(
    flow,
    'To in consideration of the above delivery order issued, i/we unreservedly undertake to indemnify against any liabilities and consequences if any.',
    { font, size: BODY, x: MARGIN, width: CONTENT_W, lineH: LINE_H, gap: 14 },
  );

  drawParagraph(flow, 'Sincerely,', {
    font,
    size: BODY,
    x: MARGIN,
    width: CONTENT_W,
    lineH: LINE_H,
    gap: 6,
  });
  drawParagraph(flow, 'For', {
    font,
    size: BODY,
    x: MARGIN,
    width: CONTENT_W,
    lineH: LINE_H,
    gap: 2,
  });
  drawParagraph(flow, orgName.toUpperCase(), {
    font: bold,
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
        mid: printedDate,
        right: `Powered by KingFisher Wings   Page ${i + 1} of ${total}`,
      },
    );
  });

  const bytes = await pdf.save();
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}
