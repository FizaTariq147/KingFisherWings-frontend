import { PDFDocument, StandardFonts, type PDFPage } from 'pdf-lib';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { getOtherReportsFormatUiLayout } from '../data/otherReportsFormatUiLayouts';
import type { InvoiceFormatUiDemo } from '../types/invoiceFormatUiLayout.types';
import {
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

export const LETTER_OF_GUARANTEE_REPORT_FORMAT_CODE = 'LETTER_OF_GUARANTEE_REPORT_FORMAT';

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN = 36;
const INSET = 14;
const CONTENT_W = PAGE_W - MARGIN * 2;
const FOOTER_Y = INSET + 4;
const FOOTER_H = 16;
const FLOOR = FOOTER_Y + FOOTER_H + 8;
const BODY = 8.5;
const META = 8;
const HDR = 6.5;
const LINE_H = 11;
const LABEL = 7;

/** Keep Fresa pin spelling for the title band. */
const TITLE = 'LETTER OF GURANTEE';

const PARA_1 =
  'In consideration of your releasing for delivery to us or to our order the under mentioned goods of which we claim to be the rightful owner, without production of relevant Bill(s) of Lading and/or other document(s) of title (not as yet in our possession), we hereby undertake and agree to indemnify you in full against all consequences and/or liabilities of any kind whatsoever directly or indirectly arising from or relating to the said delivery and immediately on demand against all payments made by you in respect such consequences and/or liabilities including costs as between solicitor and client and all or any sums demanded by you for the defence of any proceedings brought against you by reason of the delivery aforesaid.';

const PARA_2 =
  'And we further agree upon demand to pay any freight and/or General Average and/or charges due on the goods aforesaid (it being expressly agreed and understood that all liens shall subsist and be unaffected by the terms hereof) and we further agree that the liability of each and every below named signatory parties under this guarantee shall be joint and several and shall not be conditional upon your proceeding first against any person. Whether or not such person is party to or liable under this guarantee.';

const PARA_3 =
  'And we further undertake and agree that immediately the Bill(s) of Lading is/are received by us we will deliver the same to you fully endorsed.';

const LIMITED =
  'INDEMNITIES WITH LIMITED GUARANTEES OR BEARING ANY QUALIFYING REMARK WHATSOEVER CANNOT BE ACCEPTED';

export function isLetterOfGuaranteeReportFormatCode(code: string): boolean {
  return code.trim().toUpperCase() === LETTER_OF_GUARANTEE_REPORT_FORMAT_CODE;
}

function withDemo(
  data: InvoiceFormatPdfData,
  demo: InvoiceFormatUiDemo | undefined,
): InvoiceFormatPdfData {
  if (data.entityBound || !demo) return data;
  const demoLines = (lines?: string[]) => cleanLines(lines).filter((l) => !/fresa/i.test(l));
  return {
    ...data,
    shipperLines: data.shipperLines?.length
      ? data.shipperLines
      : demoLines(demo.partyLeft?.lines).length
        ? demoLines(demo.partyLeft?.lines)
        : ['CLARION SHIPPING SERVICES LLC'],
    consigneeLines: data.consigneeLines?.length
      ? data.consigneeLines
      : demoLines(demo.partyMid?.lines),
    hblNo: data.hblNo || data.hawbNo || 'JEA/MAA/1800033',
    vesselFlight: data.vesselFlight || 'MAERSK BLUE MOON',
    eta: data.eta || '30-NOV-2018 12:05PM',
    pol: data.pol || data.portOfLoading || 'JEBEL ALI',
    pieces: data.pieces || '150.00',
    containerNo: data.containerNo || 'MAEU9876543',
    marks: data.marks || 'N/M',
    commodity:
      data.commodity ||
      "STC: PRINTING PRESS MATERIALS HS CODE: 9600000 EXPRESS RELEASE ALL DESTINATION CHARGES ARE CONSIGNEE'S A/C FREIGHT PREPAID",
  };
}

/**
 * Letter Of Guarantee — portrait A4 matching pin (title spelled GURANTEE):
 * To {org}, Dear Sirs + wrapping indemnity paragraphs, Vessel/ETA +
 * Shipper/From meta, SUBJECT TO CARGO band, growing HBL/Marks/Pkgs/
 * Description/Container table, limited-guarantees notice, Banker's
 * Endorsement | Consignee, KingFisher footer. Nothing truncates or overlaps.
 */
export async function generateLetterOfGuaranteeReportFormatPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isLetterOfGuaranteeReportFormatCode(code)) return null;

  const layout = getOtherReportsFormatUiLayout(LETTER_OF_GUARANTEE_REPORT_FORMAT_CODE);
  const src = withDemo(data, layout?.demo);
  const org = await resolveOrgBlock(data, options);
  const t = (v: string | undefined) => safePdfText(v || '', '').trim();
  const printedBy = t(data.printedBy);
  const printedDate = formatPrintedDate(data);

  const toLines = cleanLines([
    org.company,
    ...org.address.split(/\r?\n/),
    org.phone,
    org.email,
    org.web,
  ]);

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const fonts: Fonts = { font, bold };

  const flow = new PdfFlow({
    pdf,
    pageSize: [PAGE_W, PAGE_H],
    inset: INSET,
    floor: FLOOR,
    continuationHeader: (page) =>
      drawContinuationHeader(page, org, fonts, TITLE, {
        pageW: PAGE_W,
        pageH: PAGE_H,
        margin: MARGIN,
        inset: INSET,
      }),
  });
  flow.begin(() => PAGE_H - INSET - 10);

  // Title (underlined)
  flow.ensure(28);
  {
    const page = flow.page;
    const tw = measure(bold, TITLE, 14);
    page.drawText(TITLE, {
      x: MARGIN,
      y: flow.y - 14,
      size: 14,
      font: bold,
      color: NAVY,
    });
    page.drawLine({
      start: { x: MARGIN, y: flow.y - 16 },
      end: { x: MARGIN + tw, y: flow.y - 16 },
      thickness: 1,
      color: NAVY,
    });
    flow.consume(26);
  }

  // To : org block
  drawParagraph(flow, 'To :', {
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
      x: MARGIN + 28,
      width: CONTENT_W - 28,
      lineH: LINE_H,
    });
  }
  flow.consume(10);

  drawParagraph(flow, 'Dear Sirs,', {
    font,
    size: BODY,
    x: MARGIN,
    width: CONTENT_W,
    lineH: LINE_H,
    gap: 8,
  });

  for (const para of [PARA_1, PARA_2, PARA_3]) {
    drawParagraph(flow, para, {
      font,
      size: BODY - 0.5,
      x: MARGIN,
      width: CONTENT_W,
      lineH: LINE_H - 0.5,
      gap: 8,
    });
  }

  // Vessel / ETA | Shipper / From
  flow.ensure(48);
  {
    const page = flow.page;
    const top = flow.y;
    const half = CONTENT_W / 2;
    const h = drawMetaPair(
      page,
      fonts,
      MARGIN,
      top,
      half,
      'Vessel / Voyage No.',
      t(src.vesselFlight),
      'ETA',
      t(src.eta),
    );
    const h2 = drawMetaPair(
      page,
      fonts,
      MARGIN + half,
      top,
      half,
      'Shipper',
      cleanLines(src.shipperLines).join('\n') || cleanLines(src.shipperLines)[0] || '',
      'From',
      t(src.pol || src.portOfLoading || src.placeOfReceipt),
    );
    flow.consume(Math.max(h, h2) + 8);
  }

  drawParagraph(flow, 'SUBJECT TO CARGO ON BOARD UPON VESSEL\'S ARRIVAL', {
    font: bold,
    size: META,
    x: MARGIN,
    width: CONTENT_W,
    lineH: LINE_H,
    gap: 6,
  });

  const headers = [
    'HBL No.',
    'Marks & Numbers',
    'No of Pkgs',
    'Descriptions of Packages\nand Goods',
    'Container No. (S)',
  ];
  const shares = [0.16, 0.16, 0.12, 0.36, 0.2];
  const widths = shares.map((s) => CONTENT_W * s);
  const cargoRows: TableRow[] = [
    {
      cells: [
        t(src.hblNo || src.hawbNo),
        t(src.marks) || 'N/M',
        t(src.pieces),
        t(src.commodity),
        t(src.containerNo),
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
      size: BODY - 1,
      hdrSize: HDR,
      lineH: LINE_H - 1,
      hdrLineH: 8,
      padX: 3,
      padY: 3,
      align: ['l', 'l', 'c', 'l', 'l'] as Align[],
    },
    headers,
    cargoRows,
    fonts,
  );
  flow.consume(10);

  drawParagraph(flow, LIMITED, {
    font: bold,
    size: META - 0.5,
    x: MARGIN,
    width: CONTENT_W * 0.72,
    lineH: LINE_H - 1,
    gap: 10,
  });

  // Banker's Endorsement | Consignee
  flow.ensure(100);
  {
    const page = flow.page;
    const top = flow.y;
    const leftW = CONTENT_W * 0.55;
    const rightW = CONTENT_W - leftW;
    const boxH = 92;

    page.drawText("Banker's Endorsement", {
      x: MARGIN,
      y: top - LABEL,
      size: LABEL,
      font: bold,
      color: NAVY,
    });
    const endorse =
      'For the consideration aforesaid, we guarantee the performance of this agreement and undertaking.';
    wrapLines(font, endorse, BODY - 0.5, leftW - 8).forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN,
        y: top - LABEL - 6 - BODY - i * (LINE_H - 1),
        size: BODY - 0.5,
        font,
        color: INK,
      });
    });

    page.drawRectangle({
      x: MARGIN + leftW,
      y: top - boxH,
      width: rightW,
      height: boxH,
      borderColor: RULE,
      borderWidth: 0.6,
    });
    page.drawText('Consignee', {
      x: MARGIN + leftW + (rightW - measure(bold, 'Consignee', META)) / 2,
      y: top - 14,
      size: META,
      font: bold,
      color: NAVY,
    });
    page.drawText('Date :', {
      x: MARGIN + leftW + 6,
      y: top - 36,
      size: BODY,
      font,
      color: INK,
    });
    page.drawText('Address :', {
      x: MARGIN + leftW + 6,
      y: top - 54,
      size: BODY,
      font,
      color: INK,
    });
    const consName = cleanLines(src.consigneeLines)[0] || '';
    if (consName) {
      wrapLines(font, consName, BODY - 0.5, rightW - 12).forEach((line, i) => {
        page.drawText(line, {
          x: MARGIN + leftW + 6,
          y: top - 70 - i * (LINE_H - 1),
          size: BODY - 0.5,
          font,
          color: INK,
        });
      });
    }
    flow.consume(boxH + 4);
  }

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

function drawMetaPair(
  page: PDFPage,
  fonts: Fonts,
  x: number,
  top: number,
  w: number,
  lab1: string,
  val1: string,
  lab2: string,
  val2: string,
): number {
  const { font, bold } = fonts;
  const colW = w / 2;
  const v1 = wrapLines(bold, val1, META, colW - 6);
  const v2 = wrapLines(font, val2, BODY, colW - 6);
  const h = Math.max(36, LABEL + 4 + Math.max(v1.length, v2.length, 1) * LINE_H + 6);
  page.drawRectangle({
    x,
    y: top - h,
    width: w,
    height: h,
    borderColor: RULE,
    borderWidth: 0.6,
  });
  page.drawLine({
    start: { x: x + colW, y: top },
    end: { x: x + colW, y: top - h },
    thickness: 0.5,
    color: RULE,
  });
  page.drawText(lab1, {
    x: x + 3,
    y: top - LABEL - 1,
    size: LABEL - 0.5,
    font: bold,
    color: MUTED,
  });
  page.drawText(lab2, {
    x: x + colW + 3,
    y: top - LABEL - 1,
    size: LABEL - 0.5,
    font: bold,
    color: MUTED,
  });
  v1.forEach((line, i) => {
    page.drawText(line, {
      x: x + 3,
      y: top - LABEL - 4 - META - i * LINE_H,
      size: META,
      font: bold,
      color: INK,
    });
  });
  v2.forEach((line, i) => {
    page.drawText(line, {
      x: x + colW + 3,
      y: top - LABEL - 4 - BODY - i * LINE_H,
      size: BODY,
      font,
      color: INK,
    });
  });
  return h;
}
