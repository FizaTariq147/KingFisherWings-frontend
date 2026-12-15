import { PDFDocument, StandardFonts, type PDFPage } from 'pdf-lib';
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
  normKey,
  resolveOrgBlock,
  scrubFresa,
  wrapLines,
  type Align,
  type Fonts,
  type TableRow,
} from './catalogDynamicFaceKit';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const ISF_FILING_DOCUMENT_REPORT_FORMAT_CODE = 'ISF_FILING_DOCUMENT_REPORT_FORMAT';
/** Catalogue alias / Format-1 twin of the same ISF (10+2) pin layout. */
export const ISF_FILING_DOCUMENT_REPORT_FORMAT_1_CODE =
  'ISF_FILING_DOCUMENT_REPORT_FORMAT_1';

export type IsfFilingDocumentVariant = 'base' | 'format1';

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN = 16;
const INSET = 10;
const CONTENT_W = PAGE_W - MARGIN * 2;
const FOOTER_Y = INSET + 2;
const FOOTER_H = 14;
const FLOOR = FOOTER_Y + FOOTER_H + 6;
const BODY = 6.5;
const META = 6.5;
const HDR = 5.8;
const LINE_H = 8.2;
const LABEL = 5.8;

const DISCLAIMER =
  'By completing this form, the ISF Importer certifies that all information is accurate. This form must be received at least 3 WORKING DAYS prior to loading OR 5 WORKING DAYS FOR ITEMS 10 OR MORE. Failure to comply with this requirement may result in penalties being assessed by US CBP against the ISF Importer. A SIGNED POWER OF ATTORNEY IS REQUIRED FOR ISF FILING IF WE DO NOT HAVE ON OUR FILE.';

export function resolveIsfFilingDocumentVariant(
  code: string,
): IsfFilingDocumentVariant | null {
  const needle = code.trim().toUpperCase();
  if (!needle) return null;
  if (
    needle === ISF_FILING_DOCUMENT_REPORT_FORMAT_1_CODE ||
    needle === 'ISF_FILING_DOCUMENT_REPORT_FORMAT1'
  ) {
    return 'format1';
  }
  if (needle === ISF_FILING_DOCUMENT_REPORT_FORMAT_CODE) {
    return 'base';
  }
  return null;
}

export function isIsfFilingDocumentFamilyCode(code: string): boolean {
  return resolveIsfFilingDocumentVariant(code) !== null;
}

type DemoGrid = Array<{ k: string; v: string }>;

function demoValue(grid: DemoGrid | undefined, nk: string): string {
  for (const row of grid || []) if (normKey(row.k) === nk) return scrubFresa(row.v);
  return '';
}

function withDemo(
  data: InvoiceFormatPdfData,
  demo: InvoiceFormatUiDemo | undefined,
  variant: IsfFilingDocumentVariant,
): InvoiceFormatPdfData {
  if (data.entityBound || !demo) return data;
  const grid = demo.fieldGrid as DemoGrid | undefined;
  const demoLines = (lines?: string[]) => cleanLines(lines).filter((l) => !/fresa/i.test(l));
  const sellerDefault =
    variant === 'format1'
      ? [
          'BLUE MOON LOGISTICS FZE',
          'AL MAKTHOOM BUILDING',
          'DUBAI',
          'UNITED ARAB EMIRATES',
        ]
      : [
          'BLUE MOON LOGISTICS FZE',
          'AL MAKTHOOM BUILDING',
          'DUBAI',
          'UNITED ARAB EMIRATES',
        ];
  const buyerDefault =
    variant === 'format1'
      ? ['3WAYW LOGISTICS', '234 LOUITASTALL', 'GANDHI STREET', 'CHENNAI TAMILNADU']
      : ['3WAYW LOGISTICS', '234, LOUITASTALL', 'GANDHI STREET, HOTEL', 'CHENNAI', 'UNITED STATES OF AMERICA'];
  const seller = data.shipperLines?.length
    ? data.shipperLines
    : demoLines(demo.partyLeft?.lines).length
      ? demoLines(demo.partyLeft?.lines)
      : sellerDefault;
  const buyer = data.consigneeLines?.length
    ? data.consigneeLines
    : demoLines(demo.partyMid?.lines).length
      ? demoLines(demo.partyMid?.lines)
      : buyerDefault;
  return {
    ...data,
    shipperLines: seller,
    consigneeLines: buyer,
    notifyLines: data.notifyLines?.length ? data.notifyLines : ['SAME AS CONSIGNEE'],
    mawbNo: data.mawbNo || demoValue(grid, 'mblno') || 'CMA987654321',
    hblNo: data.hblNo || data.hawbNo || demoValue(grid, 'hblno') || 'JEA/MAA/1800044',
    vesselFlight: data.vesselFlight || 'CMA CGM ASHA',
    voyageNo: data.voyageNo || 'V032',
    pol: data.pol || data.portOfLoading || 'UNITED ARAB EMIRATES',
    pod: data.pod || data.portOfDischarge || 'CHENNAI (EX MADRAS), INDIA',
    etd: data.etd || '23-NOV-18',
    eta: data.eta || '30-NOV-18',
    containerNo: data.containerNo || 'MAEU9876543',
    pieces: data.pieces || '17',
    grossWeight: data.grossWeight || '4,500.000',
    netWeight: data.netWeight || '',
    measurement: data.measurement || '4.450 CBM',
    commodity:
      data.commodity ||
      "STC: MACHINERY PARTS FOR FACTORY ALL DESTINATION CHARGES ARE CONSIGNEE'S AC FREIGHT PREPAID\nPREPAID\nLCL",
  };
}

function partyLines(
  title: string,
  lines: string[],
  required: boolean,
): { title: string; body: string } {
  const name = lines[0] || '';
  const a1 = lines[1] || '';
  const a2 = lines[2] || '';
  const rest = lines.slice(3);
  const country =
    rest.find((l) => /united arab|uae|india|emirates|united states|usa|china/i.test(l)) ||
    rest[rest.length - 1] ||
    '';
  const cityBits = rest.filter((l) => l !== country);
  const body = [
    `Name: ${name}`,
    `Address1: ${a1}`,
    `Address2: ${a2}`,
    `City: ${cityBits.join(' ')}          State/Province:`,
    `Country: ${country}                    Postal Code:`,
  ].join('\n');
  return {
    title: required ? `${title} **REQUIRED**` : title,
    body,
  };
}

function drawPartyCell(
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
  wrapLines(bold, title, LABEL, w - 6).forEach((line, i) => {
    page.drawText(line, {
      x: x + 2,
      y: top - LABEL - 1 - i * (LABEL + 0.5),
      size: LABEL,
      font: bold,
      color: NAVY,
    });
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

/**
 * ISF Filing Document (+ Format-1) — portrait A4 Importer Security Filing
 * (10+2) Request Form matching the Fresa pin: growing Manufacturer/Seller/
 * Buyer/Ship To/Stuffing/Consolidator blocks, BL/vessel meta, wrapping cargo
 * description, SENDER / ISF IMPORTER / RECEIVER sign-off, KingFisher footer.
 * Nothing truncates or overlaps.
 */
export async function generateIsfFilingDocumentFamilyPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  const variant = resolveIsfFilingDocumentVariant(code);
  if (!variant) return null;

  const layout = getOtherReportsFormatUiLayout(ISF_FILING_DOCUMENT_REPORT_FORMAT_CODE);
  const src = withDemo(data, layout?.demo, variant);
  const org = await resolveOrgBlock(data, options);
  const t = (v: string | undefined) => safePdfText(v || '', '').trim();
  const printedBy = t(data.printedBy);
  const printedDate = formatPrintedDate(data);

  const seller = cleanLines(src.shipperLines);
  const buyer = cleanLines(src.consigneeLines);
  const shipTo = cleanLines(src.notifyLines).length
    ? cleanLines(src.notifyLines)
    : ['SAME AS CONSIGNEE'];
  const consolidator = cleanLines([
    org.company,
    ...org.address.split(/\r?\n/).slice(0, 2),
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
      drawContinuationHeader(page, org, fonts, 'ISF Filing Document', {
        pageW: PAGE_W,
        pageH: PAGE_H,
        margin: MARGIN,
        inset: INSET,
      }),
  });
  flow.begin(() => PAGE_H - INSET - 4);

  flow.ensure(22);
  {
    const page = flow.page;
    const top = flow.y;
    const leftW = CONTENT_W * 0.38;
    page.drawRectangle({
      x: MARGIN,
      y: top - 18,
      width: leftW,
      height: 18,
      borderColor: RULE,
      borderWidth: 0.6,
    });
    page.drawText("SHIPPER'S CONTRACT/REF#:", {
      x: MARGIN + 3,
      y: top - 12,
      size: META,
      font: bold,
      color: MUTED,
    });
    const title = 'Importer Security Filing (10+2) Request Form';
    page.drawText(title, {
      x: MARGIN + leftW + 4,
      y: top - 13,
      size: 10,
      font: bold,
      color: NAVY,
    });
    flow.consume(20);
  }

  const half = CONTENT_W / 2;
  const p1 = partyLines('1. Manufacturer/Supplier', seller, true);
  const p2 = partyLines('2. Seller', seller, true);
  const p3 = partyLines('3. Buyer', buyer, true);
  const p4 = partyLines('4. Ship To', shipTo, false);
  const p5 = partyLines('5. Container Stuffing Location', seller, true);
  const p6 = partyLines('6. Consolidator (Stuffer)', consolidator, true);

  flow.ensure(200);
  {
    const page = flow.page;
    const top = flow.y;
    let yL = top;
    const h1 = drawPartyCell(page, fonts, MARGIN, yL, half, p1.title, p1.body, 52);
    yL -= h1;
    const h2 = drawPartyCell(page, fonts, MARGIN, yL, half, p2.title, p2.body, 52);
    yL -= h2;
    const h3 = drawPartyCell(page, fonts, MARGIN, yL, half, p3.title, p3.body, 52);
    yL -= h3;
    const h4 = drawPartyCell(page, fonts, MARGIN, yL, half, p4.title, p4.body, 48);
    yL -= h4;

    let yR = top;
    const h5 = drawPartyCell(page, fonts, MARGIN + half, yR, half, p5.title, p5.body, 52);
    yR -= h5;
    const h6 = drawPartyCell(page, fonts, MARGIN + half, yR, half, p6.title, p6.body, 52);
    yR -= h6;

    flow.consume(Math.max(top - yL, top - yR) + 2);
  }

  const vessel = (() => {
    const v = t(src.vesselFlight);
    const voy = t(src.voyageNo);
    return v && voy && !v.includes(voy) ? `${v}/${voy}` : v || voy;
  })();
  const metaPairs: Array<[string, string]> = [
    ['7. Importer of Record Number (Federal Tax ID#)', ''],
    ['M B/L#', t(src.mawbNo)],
    ['H B/L#', t(src.hblNo || src.hawbNo)],
    ['8. Consignee Number (Federal Tax ID#)', ''],
    ['AMS#', ''],
    ['4 LTR AMS SCAC CODE', ''],
    ['VESSEL/VOY#', vessel],
    ['Port of Arrival', t(src.pod || src.portOfDischarge)],
    ['ETD', t(src.etd)],
    ['ETA', t(src.eta)],
    ['CTR#', t(src.containerNo)],
    ['DESCRIPTION', t(src.commodity).split(/\n/)[0] || ''],
    ['CTN QTY', t(src.pieces) ? '1' : ''],
    ['KGS', t(src.grossWeight)],
    ['CBM', t(src.measurement)],
  ];

  flow.ensure(70);
  {
    const page = flow.page;
    const cols = 3;
    const colW = CONTENT_W / cols;
    for (let i = 0; i < metaPairs.length; i += cols) {
      const slice = metaPairs.slice(i, i + cols);
      const cellHeights = slice.map(([lab, val]) => {
        const lw = colW - 6;
        const labLines = wrapLines(bold, lab, LABEL, lw);
        const valLines = wrapLines(font, val, BODY, lw);
        return labLines.length * (LABEL + 1) + valLines.length * LINE_H + 6;
      });
      const h = Math.max(...cellHeights, 18);
      flow.ensure(h);
      const top = flow.y;
      slice.forEach(([lab, val], ci) => {
        const x = MARGIN + ci * colW;
        page.drawRectangle({
          x,
          y: top - h,
          width: colW,
          height: h,
          borderColor: RULE,
          borderWidth: 0.5,
        });
        let yy = top - 2;
        wrapLines(bold, lab, LABEL, colW - 6).forEach((line) => {
          page.drawText(line, {
            x: x + 2,
            y: yy - LABEL,
            size: LABEL,
            font: bold,
            color: MUTED,
          });
          yy -= LABEL + 1;
        });
        wrapLines(font, val, BODY, colW - 6).forEach((line) => {
          page.drawText(line, {
            x: x + 2,
            y: yy - BODY,
            size: BODY,
            font,
            color: INK,
          });
          yy -= LINE_H;
        });
      });
      flow.consume(h);
    }
  }
  flow.consume(3);

  const origin = t(src.pol || src.portOfLoading) || '';
  const desc = t(src.commodity);
  const hsMatch = desc.match(/HS\s*CODE\s*[:.]?\s*(\d+)/i);
  const hs = hsMatch?.[1] || (variant === 'format1' ? '8890000' : '8890000');
  const headers = ['Origin', 'Description', 'HS Code', 'No. of Pcs', 'Net Weight', 'G.Weight'];
  const shares = [0.16, 0.4, 0.1, 0.1, 0.12, 0.12];
  const widths = shares.map((s) => CONTENT_W * s);
  const cargoRows: TableRow[] = [
    {
      cells: [origin, desc, hs, t(src.pieces), t(src.netWeight), t(src.grossWeight)],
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
      hdrLineH: 7.2,
      padX: 2,
      padY: 2.5,
      align: ['l', 'l', 'c', 'c', 'r', 'r'] as Align[],
    },
    headers,
    cargoRows,
    fonts,
  );
  flow.consume(4);

  flow.ensure(90);
  {
    const page = flow.page;
    const top = flow.y;
    const w = CONTENT_W / 3;
    const boxH = 82;
    const cols: Array<{ title: string; lines: string[] }> = [
      {
        title: 'SENDER:',
        lines: [
          'Completed By:',
          'Date/Time',
          'Return e-mail:                    ***REQUIRED***',
          'Signature:                        ***REQUIRED***',
        ],
      },
      {
        title: 'ISF IMPORTER',
        lines: ['Approved By (Name):', 'Date/Time Approved:', '***REQUIRED***'],
      },
      {
        title: 'RECEIVER:',
        lines: [
          'ISF Form received by:',
          'Date/Time Received:',
          'Date/Time Transmitted:',
          'Sec. Filing No.:',
        ],
      },
    ];
    cols.forEach((col, i) => {
      const x = MARGIN + i * w;
      page.drawRectangle({
        x,
        y: top - boxH,
        width: w,
        height: boxH,
        borderColor: RULE,
        borderWidth: 0.55,
      });
      page.drawText(col.title, {
        x: x + 3,
        y: top - 10,
        size: META,
        font: bold,
        color: NAVY,
      });
      col.lines.forEach((line, li) => {
        wrapLines(font, line, BODY, w - 6).forEach((l, j) => {
          page.drawText(l, {
            x: x + 3,
            y: top - 22 - (li + j) * 12,
            size: BODY,
            font,
            color: INK,
          });
        });
      });
    });
    flow.consume(boxH + 4);
  }

  drawParagraph(flow, DISCLAIMER, {
    font,
    size: 5.5,
    x: MARGIN,
    width: CONTENT_W,
    lineH: 7,
    gap: 2,
    color: MUTED,
  });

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
