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
  drawTable,
  formatPrintedDate,
  measure,
  resolveOrgBlock,
  scrubFresa,
  wrapLines,
  type Align,
  type Fonts,
  type OrgBlock,
  type TableRow,
} from './catalogDynamicFaceKit';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const FG_NOTICE_OF_DELIVERY_CODE = 'FG_NOTICE_OF_DELIVERY';
/** Catalogue-hidden Fresa RPM pin for the same layout. */
export const FG_NOTICE_OF_DELIVERY_RPM_REF_905_CODE = 'FG_NOTICE_OF_DELIVERY_RPM_REF_905';

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN = 18;
const INSET = 10;
const CONTENT_W = PAGE_W - MARGIN * 2;
const FOOTER_Y = INSET + 2;
const FOOTER_H = 14;
const FLOOR = FOOTER_Y + FOOTER_H + 6;
const BODY = 7;
const META = 7;
const HDR = 6;
const LINE_H = 9;
const LABEL = 6;

export function isFgNoticeOfDeliveryCode(code: string): boolean {
  const needle = code.trim().toUpperCase();
  return (
    needle === FG_NOTICE_OF_DELIVERY_CODE || needle === FG_NOTICE_OF_DELIVERY_RPM_REF_905_CODE
  );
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
      : demoLines(demo.partyMid?.lines),
    consigneeLines: data.consigneeLines?.length
      ? data.consigneeLines
      : demoLines(demo.partyLeft?.lines),
    notifyLines: data.notifyLines?.length
      ? data.notifyLines
      : demoLines(demo.partyLeft?.lines),
    hblNo: data.hblNo || data.hawbNo || 'PLMAAJEA00081',
    bookingNo: data.bookingNo || '',
    pol: data.pol || data.portOfLoading || 'CHENNAI (EX MADRAS), INDIA',
    placeOfDelivery:
      data.placeOfDelivery || data.pod || 'JEBEL ALI, UNITED ARAB EMIRATES',
    placeOfReceipt: data.placeOfReceipt || data.pol || 'CHENNAI (EX MADRAS), INDIA',
    containerNo: data.containerNo || 'ABCU9877666',
    sealNo: data.sealNo || 'SL345566',
    pieces: data.pieces || '125',
    grossWeight: data.grossWeight || '18,000.000 KGS',
    measurement: data.measurement || '24.000 CBM',
    marks: data.marks || 'NIL MARKS',
    commodity:
      data.commodity ||
      "STC: VALVE MATERIALS FOR MACHINERY PARTS\nFREIGHT PREPAID\nALL DESTINATION CHARGES ARE CONSIGNEE'S ACCOUNT",
    freightPayableAt: data.freightPayableAt || 'CHENNAI',
    invoiceDate: data.invoiceDate || scrubFresa(demo.invoiceDate) || '28-JAN-19',
    numberOfBls: data.numberOfBls || '0 (ZERO)',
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
  opts?: { titleSize?: number; fillTitle?: boolean },
): number {
  const { font, bold } = fonts;
  const titleSize = opts?.titleSize ?? LABEL;
  const titleH = titleSize + 4;
  const lines = wrapLines(font, body, BODY, w - 6);
  const h = Math.max(minH, titleH + Math.max(lines.length, 1) * LINE_H + 6);
  page.drawRectangle({
    x,
    y: top - h,
    width: w,
    height: h,
    borderColor: RULE,
    borderWidth: 0.65,
  });
  if (opts?.fillTitle !== false) {
    page.drawRectangle({
      x,
      y: top - titleH,
      width: w,
      height: titleH,
      color: FILL_GREY,
      borderColor: RULE,
      borderWidth: 0.45,
    });
  }
  page.drawText(title, {
    x: x + 3,
    y: top - titleSize - 1,
    size: titleSize,
    font: bold,
    color: NAVY,
  });
  lines.forEach((line, i) => {
    page.drawText(line, {
      x: x + 3,
      y: top - titleH - 3 - BODY - i * LINE_H,
      size: BODY,
      font,
      color: INK,
    });
  });
  return h;
}

/**
 * FG Notice Of Delivery (rpm_ref_905) — portrait A4: Shipper | Notice of
 * Delivery + Booking/Truck Consignment, Consignee + org chrome, Notify +
 * Apply To, Place of Receipt|Delivery, growing Marks/Packages/Weight/Meas
 * cargo table, DRAFT received block + shipper particulars / signatory.
 * Party and cargo text wrap; nothing truncates or overlaps.
 */
export async function generateFgNoticeOfDeliveryPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isFgNoticeOfDeliveryCode(code)) return null;

  const layout = getDeliveryOrderFormatUiLayout(FG_NOTICE_OF_DELIVERY_CODE);
  const src = withDemo(data, layout?.demo);
  const org = await resolveOrgBlock(data, options);
  const t = (v: string | undefined) => safePdfText(v || '', '').trim();
  const printedBy = t(data.printedBy);
  const printedDate = formatPrintedDate(data);

  const shipper = cleanLines(src.shipperLines).join('\n');
  const consignee = cleanLines(src.consigneeLines).join('\n');
  const notify = cleanLines(src.notifyLines).join('\n') || consignee;
  const hbl = t(src.hblNo || src.hawbNo);
  const booking = t(src.bookingNo);
  const receipt = t(src.placeOfReceipt) || t(src.pol || src.portOfLoading);
  const delivery = t(src.placeOfDelivery) || t(src.pod || src.portOfDischarge);
  const marksBlock = cleanLines([
    'MARKS & NUMBERS',
    t(src.marks) || 'NIL MARKS',
    '',
    t(src.containerNo) && t(src.sealNo)
      ? `${t(src.containerNo)} / ${t(src.sealNo)}`
      : t(src.containerNo),
  ]).join('\n');
  const pkgsDesc = cleanLines([
    t(src.pieces) ? `${t(src.pieces)} PACKAGES` : '',
    '',
    t(src.commodity),
    t(src.freightTermsNote),
  ]).join('\n');
  const weight = t(src.grossWeight);
  const meas = t(src.measurement);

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
      drawContinuationHeader(page, org, fonts, 'Notice of Delivery', {
        pageW: PAGE_W,
        pageH: PAGE_H,
        margin: MARGIN,
        inset: INSET,
      }),
  });

  flow.begin(() => PAGE_H - INSET - 6);

  const leftW = CONTENT_W * 0.52;
  const rightW = CONTENT_W - leftW;

  // Row 1: Shipper | Notice of Delivery + Booking / Truck Consignment
  flow.ensure(95);
  {
    const page = flow.page;
    const top = flow.y;
    const shipH = boxed(page, fonts, MARGIN, top, leftW, 'Shipper', shipper, 88);

    page.drawRectangle({
      x: MARGIN + leftW,
      y: top - shipH,
      width: rightW,
      height: shipH,
      borderColor: RULE,
      borderWidth: 0.65,
    });
    const title = 'Notice of Delivery';
    page.drawText(title, {
      x: MARGIN + leftW + (rightW - measure(bold, title, 12)) / 2,
      y: top - 16,
      size: 12,
      font: bold,
      color: NAVY,
    });
    const metaTop = top - 28;
    const halfMeta = rightW / 2;
    page.drawRectangle({
      x: MARGIN + leftW,
      y: metaTop - 14,
      width: halfMeta,
      height: 14,
      color: FILL_GREY,
      borderColor: RULE,
      borderWidth: 0.5,
    });
    page.drawRectangle({
      x: MARGIN + leftW + halfMeta,
      y: metaTop - 14,
      width: halfMeta,
      height: 14,
      color: FILL_GREY,
      borderColor: RULE,
      borderWidth: 0.5,
    });
    page.drawText('BOOKING NO.', {
      x: MARGIN + leftW + 3,
      y: metaTop - 11,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    page.drawText('Truck Consignment No.', {
      x: MARGIN + leftW + halfMeta + 3,
      y: metaTop - 11,
      size: LABEL - 0.5,
      font: bold,
      color: MUTED,
    });
    const bookingLines = wrapLines(font, booking, BODY, halfMeta - 6);
    bookingLines.forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN + leftW + 3,
        y: metaTop - 16 - BODY - i * LINE_H,
        size: BODY,
        font,
        color: INK,
      });
    });
    const truckLines = wrapLines(bold, hbl, META, halfMeta - 6);
    truckLines.forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN + leftW + halfMeta + 3,
        y: metaTop - 16 - META - i * LINE_H,
        size: META,
        font: bold,
        color: INK,
      });
    });
    flow.consume(shipH);
  }

  // Row 2: Consignee | org logo + company
  flow.ensure(100);
  {
    const page = flow.page;
    const top = flow.y;
    const consH = boxed(
      page,
      fonts,
      MARGIN,
      top,
      leftW,
      'Consignee    (if "to order" so indicate)',
      consignee,
      70,
    );
    const rightH = drawOrgApplyPanel(page, fonts, logo, org, MARGIN + leftW, top, rightW, consH, {
      mode: 'org',
    });
    flow.consume(Math.max(consH, rightH));
  }

  // Row 3: Notify | For Delivery of Goods Please Apply To
  flow.ensure(90);
  {
    const page = flow.page;
    const top = flow.y;
    const notifyH = boxed(
      page,
      fonts,
      MARGIN,
      top,
      leftW,
      'Notify Address  (Carrier not responsible for failure to notify)',
      notify,
      64,
    );
    const applyBody = cleanLines([
      org.company,
      ...org.address.split(/\r?\n/),
      [org.phone ? `TEL: ${org.phone}` : '', org.email ? `EMAIL: ${org.email}` : '']
        .filter(Boolean)
        .join(' '),
    ]).join('\n');
    const applyH = boxed(
      page,
      fonts,
      MARGIN + leftW,
      top,
      rightW,
      'For Delivery of Goods Please Apply To :',
      applyBody,
      notifyH,
    );
    flow.consume(Math.max(notifyH, applyH));
  }

  // Place of Receipt | Place of Delivery
  flow.ensure(36);
  {
    const page = flow.page;
    const top = flow.y;
    const half = CONTENT_W / 2;
    const hL = boxed(page, fonts, MARGIN, top, half, 'Place of Receipt', receipt, 30);
    const hR = boxed(page, fonts, MARGIN + half, top, half, 'Place of Delivery', delivery, 30);
    flow.consume(Math.max(hL, hR) + 2);
  }

  // Cargo table
  const headers = [
    'Marks and Numbers, Container No.',
    'Number and Kinds of Packages, Description of Goods',
    'Gross Weight\n(kg)',
    'Measurement\n(cbm)',
  ];
  const shares = [0.26, 0.44, 0.15, 0.15];
  const widths = shares.map((s) => CONTENT_W * s);
  const cargoRows: TableRow[] = [
    { cells: [marksBlock, pkgsDesc, weight, meas] },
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
      align: ['l', 'l', 'r', 'r'] as Align[],
    },
    headers,
    cargoRows,
    fonts,
  );
  flow.consume(4);

  // Bottom: DRAFT received | particulars / signatory
  flow.ensure(140);
  {
    const page = flow.page;
    const top = flow.y;
    const half = CONTENT_W / 2;
    const boxH = 128;

    page.drawRectangle({
      x: MARGIN,
      y: top - boxH,
      width: half,
      height: boxH,
      borderColor: RULE,
      borderWidth: 0.65,
    });
    page.drawRectangle({
      x: MARGIN + half,
      y: top - boxH,
      width: half,
      height: boxH,
      borderColor: RULE,
      borderWidth: 0.65,
    });

    page.drawText('DRAFT', {
      x: MARGIN + 4,
      y: top - 12,
      size: 10,
      font: bold,
      color: NAVY,
    });
    const leftFields = [
      'RECEIVED BY                     :',
      'NAME                            :',
      'DESIGNATION                    :',
      'TEL.NOS./ MOB. NOS              :',
      'PLACE                           :',
      'DATE                            :',
    ];
    leftFields.forEach((lab, i) => {
      page.drawText(lab, {
        x: MARGIN + 4,
        y: top - 28 - i * 14,
        size: BODY,
        font,
        color: INK,
      });
    });

    page.drawText('PARTICULARS OF GOODS AS DECLARED BY SHIPPER', {
      x: MARGIN + half + 3,
      y: top - 11,
      size: LABEL,
      font: bold,
      color: NAVY,
    });
    const rightTop = [
      'DRIVER NAME          :',
      'TRUCK NOS            :',
      'MOBILE NOS           :',
    ];
    rightTop.forEach((lab, i) => {
      page.drawText(lab, {
        x: MARGIN + half + 4,
        y: top - 26 - i * 12,
        size: BODY,
        font,
        color: INK,
      });
    });

    const payable = t(src.freightPayableAt);
    const issuePlace = receipt || t(src.pol);
    const issueDate = t(src.invoiceDate);
    const bls = t(src.numberOfBls) || '0 (ZERO)';

    page.drawText('Freight Payable at', {
      x: MARGIN + half + 4,
      y: top - 68,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    page.drawText('Place and Date of issue', {
      x: MARGIN + half + half * 0.45,
      y: top - 68,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    wrapLines(font, payable, BODY, half * 0.42).forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN + half + 4,
        y: top - 68 - BODY - 2 - i * LINE_H,
        size: BODY,
        font,
        color: INK,
      });
    });
    wrapLines(font, `${issuePlace}   ${issueDate}`.trim(), BODY, half * 0.5).forEach(
      (line, i) => {
        page.drawText(line, {
          x: MARGIN + half + half * 0.45,
          y: top - 68 - BODY - 2 - i * LINE_H,
          size: BODY,
          font,
          color: INK,
        });
      },
    );

    page.drawText("Number of Original B/L's", {
      x: MARGIN + half + 4,
      y: top - 96,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    page.drawText('Signed on Behalf of the Carrier', {
      x: MARGIN + half + half * 0.45,
      y: top - 96,
      size: LABEL - 0.5,
      font: bold,
      color: MUTED,
    });
    page.drawText(bls, {
      x: MARGIN + half + 4,
      y: top - 96 - BODY - 2,
      size: BODY,
      font,
      color: INK,
    });
    page.drawText('By :', {
      x: MARGIN + half + half * 0.45,
      y: top - 96 - BODY - 2,
      size: BODY,
      font,
      color: INK,
    });
    page.drawText('Authorise Signatory', {
      x: MARGIN + half + half * 0.45,
      y: top - boxH + 8,
      size: BODY,
      font: bold,
      color: MUTED,
    });

    flow.consume(boxH + 2);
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

function drawOrgApplyPanel(
  page: PDFPage,
  fonts: Fonts,
  logo: Awaited<ReturnType<typeof embedOrganizationPdfLogo>>,
  org: OrgBlock,
  x: number,
  top: number,
  w: number,
  minH: number,
  _opts: { mode: 'org' },
): number {
  const { font, bold } = fonts;
  const companyLines = wrapLines(bold, org.company, 9, w - 10);
  const addrLines = wrapLines(font, org.address, BODY, w - 10);
  const contact = [org.phone ? `Phone : ${org.phone}` : '', org.email ? `Email : ${org.email}` : '']
    .filter(Boolean)
    .join('  ');
  const contactLines = wrapLines(font, contact, BODY - 0.5, w - 10);
  const logoH = logo.image ? Math.min(logo.height, 34) : 0;
  const logoW = logo.image && logo.height ? (logo.width * logoH) / logo.height : 0;
  const textH =
    logoH +
    6 +
    companyLines.length * 11 +
    addrLines.length * LINE_H +
    contactLines.length * LINE_H +
    10;
  const h = Math.max(minH, textH);
  page.drawRectangle({
    x,
    y: top - h,
    width: w,
    height: h,
    borderColor: RULE,
    borderWidth: 0.65,
  });
  let y = top - 6;
  if (logo.image && logoW > 0) {
    page.drawImage(logo.image, {
      x: x + (w - logoW) / 2,
      y: y - logoH,
      width: logoW,
      height: logoH,
    });
    y -= logoH + 4;
  }
  companyLines.forEach((line) => {
    page.drawText(line, {
      x: x + (w - measure(bold, line, 9)) / 2,
      y: y - 9,
      size: 9,
      font: bold,
      color: NAVY,
    });
    y -= 11;
  });
  addrLines.forEach((line) => {
    page.drawText(line, {
      x: x + (w - measure(font, line, BODY)) / 2,
      y: y - BODY,
      size: BODY,
      font,
      color: INK,
    });
    y -= LINE_H;
  });
  contactLines.forEach((line) => {
    page.drawText(line, {
      x: x + (w - measure(font, line, BODY - 0.5)) / 2,
      y: y - (BODY - 0.5),
      size: BODY - 0.5,
      font,
      color: MUTED,
    });
    y -= LINE_H;
  });
  return h;
}
