import { PDFDocument, StandardFonts, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { getDeliveryOrderFormatUiLayout } from '../data/deliveryOrderFormatUiLayouts';
import type { InvoiceFormatUiDemo } from '../types/invoiceFormatUiLayout.types';
import {
  FILL_GREY,
  INK,
  MUTED,
  NAVY,
  PdfFlow,
  RULE,
  cleanLines,
  drawBarFooter,
  drawContinuationHeader,
  drawLetterhead,
  drawParagraph,
  drawTable,
  formatPrintedDate,
  normKey,
  resolveOrgBlock,
  scrubFresa,
  wrapLines,
  type Align,
  type Fonts,
  type TableRow,
} from './catalogDynamicFaceKit';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const FG_DELIVERY_NOTE_CODE = 'FG_DELIVERY_NOTE';
/** Catalogue-hidden Fresa RPM pin for the same layout. */
export const FG_DELIVERY_NOTE_RPM_REF_1276_CODE = 'FG_DELIVERY_NOTE_RPM_REF_1276';

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN = 28;
const INSET = 14;
const CONTENT_W = PAGE_W - MARGIN * 2;
const FOOTER_Y = INSET + 4;
const FOOTER_H = 18;
const FLOOR = FOOTER_Y + FOOTER_H + 10;
const BODY = 8;
const META = 8;
const HDR = 7;
const LINE_H = 10;
const LABEL = 6.5;

export function isFgDeliveryNoteCode(code: string): boolean {
  const needle = code.trim().toUpperCase();
  return needle === FG_DELIVERY_NOTE_CODE || needle === FG_DELIVERY_NOTE_RPM_REF_1276_CODE;
}

type DemoGrid = Array<{ k: string; v: string }>;

function demoValue(grid: DemoGrid | undefined, nk: string): string {
  for (const row of grid || []) if (normKey(row.k) === nk) return scrubFresa(row.v);
  return '';
}

function withDemo(
  data: InvoiceFormatPdfData,
  demo: InvoiceFormatUiDemo | undefined,
): InvoiceFormatPdfData {
  if (data.entityBound || !demo) return data;
  const grid = demo.fieldGrid as DemoGrid | undefined;
  const demoLines = (lines?: string[]) => cleanLines(lines).filter((l) => !/fresa/i.test(l));
  const msFromGrid = demoValue(grid, 'ms');
  return {
    ...data,
    invoiceDate: data.invoiceDate || demoValue(grid, 'date') || scrubFresa(demo.invoiceDate) || '29-JAN-19',
    jobNumber: data.jobNumber || demoValue(grid, 'jobnumber') || scrubFresa(demo.invoiceNo) || 'CEXP190150',
    consigneeLines: data.consigneeLines?.length
      ? data.consigneeLines
      : msFromGrid
        ? [msFromGrid]
        : demoLines(demo.partyLeft?.lines),
    pieces: data.pieces || '125',
    grossWeight: data.grossWeight || '18000',
    commodity:
      data.commodity ||
      "STC: VALVE MATERIALS FOR MACHINERY PARTS\nFREIGHT PREPAID\nALL DESTINATION CHARGES ARE CONSIGNEE'S ACCOUNT",
    hblNo: data.hblNo || data.hawbNo || 'PLMAAJEA00081',
  };
}

function boxedField(
  page: PDFPage,
  fonts: Fonts,
  x: number,
  top: number,
  w: number,
  label: string,
  value: string,
  minH = 28,
): number {
  const { font, bold } = fonts;
  const lines = wrapLines(font, value, BODY, w - 8);
  const h = Math.max(minH, LABEL + 4 + Math.max(lines.length, 1) * LINE_H + 6);
  page.drawRectangle({
    x,
    y: top - h,
    width: w,
    height: h,
    borderColor: RULE,
    borderWidth: 0.65,
  });
  page.drawText(label, {
    x: x + 3,
    y: top - LABEL - 1,
    size: LABEL,
    font: bold,
    color: MUTED,
  });
  lines.forEach((line, i) => {
    page.drawText(line, {
      x: x + 3,
      y: top - LABEL - 4 - BODY - i * LINE_H,
      size: BODY,
      font,
      color: INK,
    });
  });
  return h;
}

/**
 * FG Delivery Note (rpm_ref_1276) — portrait A4: org letterhead, DELIVERY NOTE
 * title, Date | Job Number, M/S, Driver/Vehicle/Contact row, growing cargo
 * table (Qty / Type / Description / Weight/Vol / Remarks), B/L No, timing
 * row, received acknowledgement + signature columns, KingFisher footer.
 * Description and party text wrap fully; nothing truncates or overlaps.
 */
export async function generateFgDeliveryNotePdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isFgDeliveryNoteCode(code)) return null;

  const layout = getDeliveryOrderFormatUiLayout(FG_DELIVERY_NOTE_CODE);
  const src = withDemo(data, layout?.demo);
  const org = await resolveOrgBlock(data, options);
  const t = (v: string | undefined) => safePdfText(v || '', '').trim();
  const printedBy = t(data.printedBy);
  const printedDate = formatPrintedDate(data);

  const noteDate = t(src.invoiceDate);
  const job = t(src.jobNumber);
  const ms = cleanLines(src.consigneeLines).join('\n') || t(src.billToName);
  const hbl = t(src.hblNo || src.hawbNo);
  const qty = t(src.pieces);
  const weight = t(src.grossWeight);
  const description = [t(src.commodity), t(src.freightTermsNote)].filter(Boolean).join('\n');
  const packageType = t(src.containerType);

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
      drawContinuationHeader(page, org, fonts, 'DELIVERY NOTE', {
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

  // Title
  flow.ensure(28);
  {
    const page = flow.page;
    const title = 'DELIVERY NOTE';
    page.drawText(title, {
      x: MARGIN,
      y: flow.y - 14,
      size: 14,
      font: bold,
      color: NAVY,
    });
    flow.consume(22);
  }

  // Date | Job Number
  flow.ensure(36);
  {
    const half = CONTENT_W / 2;
    const page = flow.page;
    const top = flow.y;
    const hLeft = boxedField(page, fonts, MARGIN, top, half, 'Date', noteDate, 32);
    const hRight = boxedField(
      page,
      fonts,
      MARGIN + half,
      top,
      half,
      'Job Number',
      job,
      32,
    );
    flow.consume(Math.max(hLeft, hRight) + 4);
  }

  // M/S
  flow.ensure(44);
  {
    const page = flow.page;
    const h = boxedField(page, fonts, MARGIN, flow.y, CONTENT_W, 'M/S', ms, 40);
    flow.consume(h + 4);
  }

  // Driver | Vehicle | Contact
  flow.ensure(36);
  {
    const page = flow.page;
    const top = flow.y;
    const w = CONTENT_W / 3;
    const h1 = boxedField(page, fonts, MARGIN, top, w, 'Driver Name', '', 30);
    const h2 = boxedField(page, fonts, MARGIN + w, top, w, 'Vehicle No.', '', 30);
    const h3 = boxedField(page, fonts, MARGIN + w * 2, top, w, 'Contact No.', '', 30);
    flow.consume(Math.max(h1, h2, h3) + 6);
  }

  // Cargo table
  const headers = ['Qty', 'Type', 'Description', 'Weight/Vol', 'Remarks'];
  const shares = [0.1, 0.12, 0.42, 0.16, 0.2];
  const widths = shares.map((s) => CONTENT_W * s);
  const cargoRows: TableRow[] = [
    {
      cells: [qty, packageType, description, weight, hbl ? `B/L No. ${hbl}` : ''],
    },
  ];
  drawTable(
    flow,
    {
      x: MARGIN,
      widths,
      headerFill: FILL_GREY,
      headerInk: INK,
      border: RULE,
      size: BODY,
      hdrSize: HDR,
      lineH: LINE_H,
      hdrLineH: 9,
      padX: 3,
      padY: 4,
      align: ['c', 'l', 'l', 'r', 'l'] as Align[],
    },
    headers,
    cargoRows,
    fonts,
  );
  flow.consume(8);

  // Timing row
  flow.ensure(42);
  {
    const page = flow.page;
    const top = flow.y;
    const w = CONTENT_W / 3;
    const h1 = boxedField(
      page,
      fonts,
      MARGIN,
      top,
      w,
      'Departure Time and Date',
      '',
      36,
    );
    const h2 = boxedField(page, fonts, MARGIN + w, top, w, 'Arrival Date & Time', '', 36);
    const h3 = boxedField(page, fonts, MARGIN + w * 2, top, w, 'Offloaded Date', '', 36);
    flow.consume(Math.max(h1, h2, h3) + 8);
  }

  drawParagraph(flow, 'RECEIVED ABOVE SHIPMENT IN FULL & GOOD ORDER', {
    font: bold,
    size: META,
    x: MARGIN,
    width: CONTENT_W,
    lineH: LINE_H,
    gap: 6,
  });

  // Signature columns
  flow.ensure(90);
  {
    const page = flow.page;
    const top = flow.y;
    const cols = [
      "Receiver's & Signature",
      'Operation Dept. Remarks',
      'Name and Signature of the Transporter',
    ];
    const w = CONTENT_W / 3;
    const boxH = 84;
    cols.forEach((lab, i) => {
      const x = MARGIN + i * w;
      page.drawRectangle({
        x,
        y: top - boxH,
        width: w,
        height: boxH,
        borderColor: RULE,
        borderWidth: 0.65,
      });
      page.drawRectangle({
        x,
        y: top - LABEL - 4,
        width: w,
        height: LABEL + 4,
        color: FILL_GREY,
        borderColor: RULE,
        borderWidth: 0.5,
      });
      wrapLines(bold, lab, LABEL, w - 6).forEach((line, li) => {
        page.drawText(line, {
          x: x + 3,
          y: top - LABEL - 1 - li * (LABEL + 1),
          size: LABEL,
          font: bold,
          color: NAVY,
        });
      });
      if (i === 2) {
        page.drawText('Name            :', {
          x: x + 3,
          y: top - 36,
          size: BODY,
          font,
          color: INK,
        });
        page.drawText('Sign            :', {
          x: x + 3,
          y: top - 56,
          size: BODY,
          font,
          color: INK,
        });
      }
    });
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
