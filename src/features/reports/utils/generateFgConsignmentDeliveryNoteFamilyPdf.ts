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

export const FG_CONSIGNMENT_DELIVERY_NOTE_CODE = 'FG_CONSIGNMENT_DELIVERY_NOTE';
export const FG_CONSIGNMENT_DELIVERY_NOTE_FORMAT_1_CODE = 'FG_CONSIGNMENT_DELIVERY_NOTE_FORMAT_1';
export const FG_CONSIGNMENT_DELIVERY_NOTE_RPM_REF_1379_CODE =
  'FG_CONSIGNMENT_DELIVERY_NOTE_RPM_REF_1379';
export const FG_CONSIGNMENT_DELIVERY_NOTE_FORMAT1_RPM_REF_1445_CODE =
  'FG_CONSIGNMENT_DELIVERY_NOTE_FORMAT1_RPM_REF_1445';

export type FgConsignmentDeliveryNoteVariant = 'base' | 'format1';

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
const HDR = 6;
const LINE_H = 9;
const LABEL = 6.2;

const CLAUSES = [
  '1. The Company is not a common carrier and will accept goods for carriage only on these conditions and in so far as facilities are available.',
  '2. All goods delivered to the Company or its agents for carriage are held subject to a general lien and right of detention for money due whether for carriage of such goods or any other charges payable by the same Consignor.',
  '3. The Company may refuse to carry any consignment of an offensive, dangerous, inflammable or explosive nature or goods subject to customs restriction.',
  '4. Transit shall be deemed to end at the end of one clear day after arrival of the goods at the Company\'s or Agent\'s office nearest the consignee address. The Company does not undertake to notify the consignee.',
  '5. Goods are carried "AT OWNERS RISK" and The Company will not be held liable for any damage or loss whatsoever. Consignee is to assure goods are duly insured.',
  '6. Weight of containerised cargo must be within the limits of 22.0 tons gross for 20FT, 27.0 tons gross for 40FT and 28.0 tons for break bulk cargo.',
  '7. Offloading & Loading Time: 48 hours detention-free time for loading and offloading after arrival, thereafter standing-time charges apply.',
  '8. Borders: 72 hours detention-free time for clearance after which standing time charges per day will be applicable.',
  '9. Wide / Abnormal / Special Permit: 48 hours detention-free time from truck loading, thereafter standing-time charges apply.',
  '10. Return of Empty Containers: if dropped-off and not de-stuffed within 24 hours of arrival, client returns empty container at client cost.',
  '11. Force Majeure; climate & access allowing to site / destination. Standing time parameters apply when Force Majeure causes delays.',
  '12. Where undeclared General, Hazardous or Dangerous Goods result in detention, the Client settles all fees, fines, permits and truck detention.',
] as const;

const ACK =
  'We, the Consignee or Offloading Party, hereby acknowledge the Receipt in full for the goods per above details and certify that goods have arrived in good order and conditions. We also accept any charges that may arise by the owner of the container due to damages registered due to the cargo within or during offloading of the same.';

export function resolveFgConsignmentDeliveryNoteVariant(
  code: string,
): FgConsignmentDeliveryNoteVariant | null {
  const needle = code.trim().toUpperCase();
  if (!needle) return null;
  if (
    needle === FG_CONSIGNMENT_DELIVERY_NOTE_FORMAT_1_CODE ||
    needle === FG_CONSIGNMENT_DELIVERY_NOTE_FORMAT1_RPM_REF_1445_CODE ||
    needle === 'FG_CONSIGNMENT_DELIVERY_NOTE_FORMAT1'
  ) {
    return 'format1';
  }
  if (
    needle === FG_CONSIGNMENT_DELIVERY_NOTE_CODE ||
    needle === FG_CONSIGNMENT_DELIVERY_NOTE_RPM_REF_1379_CODE
  ) {
    return 'base';
  }
  return null;
}

export function isFgConsignmentDeliveryNoteFamilyCode(code: string): boolean {
  return resolveFgConsignmentDeliveryNoteVariant(code) !== null;
}

function withDemo(
  data: InvoiceFormatPdfData,
  demo: InvoiceFormatUiDemo | undefined,
): InvoiceFormatPdfData {
  if (data.entityBound || !demo) return data;
  const demoLines = (lines?: string[]) => cleanLines(lines).filter((l) => !/fresa/i.test(l));
  return {
    ...data,
    shipperLines: data.shipperLines?.length ? data.shipperLines : demoLines(demo.partyMid?.lines),
    consigneeLines: data.consigneeLines?.length
      ? data.consigneeLines
      : demoLines(demo.partyLeft?.lines),
    notifyLines: data.notifyLines?.length ? data.notifyLines : demoLines(demo.partyLeft?.lines),
    hblNo: data.hblNo || data.hawbNo || 'PLMAAJEA00081',
    shipmentNumber: data.shipmentNumber || scrubFresa(demo.invoiceNo) || 'B/EXP/19/0254',
    jobNumber: data.jobNumber || 'CEXP190150',
    billToName: data.billToName || demoLines(demo.partyMid?.lines)[0] || '',
    pol: data.pol || data.portOfLoading || 'CHENNAI (EX MADRAS), INDIA',
    placeOfDelivery: data.placeOfDelivery || data.pod || 'JEBEL ALI, UNITED ARAB EMIRATES',
    containerNo: data.containerNo || 'ABCU9877666',
    containerType: data.containerType || "20' DC",
    sealNo: data.sealNo || 'SL345566',
    pieces: data.pieces || '125',
    grossWeight: data.grossWeight || '18,000.000',
    commodity:
      data.commodity ||
      "STC: VALVE MATERIALS FOR MACHINERY PARTS\nFREIGHT PREPAID\nALL DESTINATION CHARGES ARE CONSIGNEE'S ACCOUNT",
  };
}

function boxed(
  page: PDFPage,
  fonts: Fonts,
  x: number,
  top: number,
  w: number,
  label: string,
  body: string,
  minH = 36,
): number {
  const { font, bold } = fonts;
  const padX = 3;
  const labelH = LABEL + 3;
  const lines = wrapLines(font, body, BODY, w - padX * 2);
  const h = Math.max(minH, labelH + Math.max(lines.length, 1) * LINE_H + 6);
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
    color: FILL_GREY,
    borderColor: RULE,
    borderWidth: 0.5,
  });
  page.drawText(label, { x: x + padX, y: top - LABEL - 1, size: LABEL, font: bold, color: NAVY });
  lines.forEach((line, i) => {
    page.drawText(line, {
      x: x + padX,
      y: top - labelH - 3 - BODY - i * LINE_H,
      size: BODY,
      font,
      color: INK,
    });
  });
  return h;
}

function metaCell(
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
  page.drawText(label, { x: x + 2, y: top - LABEL - 1, size: LABEL - 0.5, font: bold, color: MUTED });
  wrapLines(font, value, BODY, w - 5)
    .slice(0, Math.max(1, Math.floor((h - LABEL - 5) / LINE_H)))
    .forEach((line, i) => {
      page.drawText(line, {
        x: x + 2,
        y: top - LABEL - 4 - BODY - i * LINE_H,
        size: BODY,
        font,
        color: INK,
      });
    });
}

function marksText(src: InvoiceFormatPdfData): string {
  const t = (v: string | undefined) => safePdfText(v || '', '').trim();
  const lines: string[] = [];
  if (t(src.containerNo)) lines.push(t(src.containerNo));
  if (t(src.sealNo)) lines.push(`Seal :${t(src.sealNo)}`);
  return lines.join('\n') || 'N/M';
}

function packagesText(src: InvoiceFormatPdfData): string {
  const t = (v: string | undefined) => safePdfText(v || '', '').trim();
  const type = t(src.containerType);
  if (type) return type.startsWith('1x') ? type : `1x${type}`;
  return t(src.pieces) ? `${t(src.pieces)} PKGS` : '';
}

function descriptionText(src: InvoiceFormatPdfData): string {
  const t = (v: string | undefined) => safePdfText(v || '', '').trim();
  return [t(src.commodity), t(src.freightTermsNote), t(src.remarks)].filter(Boolean).join('\n');
}

/**
 * FG Consignment Delivery Note (+ Format-1) — portrait A4 matching pins
 * rpm_ref_1379 / 1445: SHIPPER | title/waybill meta, CONSIGNEE + border agent,
 * transport meta grid, growing cargo table, ADDITIONAL CLAUSES, acknowledgement,
 * KingFisher footer. Party/cargo/clause text wraps; nothing truncates.
 */
export async function generateFgConsignmentDeliveryNoteFamilyPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  const variant = resolveFgConsignmentDeliveryNoteVariant(code);
  if (!variant) return null;

  const layoutCode =
    variant === 'format1'
      ? FG_CONSIGNMENT_DELIVERY_NOTE_FORMAT_1_CODE
      : FG_CONSIGNMENT_DELIVERY_NOTE_CODE;
  const layout = getDeliveryOrderFormatUiLayout(layoutCode);
  const src = withDemo(data, layout?.demo);
  const org = await resolveOrgBlock(data, options);
  const t = (v: string | undefined) => safePdfText(v || '', '').trim();
  const printedBy = t(data.printedBy);
  const printedDate = formatPrintedDate(data);

  const shipper = cleanLines(src.shipperLines).join('\n');
  const consignee = cleanLines(src.consigneeLines).join('\n');
  const notify = cleanLines(src.notifyLines).join('\n') || consignee;
  const hbl = t(src.hblNo || src.hawbNo);
  const shipment = t(src.shipmentNumber);
  const job = t(src.jobNumber);
  const client = t(src.billToName) || cleanLines(src.shipperLines)[0] || '';
  const pol = t(src.pol || src.portOfLoading);
  const delivery = t(src.placeOfDelivery) || t(src.pod || src.portOfDischarge);
  const noteNo = variant === 'format1' ? `${shipment || 'NOTE'} - 1` : '-1';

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
      drawContinuationHeader(page, org, fonts, 'CONSIGNMENT / DELIVERY NOTE', {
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
      logoMaxH: 36,
    }),
  );

  // Top: SHIPPER | title / waybill stack
  const leftW = CONTENT_W * 0.55;
  const rightW = CONTENT_W - leftW;
  flow.ensure(90);
  {
    const page = flow.page;
    const top = flow.y;
    const shipH = boxed(page, fonts, MARGIN, top, leftW, 'SHIPPER', shipper, 70);

    page.drawRectangle({
      x: MARGIN + leftW,
      y: top - shipH,
      width: rightW,
      height: shipH,
      borderColor: RULE,
      borderWidth: 0.7,
    });
    let ry = top - 8;
    page.drawText('DELIVERY NOTE NUMBER', {
      x: MARGIN + leftW + 4,
      y: ry - LABEL,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    ry -= LABEL + 2;
    wrapLines(bold, noteNo, META, rightW - 8).forEach((line) => {
      page.drawText(line, {
        x: MARGIN + leftW + 4,
        y: ry - META,
        size: META,
        font: bold,
        color: INK,
      });
      ry -= LINE_H;
    });
    ry -= 4;
    const titleLines = wrapLines(bold, 'CONSIGNMENT / DELIVERY NOTE', 10, rightW - 8);
    titleLines.forEach((line) => {
      page.drawText(line, {
        x: MARGIN + leftW + (rightW - measure(bold, line, 10)) / 2,
        y: ry - 10,
        size: 10,
        font: bold,
        color: NAVY,
      });
      ry -= 12;
    });
    ry -= 4;
    if (variant === 'base') {
      page.drawText('WAYBILL NUMBER', {
        x: MARGIN + leftW + 4,
        y: ry - LABEL,
        size: LABEL,
        font: bold,
        color: MUTED,
      });
      ry -= LABEL + 2;
      wrapLines(bold, hbl, META, rightW - 8).forEach((line) => {
        page.drawText(line, {
          x: MARGIN + leftW + 4,
          y: ry - META,
          size: META,
          font: bold,
          color: INK,
        });
        ry -= LINE_H;
      });
    } else {
      const metaBits: Array<[string, string]> = [
        ['BILL OF LADING', hbl],
        ['LOADED DATE', t(src.invoiceDate)],
        ['CLIENT REF NO', t(src.referenceNo)],
        ['JOB FILE NUMBER', job],
      ];
      for (const [lab, val] of metaBits) {
        page.drawText(lab, {
          x: MARGIN + leftW + 4,
          y: ry - LABEL,
          size: LABEL - 0.5,
          font: bold,
          color: MUTED,
        });
        ry -= LABEL + 1;
        const lines = wrapLines(font, val, BODY, rightW - 8);
        (lines.length ? lines : ['']).forEach((line) => {
          page.drawText(line, {
            x: MARGIN + leftW + 4,
            y: ry - BODY,
            size: BODY,
            font,
            color: INK,
          });
          ry -= LINE_H - 1;
        });
        ry -= 2;
      }
    }
    flow.consume(shipH);
  }

  // Consignee + border agent | org
  flow.ensure(100);
  {
    const page = flow.page;
    const top = flow.y;
    const borderNote =
      'CONSIGNEE FINAL BORDER AGENT, Carrier not to be responsible for failure to notify';
    const leftBody = [consignee, '', borderNote, notify].filter(Boolean).join('\n');
    const leftH = boxed(page, fonts, MARGIN, top, leftW, 'CONSIGNEE', leftBody, 80);
    const orgBody = cleanLines([
      org.company,
      ...org.address.split(/\r?\n/),
      org.phone ? `TEL: ${org.phone}` : '',
      t(src.vatNo) ? `VRN No.   ${t(src.vatNo)}` : '',
      t(src.tinNo) ? `TIN No.   ${t(src.tinNo)}` : '',
    ]).join('\n');
    const rightH = boxed(page, fonts, MARGIN + leftW, top, rightW, 'EXPORT REFERENCES', orgBody, leftH);
    flow.consume(Math.max(leftH, rightH));
  }

  // Transport meta grids
  const row1: Array<[string, string]> = [
    ['TRANSPORTER NAME', ''],
    ['CLIENT', client],
    ['EMPTY CONTAINER DROP OFF', ''],
    ['TYPE OF TRUCK', ''],
  ];
  const row2: Array<[string, string]> = [
    ['TRUCK', ''],
    ['TRAILER', ''],
    ['DRIVER NAME / PASSPORT', ''],
    ['PLACE OF LOADING', pol],
    ['FINAL PLACE OF DELIVERY', delivery],
  ];
  for (const row of [row1, row2]) {
    const cellW = CONTENT_W / row.length;
    const maxLines = Math.max(
      ...row.map(([, v]) => Math.max(1, wrapLines(font, v, BODY, cellW - 6).length)),
    );
    const h = LABEL + 4 + maxLines * LINE_H + 4;
    flow.ensure(h);
    row.forEach(([lab, val], i) => {
      metaCell(flow.page, fonts, MARGIN + i * cellW, flow.y, cellW, h, lab, val);
    });
    flow.consume(h);
  }

  // Cargo table
  const headers = [
    'MARKS AND NOS\nPACKAGING AND SEALS',
    'NO AND KIND\nOF PACKAGES',
    "DESCRIPTION OF PACKAGES AND GOODS AS STATED BY\nSHIPPER SHIPPER'S LOAD STOW AND COUNT SAID TO CONTAIN",
    'GROSS WEIGHT\nCARGO',
    'DESTINATION',
  ];
  const shares = [0.18, 0.12, 0.4, 0.15, 0.15];
  const widths = shares.map((s) => CONTENT_W * s);
  const cargoRows: TableRow[] = [
    {
      cells: [
        marksText(src),
        packagesText(src),
        descriptionText(src),
        t(src.grossWeight),
        delivery,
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
      hdrLineH: 7.5,
      padX: 2.5,
      padY: 3,
      align: ['l', 'l', 'l', 'r', 'l'] as Align[],
    },
    headers,
    cargoRows,
    fonts,
  );
  flow.consume(6);

  drawParagraph(flow, 'ADDITIONAL CLAUSES', {
    font: bold,
    size: META,
    x: MARGIN,
    width: CONTENT_W,
    lineH: LINE_H,
    gap: 4,
  });
  const clauseLimit = variant === 'format1' ? 9 : 12;
  for (const clause of CLAUSES.slice(0, clauseLimit)) {
    drawParagraph(flow, clause, {
      font,
      size: 6.2,
      x: MARGIN,
      width: CONTENT_W,
      lineH: 8,
      gap: 2,
    });
  }
  flow.consume(6);

  drawParagraph(flow, 'ACKNOWLEDGEMENT OF GOODS RECEIVED', {
    font: bold,
    size: META,
    x: MARGIN,
    width: CONTENT_W,
    lineH: LINE_H,
    gap: 3,
  });
  drawParagraph(flow, ACK, {
    font,
    size: BODY,
    x: MARGIN,
    width: CONTENT_W,
    lineH: LINE_H,
    gap: 6,
  });

  if (variant === 'base') {
    drawParagraph(flow, 'DOCUMENT DISBURSEMENT', {
      font: bold,
      size: HDR,
      x: MARGIN,
      width: CONTENT_W,
      lineH: 8,
      gap: 3,
    });
    drawParagraph(
      flow,
      'WHITE COPY - DRIVER          YELLOW COPY - CONSIGNEE          PINK COPY - ACCOUNTS',
      { font, size: BODY, x: MARGIN, width: CONTENT_W, lineH: LINE_H, gap: 4 },
    );
  } else {
    flow.ensure(70);
    const half = CONTENT_W / 2;
    const page = flow.page;
    const top = flow.y;
    const boxH = 58;
    page.drawRectangle({
      x: MARGIN,
      y: top - boxH,
      width: half,
      height: boxH,
      borderColor: RULE,
      borderWidth: 0.7,
    });
    page.drawRectangle({
      x: MARGIN + half,
      y: top - boxH,
      width: half,
      height: boxH,
      borderColor: RULE,
      borderWidth: 0.7,
    });
    page.drawText('Take in charge by the Carrier', {
      x: MARGIN + 3,
      y: top - LABEL - 1,
      size: LABEL,
      font: bold,
      color: NAVY,
    });
    page.drawText('Delivery at consignee', {
      x: MARGIN + half + 3,
      y: top - LABEL - 1,
      size: LABEL,
      font: bold,
      color: NAVY,
    });
    const sig =
      'We the undersigned have received the above goods in good condition\nDate    Time    Name    Signature';
    wrapLines(font, sig, 6, half - 8).forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN + 3,
        y: top - LABEL - 6 - BODY - i * 8,
        size: 6,
        font,
        color: INK,
      });
      page.drawText(line, {
        x: MARGIN + half + 3,
        y: top - LABEL - 6 - BODY - i * 8,
        size: 6,
        font,
        color: INK,
      });
    });
    flow.consume(boxH + 4);
    drawParagraph(flow, `PLACE AND DATE OF ISSUE:  ${printedDate}`, {
      font: bold,
      size: BODY,
      x: MARGIN,
      width: CONTENT_W,
      lineH: LINE_H,
      gap: 2,
    });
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
