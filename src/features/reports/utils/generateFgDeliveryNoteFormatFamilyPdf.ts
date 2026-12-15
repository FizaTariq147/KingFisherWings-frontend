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
  PANEL_GREY,
  PdfFlow,
  RULE,
  cleanLines,
  drawBarFooter,
  drawContinuationHeader,
  drawFieldGrid,
  drawLetterhead,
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

export const FG_DELIVERY_NOTE_FORMAT_1_CODE = 'FG_DELIVERY_NOTE_FORMAT_1';
export const FG_DELIVERY_NOTE_FORMAT_UK_CODE = 'FG_DELIVERY_NOTE_FORMAT_UK';
export const FG_DELIVERY_NOTE_FORMAT1_RPM_REF_1337_CODE =
  'FG_DELIVERY_NOTE_FORMAT1_RPM_REF_1337';
export const FG_DELIVERY_NOTE_FORMAT_UK_RPM_REF_1305_CODE =
  'FG_DELIVERY_NOTE_FORMAT_UK_RPM_REF_1305';

export type FgDeliveryNoteFormatVariant = 'format1' | 'uk';

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN = 24;
const INSET = 12;
const CONTENT_W = PAGE_W - MARGIN * 2;
const FOOTER_Y = INSET + 4;
const FOOTER_H = 16;
const FLOOR = FOOTER_Y + FOOTER_H + 8;
const BODY = 7.5;
const META = 7.5;
const HDR = 6.5;
const LINE_H = 9.5;
const LABEL = 6.2;

export function resolveFgDeliveryNoteFormatVariant(
  code: string,
): FgDeliveryNoteFormatVariant | null {
  const needle = code.trim().toUpperCase();
  if (!needle) return null;
  if (
    needle === FG_DELIVERY_NOTE_FORMAT_1_CODE ||
    needle === FG_DELIVERY_NOTE_FORMAT1_RPM_REF_1337_CODE ||
    needle === 'FG_DELIVERY_NOTE_FORMAT1'
  ) {
    return 'format1';
  }
  if (
    needle === FG_DELIVERY_NOTE_FORMAT_UK_CODE ||
    needle === FG_DELIVERY_NOTE_FORMAT_UK_RPM_REF_1305_CODE
  ) {
    return 'uk';
  }
  return null;
}

export function isFgDeliveryNoteFormatFamilyCode(code: string): boolean {
  return resolveFgDeliveryNoteFormatVariant(code) !== null;
}

function withDemo(
  data: InvoiceFormatPdfData,
  demo: InvoiceFormatUiDemo | undefined,
): InvoiceFormatPdfData {
  if (data.entityBound || !demo) return data;
  const demoLines = (lines?: string[]) => cleanLines(lines).filter((l) => !/fresa/i.test(l));
  return {
    ...data,
    invoiceDate: data.invoiceDate || scrubFresa(demo.invoiceDate) || '29-JAN-19',
    jobNumber: data.jobNumber || 'CEXP190150',
    shipmentNumber: data.shipmentNumber || 'B/EXP/19/0254',
    consigneeLines: data.consigneeLines?.length
      ? data.consigneeLines
      : demoLines(demo.partyLeft?.lines),
    shipperLines: data.shipperLines?.length
      ? data.shipperLines
      : demoLines(demo.partyMid?.lines),
    notifyLines: data.notifyLines?.length
      ? data.notifyLines
      : demoLines(demo.partyLeft?.lines),
    hblNo: data.hblNo || data.hawbNo || 'PLMAAJEA00081',
    mawbNo: data.mawbNo || 'MBLCOPY87667888',
    vesselFlight: data.vesselFlight || 'EVERGREEN MARINE/9887',
    eta: data.eta || '07-FEB-19',
    etd: data.etd || '29-JAN-19',
    containerNo: data.containerNo || 'ABCU9877666',
    containerType: data.containerType || "20' DC",
    pieces: data.pieces || '125',
    grossWeight: data.grossWeight || '18,000.000',
    measurement: data.measurement || '24.000',
    commodity:
      data.commodity ||
      "STC: VALVE MATERIALS FOR MACHINERY PARTS\nFREIGHT PREPAID\nALL DESTINATION CHARGES ARE CONSIGNEE'S ACCOUNT",
    billToName: data.billToName || demoLines(demo.partyMid?.lines)[0] || '',
  };
}

function volumeOf(src: InvoiceFormatPdfData): string {
  const t = (v: string | undefined) => safePdfText(v || '', '').trim();
  return t(src.measurement) || (!src.entityBound ? '24.000' : '');
}

function boxedParty(
  page: PDFPage,
  fonts: Fonts,
  x: number,
  top: number,
  w: number,
  title: string,
  body: string,
  minH = 48,
): number {
  const { font, bold } = fonts;
  const pad = 3;
  const titleH = LABEL + 4;
  const lines = wrapLines(font, body, BODY, w - pad * 2);
  const h = Math.max(minH, titleH + Math.max(lines.length, 1) * LINE_H + 6);
  page.drawRectangle({
    x,
    y: top - h,
    width: w,
    height: h,
    borderColor: RULE,
    borderWidth: 0.65,
  });
  page.drawRectangle({
    x,
    y: top - titleH,
    width: w,
    height: titleH,
    color: FILL_GREY,
    borderColor: RULE,
    borderWidth: 0.5,
  });
  page.drawText(title, {
    x: x + pad,
    y: top - LABEL - 1,
    size: LABEL,
    font: bold,
    color: NAVY,
  });
  lines.forEach((line, i) => {
    page.drawText(line, {
      x: x + pad,
      y: top - titleH - 3 - BODY - i * LINE_H,
      size: BODY,
      font,
      color: INK,
    });
  });
  return h;
}

/**
 * FG Delivery Note Format-1 + Format UK — portrait A4 matching pins
 * rpm_ref_1337 / 1305. Party blocks and cargo/goods cells grow; nothing
 * truncates or overlaps.
 */
export async function generateFgDeliveryNoteFormatFamilyPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  const variant = resolveFgDeliveryNoteFormatVariant(code);
  if (!variant) return null;

  const layoutCode =
    variant === 'uk' ? FG_DELIVERY_NOTE_FORMAT_UK_CODE : FG_DELIVERY_NOTE_FORMAT_1_CODE;
  const layout = getDeliveryOrderFormatUiLayout(layoutCode);
  const src = withDemo(data, layout?.demo);
  const org = await resolveOrgBlock(data, options);
  const t = (v: string | undefined) => safePdfText(v || '', '').trim();
  const printedBy = t(data.printedBy);
  const printedDate = formatPrintedDate(data);

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const fonts: Fonts = { font, bold };
  const logo = await embedOrganizationPdfLogo(pdf, org.logoUrl, {
    maxHeight: 38,
    allowProductFallback: true,
  });

  const title =
    variant === 'uk' ? 'Collection/Delivery Note' : 'DELIVERY NOTE';

  const flow = new PdfFlow({
    pdf,
    pageSize: [PAGE_W, PAGE_H],
    inset: INSET,
    floor: FLOOR,
    continuationHeader: (page) =>
      drawContinuationHeader(page, org, fonts, title, {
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
      logoMaxW: 90,
      logoMaxH: 38,
    }),
  );

  if (variant === 'format1') {
    await drawFormat1(flow, fonts, src, t);
  } else {
    await drawUk(flow, fonts, src, t);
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

async function drawFormat1(
  flow: PdfFlow,
  fonts: Fonts,
  src: InvoiceFormatPdfData,
  t: (v: string | undefined) => string,
): Promise<void> {
  const { font, bold } = fonts;

  flow.ensure(24);
  {
    const page = flow.page;
    const title = 'DELIVERY NOTE';
    page.drawText(title, {
      x: MARGIN + (CONTENT_W - measure(bold, title, 13)) / 2,
      y: flow.y - 13,
      size: 13,
      font: bold,
      color: NAVY,
    });
    flow.consume(18);
  }

  drawFieldGrid(
    flow,
    {
      x: MARGIN,
      width: CONTENT_W,
      cols: 2,
      size: META,
      lineH: LINE_H,
      padY: 2,
      labelRight: false,
    },
    [
      ['Date', t(src.invoiceDate)],
      ['Job No.', t(src.jobNumber)],
    ],
    fonts,
  );
  flow.consume(4);

  const half = CONTENT_W / 2;
  const shipper = cleanLines(src.shipperLines).join('\n');
  const consignee = cleanLines(src.consigneeLines).join('\n');
  const notify = cleanLines(src.notifyLines).join('\n') || consignee;
  const deliverTo = cleanLines(src.notifyLines).join('\n');

  flow.ensure(60);
  {
    const page = flow.page;
    const top = flow.y;
    const hL = boxedParty(page, fonts, MARGIN, top, half, 'Delivery To', deliverTo, 52);
    const hR = boxedParty(page, fonts, MARGIN + half, top, half, 'Shipper', shipper, 52);
    flow.consume(Math.max(hL, hR) + 2);
  }

  flow.ensure(60);
  {
    const page = flow.page;
    const top = flow.y;
    const hL = boxedParty(page, fonts, MARGIN, top, half, 'Consignee', consignee, 52);
    const hR = boxedParty(page, fonts, MARGIN + half, top, half, 'Notify', notify, 52);
    flow.consume(Math.max(hL, hR) + 2);
  }

  flow.ensure(40);
  {
    const page = flow.page;
    const h = boxedParty(page, fonts, MARGIN, flow.y, CONTENT_W, 'Delivery Advice', '', 36);
    flow.consume(h + 4);
  }

  drawFieldGrid(
    flow,
    {
      x: MARGIN,
      width: CONTENT_W,
      cols: 2,
      size: META,
      lineH: LINE_H,
      padY: 2.2,
      labelRight: false,
    },
    [
      ['Vessel / Flight / Truck No.', t(src.vesselFlight)],
      ['ETA', t(src.eta)],
      ['MBL / AWB', t(src.mawbNo)],
      ['HBL / HAWB', t(src.hblNo || src.hawbNo)],
    ],
    fonts,
  );
  flow.consume(4);

  const headers = [
    'Container No.',
    'Package Type',
    'Quantity',
    'Weight',
    'Volume',
    'Cargo Description',
  ];
  const shares = [0.14, 0.12, 0.1, 0.12, 0.1, 0.42];
  const widths = shares.map((s) => CONTENT_W * s);
  const desc = [t(src.commodity), t(src.freightTermsNote)].filter(Boolean).join('\n');
  const cargoRows: TableRow[] = [
    {
      cells: [
        t(src.containerNo),
        'PACKAGES',
        t(src.pieces),
        t(src.grossWeight),
        volumeOf(src),
        desc,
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
      padX: 2.5,
      padY: 3,
      align: ['l', 'l', 'c', 'r', 'r', 'l'] as Align[],
    },
    headers,
    cargoRows,
    fonts,
  );
  flow.consume(4);

  flow.ensure(36);
  {
    const page = flow.page;
    const h = boxedParty(
      page,
      fonts,
      MARGIN,
      flow.y,
      CONTENT_W,
      'Remarks by Receiver',
      t(src.remarks),
      32,
    );
    flow.consume(h + 6);
  }

  drawParagraph(
    flow,
    'I / We hereby confirm receipt of subject cargo as stated herein in good condition without any damage or shortfall.',
    { font, size: BODY, x: MARGIN, width: CONTENT_W, lineH: LINE_H, gap: 8 },
  );

  flow.ensure(70);
  {
    const page = flow.page;
    const top = flow.y;
    const cols = [
      'Name of Receiver for consignee',
      'Signature of Receiver',
      'Stamp',
      'Date / Time',
    ];
    const w = CONTENT_W / 4;
    const boxH = 58;
    cols.forEach((lab, i) => {
      const x = MARGIN + i * w;
      page.drawRectangle({
        x,
        y: top - boxH,
        width: w,
        height: boxH,
        borderColor: RULE,
        borderWidth: 0.6,
      });
      wrapLines(bold, lab, LABEL, w - 6).forEach((line, li) => {
        page.drawText(line, {
          x: x + 2,
          y: top - LABEL - 1 - li * (LABEL + 1),
          size: LABEL,
          font: bold,
          color: NAVY,
        });
      });
    });
    flow.consume(boxH + 6);
  }

  drawParagraph(
    flow,
    'Any Short landings/damages of cargo should be notified on this delivery note in written at time of consignment delivery. Claims thereafter or not notified on the delivery note will not be considered valid.',
    { font, size: 6.5, x: MARGIN, width: CONTENT_W, lineH: 8, gap: 2 },
  );
}

async function drawUk(
  flow: PdfFlow,
  fonts: Fonts,
  src: InvoiceFormatPdfData,
  t: (v: string | undefined) => string,
): Promise<void> {
  const { font, bold } = fonts;

  const mbl = t(src.mawbNo);
  const hbl = t(src.hblNo || src.hawbNo);
  const haulier =
    t(src.billToName) || cleanLines(src.shipperLines)[0] || '';
  const collectDate = t(src.etd) || t(src.invoiceDate);
  const deliverDate = t(src.eta);

  // Top meta: 3 columns (ref | dates | bills/haulier)
  flow.ensure(70);
  {
    const page = flow.page;
    const top = flow.y;
    const colW = CONTENT_W / 3;
    const rows: Array<Array<[string, string]>> = [
      [
        ['Our Ref', t(src.shipmentNumber)],
        ['Collect Date', collectDate],
        ['Master BoL No', mbl],
      ],
      [
        ['Client Ref', t(src.referenceNo)],
        ['Collection Time', ''],
        ['House BoL No', hbl],
      ],
      [
        ['', ''],
        ['Deliver Date', deliverDate],
        ['Haulier', haulier],
      ],
      [
        ['', ''],
        ['Delivery Time', ''],
        ['', ''],
      ],
    ];
    let y = top;
    for (const row of rows) {
      const heights = row.map(([, v], i) => {
        const lw = 78;
        const vw = colW - lw - 8;
        return Math.max(1, wrapLines(font, v, BODY, Math.max(20, vw)).length) * LINE_H;
      });
      const h = Math.max(...heights, LINE_H) + 2;
      row.forEach(([lab, val], i) => {
        if (!lab && !val) return;
        const x = MARGIN + i * colW;
        if (lab) {
          page.drawText(`${lab} :`, {
            x,
            y: y - META,
            size: META - 0.5,
            font: bold,
            color: MUTED,
          });
        }
        wrapLines(font, val, BODY, colW - 82).forEach((line, li) => {
          page.drawText(line, {
            x: x + 78,
            y: y - BODY - li * LINE_H,
            size: BODY,
            font,
            color: INK,
          });
        });
      });
      y -= h;
    }
    flow.consume(top - y + 4);
  }

  // Title band
  flow.ensure(22);
  {
    const page = flow.page;
    const title = 'Collection/Delivery Note';
    const h = 18;
    page.drawRectangle({
      x: MARGIN,
      y: flow.y - h,
      width: CONTENT_W,
      height: h,
      color: FILL_GREY,
      borderColor: RULE,
      borderWidth: 0.6,
    });
    page.drawText(title, {
      x: MARGIN + (CONTENT_W - measure(bold, title, 11)) / 2,
      y: flow.y - 13,
      size: 11,
      font: bold,
      color: NAVY,
    });
    flow.consume(h + 4);
  }

  // Collect From | Deliver/Release To
  const half = CONTENT_W / 2;
  const collectFrom = '';
  const deliverTo = cleanLines(src.consigneeLines).join('\n');
  flow.ensure(80);
  {
    const page = flow.page;
    const top = flow.y;
    const leftBody = ['', 'Attention      :', 'Telephone :'].join('\n');
    const rightBody = [deliverTo, '', 'Attention   :', 'Telephone :'].filter(Boolean).join('\n');
    // Use shipper as collect-from when available
    const collectBody = [
      cleanLines(src.shipperLines).join('\n') || collectFrom,
      '',
      'Attention      :',
      'Telephone :',
    ]
      .filter((l, i, a) => !(l === '' && a[i - 1] === ''))
      .join('\n');
    const hL = boxedParty(page, fonts, MARGIN, top, half, 'Collect From:', collectBody, 72);
    const hR = boxedParty(
      page,
      fonts,
      MARGIN + half,
      top,
      half,
      'Deliver/Release To:',
      rightBody,
      72,
    );
    flow.consume(Math.max(hL, hR) + 4);
  }

  // Cargo: Marks | Pkgs | Goods | Gross Weight / Cube
  const marks = t(src.marks) || 'NIL MARKS';
  const pkgs = t(src.pieces) ? `${t(src.pieces)} PACKAGES` : '';
  const goods = [t(src.commodity), t(src.freightTermsNote)].filter(Boolean).join('\n');
  const vol = volumeOf(src);
  const weightVol = [t(src.grossWeight), vol ? `Cube(Vol)\n${vol}` : '']
    .filter(Boolean)
    .join('\n');

  const headers = ['Marks & Nos', 'Pkgs', 'Goods', 'Gross Weight'];
  const shares = [0.18, 0.14, 0.48, 0.2];
  const widths = shares.map((s) => CONTENT_W * s);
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
      padX: 2.5,
      padY: 3,
      align: ['l', 'l', 'l', 'r'] as Align[],
    },
    headers,
    [{ cells: [marks, pkgs, goods, weightVol] }],
    fonts,
  );
  flow.consume(4);

  // Notes
  const noteText = [
    t(src.containerType) && t(src.containerNo)
      ? `1 X ${t(src.containerType)} - ${t(src.containerNo)}`
      : t(src.containerNo),
    t(src.remarks),
  ]
    .filter(Boolean)
    .join('  ');
  flow.ensure(28);
  {
    const page = flow.page;
    const top = flow.y;
    const lines = wrapLines(font, noteText, BODY, CONTENT_W - 52);
    const h = Math.max(24, LABEL + 4 + Math.max(lines.length, 1) * LINE_H + 4);
    page.drawRectangle({
      x: MARGIN,
      y: top - h,
      width: CONTENT_W,
      height: h,
      borderColor: RULE,
      borderWidth: 0.65,
    });
    page.drawText('Notes:', {
      x: MARGIN + 3,
      y: top - LABEL - 2,
      size: LABEL,
      font: bold,
      color: NAVY,
    });
    lines.forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN + 48,
        y: top - BODY - 4 - i * LINE_H,
        size: BODY,
        font,
        color: INK,
      });
    });
    flow.consume(h + 6);
  }

  // COLLECTED | DELIVERED package counts
  flow.ensure(28);
  {
    const page = flow.page;
    const top = flow.y;
    const w = CONTENT_W / 2;
    const h = 22;
    page.drawRectangle({
      x: MARGIN,
      y: top - h,
      width: w,
      height: h,
      borderColor: RULE,
      borderWidth: 0.6,
    });
    page.drawRectangle({
      x: MARGIN + w,
      y: top - h,
      width: w,
      height: h,
      borderColor: RULE,
      borderWidth: 0.6,
    });
    page.drawText('COLLECTED - Number of Packages:', {
      x: MARGIN + 3,
      y: top - 14,
      size: BODY,
      font: bold,
      color: INK,
    });
    page.drawText('DELIVERED - Number of Packages:', {
      x: MARGIN + w + 3,
      y: top - 14,
      size: BODY,
      font: bold,
      color: INK,
    });
    flow.consume(h + 6);
  }

  drawParagraph(flow, 'RECEIVED IN GOOD ORDER AND CONDITION', {
    font: bold,
    size: META,
    x: MARGIN,
    width: CONTENT_W,
    lineH: LINE_H,
    gap: 6,
  });

  // Signature columns
  flow.ensure(110);
  {
    const page = flow.page;
    const top = flow.y;
    const w = CONTENT_W / 2;
    const boxH = 100;
    const leftLines = [
      'COLLECTED BY:',
      '',
      'SIGNED:',
      '',
      'AUTHORISED BY:',
      '',
      'SIGNATURE:',
    ];
    const rightLines = [
      'RECEIVED BY:',
      '',
      'NAME:                         SIGNED:                   TIME/DATE:',
      '',
      'PRINT NAME:                                                            TIME/DATE:',
    ];
    page.drawRectangle({
      x: MARGIN,
      y: top - boxH,
      width: w,
      height: boxH,
      borderColor: RULE,
      borderWidth: 0.65,
    });
    page.drawRectangle({
      x: MARGIN + w,
      y: top - boxH,
      width: w,
      height: boxH,
      borderColor: RULE,
      borderWidth: 0.65,
    });
    leftLines.forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN + 4,
        y: top - 12 - i * 12,
        size: BODY,
        font: bold,
        color: INK,
      });
    });
    rightLines.forEach((line, i) => {
      const lines = wrapLines(bold, line, BODY, w - 8);
      lines.forEach((l, li) => {
        page.drawText(l, {
          x: MARGIN + w + 4,
          y: top - 12 - (i + li) * 12,
          size: BODY,
          font: bold,
          color: INK,
        });
      });
    });
    flow.consume(boxH + 6);
  }

  drawParagraph(
    flow,
    'This is a computer generated document and does not require a signature',
    {
      font,
      size: 6.5,
      x: MARGIN,
      width: CONTENT_W,
      lineH: 8,
      gap: 2,
      color: MUTED,
    },
  );
}
