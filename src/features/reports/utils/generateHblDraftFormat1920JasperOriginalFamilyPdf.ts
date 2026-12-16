import { PDFDocument, StandardFonts, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import type { EmbeddedPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import {
  HBL_DRAFT_FORMAT_19_CODE,
  isHblDraftFormat19Code,
} from '../templates/official/hblDraftFormat19/hblDraftFormat19.types';
import {
  HBL_DRAFT_FORMAT_20_CODE,
  isHblDraftFormat20Code,
} from '../templates/official/hblDraftFormat20/hblDraftFormat20.types';
import {
  HBL_DRAFT_FORMAT_JASPER_CODE,
  isHblDraftFormatJasperDedicatedCode,
} from '../templates/official/hblDraftFormatJasper/hblDraftFormatJasper.types';
import {
  HBL_DRAFT_FORMAT_33_CODE,
  isHblDraftFormat33Code,
} from '../templates/official/hblDraftFormat33/hblDraftFormat33.types';
import {
  FG_HBL_ORIGINAL_FORMAT_87_CODE,
  isFgHblOriginalFormat87Code,
} from '../templates/official/fgHblOriginalFormat87/fgHblOriginalFormat87.types';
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
  wrapLines,
  type Align,
  type Fonts,
  type OrgBlock,
} from './catalogDynamicFaceKit';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export type HblDraft1920JasperOriginalVariant = '19' | '20' | 'jasper' | '33' | '87';

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN = 16;
const INSET = 10;
const CONTENT_W = PAGE_W - MARGIN * 2;
const FOOTER_Y = INSET + 3;
const FOOTER_H = 14;
const FLOOR = FOOTER_Y + FOOTER_H + 6;
const BODY = 7;
const META = 6.5;
const HDR = 5.5;
const LINE_H = 9;
const LABEL = 6.2;

const RECEIVED_19 =
  'RECEIVED by the CARRIER the Goods as specified above in apparent good order and condition unless otherwise stated, to be transported to such place as agreed, authorised or permitted herein and subject to all the terms and conditions appearing on the front and reverse of this Bill of Lading to which the Merchant agrees by accepting this Bill of Lading, any local privileges and customs notwithstanding.\n\nThe particulars given above as stated by the shipper and the weight, measure, quantity, condition, contents and value of the Goods are unknown to the Carrier.\n\nIn WITNESS whereof one (1) original Bill of Lading have been signed if not otherwise stated below, the same being accomplished the other(s), if any, to be void. one (1) original Bill of Lading must be surrendered duly endorsed in exchange for the Goods or delivery order.';

const JURISDICTION_UAE =
  'JURISDICTION AND LAW CLAUSE\nThe Contract evidenced by or contained in this BILL OF LADING is governed by the law of UAE and any claim or dispute arising hereunder or in connection herewith shall be determined by the court in UAE and no other Court.';

const RECEVEID_20 =
  'RECEVEID by the Carrier the Goods as specified above in apparent good order and condition unless otherwise stated, to be transported to such place as agreed, au-thorised or permitted herein and subject to all the terms and conditions appearing on the front and reverse of this Bill of Lading to which the Merchant agrees by accepting this Bill of Lading, any local privileges and customs notwithstanding.\n\nThe particulars given above as stated by the shipper and the weight, measure, quantity, condition, contents and value of the Goods are unknown to the carrier. In WITNESS whereof one (1) original Bill of Lading has been signed if not otherwise stated below, the same being accomplished the other(s), if any, to be void. One (1) original Bill of Lading must be surrendered duly endorsed in exchange for the Goods or delivery order.';

const DEST_CHARGES_20 =
  "All Destination Charges Including Applicable Surcharges If Any, Payable by Consignee as per Line's Tariff. Container Cleaning Charges And/Or Repair Charges for Container Damages, If Any, Caused by cargo Mishandling or for any reason whatsoever, shall be on consignee account as per line's tariff.\n\nEmpty container to be returned to line's nominated depot at consignee' risk and cost. Container Security Deposit payable as per Line' Tariff at POD / Destination. Freight Prepaid shipments will be released to consignee subject to realization of freight";

const CARRIAGE_SEA_20 =
  'The term "carriage by sea" by definition being the transport of goods, merchandise or their packing inclusive of containers and/or goods of any type between one port and another port, the carrier is not and shall not be responsible for:\na) Any damage occasioned to the goods arising out of or in relation to the loading and unloading of containers and/or goods on or off the vessel; and/or\nb) Any damage to containers and/or goods before the loading and after the unloading of the said containers and /or goods from the vessel.\nc) Any damage caused to containers and/or goods on board the vessel by other containers in the course of loading or unloading of those other containers and/or goods on board the vessel by stevedores. And/or\nd) Any damage caused to containers and/or goods prior to the loading and subsequent to the unloading of other containers and/or goods arising out of the vessel\'s ancillary equipment (or any part thereof) coming into contact with the said containers and/or goods lying on the quayside should the said containers and/or goods to be stacked one on top of the other or improperly arranged on the quayside.\ne) No Warranties or Guarantees for the Cargo moved to/from Countries under UN/UK/USA/EU sanctions is in force.';

const RECEIVED_JASPER =
  'RECEIVED by the Carrier the Goods as specified above in appearent good order and condition unless otherwise stated, to be transported to such place as agreed, authorised or permitted herein and subject to all the terms and conditions appearing on the fornt and reverse of the Bill of Lading to which the Merchant agrees by accepting this Bills of Lading, any local privileges and customs notwithstanding.\nThe particulars given above as stated by the shipper and the weight, measure, quantity, condition, contents and value of the Goods are unknown to the Carrier\nIn WITNESS whenreof one (1) original Bill of Lading has been signed if not otherwise stated above, the same being accomplished the other(s). If any, to be void, it required by the Carrier one (1) original Bill of Lading must be surrendered duty andorsed in exchange fo the Goods or delivery order.';

export function resolveHblDraft1920JasperOriginalVariant(
  code: string,
): HblDraft1920JasperOriginalVariant | null {
  if (isHblDraftFormat19Code(code)) return '19';
  if (isHblDraftFormat20Code(code)) return '20';
  if (isHblDraftFormatJasperDedicatedCode(code)) return 'jasper';
  if (isHblDraftFormat33Code(code)) return '33';
  if (isFgHblOriginalFormat87Code(code)) return '87';
  return null;
}

export function isHblDraft1920JasperOriginalFamilyCode(code: string): boolean {
  return resolveHblDraft1920JasperOriginalVariant(code) !== null;
}

function t(v: string | undefined): string {
  return safePdfText(v || '', '').trim();
}

function withUnit(value: string, unit: string): string {
  const v = t(value);
  if (!v) return '';
  return new RegExp(unit, 'i').test(v) ? v : `${v} ${unit}`;
}

function normalizeFreight(raw: string): string {
  const freightRaw = t(raw);
  if (!freightRaw) return '';
  if (/freight/i.test(freightRaw)) return freightRaw.toUpperCase();
  return `FREIGHT ${freightRaw.toUpperCase()}`;
}

function vesselParts(src: InvoiceFormatPdfData): { vessel: string; voy: string; combined: string } {
  const voy = t(src.voyageNo);
  const v = t(src.vesselFlight || src.carrier);
  if (voy) {
    const vessel = v.replace(/\s*\/\s*[^/]+$/, '').trim() || v;
    return { vessel, voy, combined: vessel && voy ? `${vessel}/${voy}` : vessel || voy };
  }
  const m = v.match(/^(.*?)\s*\/\s*([^/]+)$/);
  return m
    ? { vessel: m[1]!.trim(), voy: m[2]!.trim(), combined: v }
    : { vessel: v, voy: '', combined: v };
}

function withPreviewSample(data: InvoiceFormatPdfData): InvoiceFormatPdfData {
  if (data.entityBound) return data;
  return {
    ...data,
    shipperLines: data.shipperLines?.length
      ? data.shipperLines
      : ['Sample Consignor LLC', 'Chennai Road 12', 'Chennai, India'],
    consigneeLines: data.consigneeLines?.length
      ? data.consigneeLines
      : ['Sample Consignee LLC', 'Jebel Ali Free Zone', 'Dubai, UAE'],
    notifyLines: data.notifyLines?.length
      ? data.notifyLines
      : ['Sample Notify LLC', 'Jebel Ali, UAE'],
    hblNo: data.hblNo || data.hawbNo || 'HBL-SAMPLE-1920',
    referenceNo: data.referenceNo || 'BK-SAMPLE-1920',
    jobNumber: data.jobNumber || 'JOB-SAMPLE-1920',
    vesselFlight: data.vesselFlight || 'CMA CGM / 9887',
    voyageNo: data.voyageNo || '9887',
    carrier: data.carrier || 'CMA CGM',
    placeOfReceipt: data.placeOfReceipt || 'CHENNAI (EX MADRAS), INDIA',
    pol: data.pol || data.portOfLoading || 'CHENNAI (EX MADRAS), INDIA',
    pod: data.pod || data.portOfDischarge || 'JEBEL ALI, UNITED ARAB EMIRATES',
    placeOfDelivery: data.placeOfDelivery || 'JEBEL ALI, UNITED ARAB EMIRATES',
    numberOfBls: data.numberOfBls || '1(ONE)',
    freightTermsNote: data.freightTermsNote || 'PREPAID',
    pieces: data.pieces || '125',
    grossWeight: data.grossWeight || '18,000.000',
    netWeight: data.netWeight || '17,000.000',
    measurement: data.measurement || '24.000',
    containerNo: data.containerNo || 'MSKU0000001',
    containerType: data.containerType || "20' DC",
    sealNo: data.sealNo || 'SL000001',
    commodity:
      data.commodity ||
      "STC: VALVE MATERIALS FOR MACHINERY PARTS FREIGHT PREPAID ALL DESTINATION CHARGES ARE CONSIGNEE'S ACCOUNT",
    marks: data.marks || 'SAMPLE MARKS',
    loadType: data.loadType || 'FCL',
    invoiceDate: data.invoiceDate || data.executedOn || '28-JAN-19',
    shippedOnBoardDate: data.shippedOnBoardDate || data.onBoardDate || '16-JAN-19',
    executedAt: data.executedAt || 'CHENNAI',
    portOfLoading: data.portOfLoading || data.pol,
    portOfDischarge: data.portOfDischarge || data.pod,
    preCarriage: data.preCarriage || '',
    printedBy: data.printedBy || 'ops@example.com',
  };
}

function boxedParty(
  page: PDFPage,
  fonts: Fonts,
  x: number,
  top: number,
  w: number,
  label: string,
  body: string,
  opts: { minH?: number } = {},
): number {
  const { font, bold } = fonts;
  const padX = 3;
  const padY = 2;
  const labelLines = wrapLines(bold, label, LABEL, w - padX * 2);
  const labelH = Math.max(LABEL + 4, labelLines.length * (LABEL + 1) + 4);
  const lines = wrapLines(font, body, BODY, w - padX * 2);
  const bodyH = Math.max(lines.length, 1) * LINE_H + padY * 2;
  const h = Math.max(opts.minH || 0, labelH + bodyH);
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
    y: top - labelH,
    width: w,
    height: labelH,
    color: FILL_GREY,
    borderColor: RULE,
    borderWidth: 0.45,
  });
  labelLines.forEach((line, i) => {
    page.drawText(line, {
      x: x + padX,
      y: top - LABEL - 1 - i * (LABEL + 1),
      size: LABEL,
      font: bold,
      color: NAVY,
    });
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
    borderWidth: 0.55,
  });
  page.drawText(label, { x: x + 3, y: top - LABEL - 1, size: LABEL, font: bold, color: MUTED });
  wrapLines(font, value, BODY, w - 6).forEach((line, i) => {
    page.drawText(line, {
      x: x + 3,
      y: top - LABEL - 4 - BODY - i * LINE_H,
      size: BODY,
      font,
      color: INK,
    });
  });
}

function metaH(fonts: Fonts, values: string[], widths: number[]): number {
  const lines = Math.max(
    1,
    ...values.map((v, i) => wrapLines(fonts.font, v, BODY, widths[i]! - 6).length),
  );
  return LABEL + 4 + lines * LINE_H + 4;
}

function deliveryAgent(org: OrgBlock): string {
  return cleanLines([
    org.company,
    ...org.address.split(/\r?\n/).slice(0, 2),
    org.phone ? `TEL: ${org.phone}` : '',
    org.email ? `EMAIL: ${org.email}` : '',
  ]).join('\n');
}

function cargoDesc(src: InvoiceFormatPdfData): string {
  const parts = [t(src.commodity)];
  const freight = normalizeFreight(src.freightTermsNote || src.incoterm || '');
  if (freight && !parts.some((p) => /freight/i.test(p))) parts.push(freight);
  return parts.filter(Boolean).join('\n');
}

function pkgs(src: InvoiceFormatPdfData): string {
  const pcs = t(src.pieces);
  return pcs ? (/PACKAGES/i.test(pcs) ? pcs : `${pcs} PACKAGES`) : '';
}

type DrawCtx = {
  pdf: PDFDocument;
  fonts: Fonts;
  logo: EmbeddedPdfLogo;
  src: InvoiceFormatPdfData;
  org: OrgBlock;
  printedBy: string;
  printedDate: string;
};

function stampFooter(flow: PdfFlow, fonts: Fonts, printedBy: string, printedDate: string): void {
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
}

function drawLetterheadRight(
  page: PDFPage,
  fonts: Fonts,
  logo: EmbeddedPdfLogo,
  org: OrgBlock,
  x: number,
  top: number,
  w: number,
  h: number,
): void {
  const { font } = fonts;
  page.drawRectangle({
    x,
    y: top - h,
    width: w,
    height: h,
    borderColor: RULE,
    borderWidth: 0.65,
  });
  const logoH = logo?.image ? Math.min(logo.height, 40) : 0;
  const logoW = logo?.image ? Math.min(logo.width, 90) : 0;
  if (logo?.image) {
    page.drawImage(logo.image, {
      x: x + w - logoW - 6,
      y: top - 6 - logoH,
      width: logoW,
      height: logoH,
    });
  }
  const hub = wrapLines(
    font,
    cleanLines([
      org.company,
      ...org.address.split(/\r?\n/).slice(0, 3),
      org.phone ? `Tel: ${org.phone}` : '',
      org.email ? `Email: ${org.email}` : '',
    ]).join('\n'),
    BODY,
    w - logoW - 14,
  );
  let cy = top - 8;
  hub.forEach((line) => {
    page.drawText(line, { x: x + 4, y: cy - BODY, size: BODY, font, color: INK });
    cy -= LINE_H;
  });
}

async function draw19(ctx: DrawCtx): Promise<Blob> {
  const { pdf, fonts, logo, src, org, printedBy, printedDate } = ctx;
  const { font, bold } = fonts;
  const flow = new PdfFlow({
    pdf,
    pageSize: [PAGE_W, PAGE_H],
    inset: INSET,
    floor: FLOOR,
    continuationHeader: (page) =>
      drawContinuationHeader(page, org, fonts, 'BILL OF LADING', {
        pageW: PAGE_W,
        pageH: PAGE_H,
        margin: MARGIN,
        inset: INSET,
      }),
  });

  flow.begin((page) => {
    const top = PAGE_H - INSET - 4;
    page.drawText('Combined Transport or Port to Port', {
      x: MARGIN,
      y: top - 8,
      size: 8,
      font: bold,
      color: NAVY,
    });
    const title = 'BILL OF LADING';
    page.drawText(title, {
      x: (PAGE_W - measure(bold, title, 12)) / 2,
      y: top - 10,
      size: 12,
      font: bold,
      color: NAVY,
    });
    const right = 'Not Negotiable unless consigned "To Order"';
    page.drawText(right, {
      x: PAGE_W - MARGIN - measure(font, right, 6),
      y: top - 8,
      size: 6,
      font,
      color: MUTED,
    });
    return top - 24;
  });

  const leftW = CONTENT_W * 0.55;
  const rightW = CONTENT_W - leftW;
  const shipper = cleanLines(src.shipperLines).join('\n');
  const consignee = cleanLines(src.consigneeLines).join('\n');
  const notify = cleanLines(src.notifyLines).join('\n');
  const agent = deliveryAgent(org);
  const bl = t(src.hblNo || src.hawbNo);
  const booking = t(src.referenceNo || src.jobNumber);

  {
    flow.ensure(56);
    const page = flow.page;
    const top = flow.y;
    const h = boxedParty(page, fonts, MARGIN, top, leftW, 'Shipper', shipper, { minH: 48 });
    page.drawRectangle({
      x: MARGIN + leftW,
      y: top - h,
      width: rightW,
      height: h,
      borderColor: RULE,
      borderWidth: 0.65,
    });
    const half = rightW / 2;
    page.drawText('BOOKING NO.', {
      x: MARGIN + leftW + 4,
      y: top - LABEL - 1,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    page.drawText('Bill of Lading No.', {
      x: MARGIN + leftW + half + 4,
      y: top - LABEL - 1,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    wrapLines(bold, booking, META, half - 8).forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN + leftW + 4,
        y: top - LABEL - 4 - META - i * LINE_H,
        size: META,
        font: bold,
        color: INK,
      });
    });
    wrapLines(bold, bl, META, half - 8).forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN + leftW + half + 4,
        y: top - LABEL - 4 - META - i * LINE_H,
        size: META,
        font: bold,
        color: INK,
      });
    });
    flow.consume(h);
  }

  {
    flow.ensure(48);
    flow.consume(
      boxedParty(
        flow.page,
        fonts,
        MARGIN,
        flow.y,
        CONTENT_W,
        'Consignee       (if "to order" so indicate)',
        consignee,
        { minH: 44 },
      ),
    );
  }

  {
    const letterH = Math.max(56, logo?.image ? Math.min(logo.height, 40) + 28 : 56);
    flow.ensure(letterH);
    const page = flow.page;
    const top = flow.y;
    const nH = boxedParty(
      page,
      fonts,
      MARGIN,
      top,
      leftW,
      'Notify Address  (Carrier not responsible for failure to notify)',
      notify,
      { minH: letterH },
    );
    const bandH = Math.max(nH, letterH);
    drawLetterheadRight(page, fonts, logo, org, MARGIN + leftW, top, rightW, bandH);
    flow.consume(bandH);
  }

  {
    const w = [CONTENT_W * 0.4, CONTENT_W * 0.6];
    const h = metaH(fonts, [t(src.preCarriage), t(src.placeOfReceipt || src.pol)], w);
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, h, 'Pre-Carriage by', t(src.preCarriage));
    drawMetaCell(
      flow.page,
      fonts,
      MARGIN + w[0]!,
      flow.y,
      w[1]!,
      h,
      'Place of Receipt',
      t(src.placeOfReceipt || src.pol),
    );
    flow.consume(h);
  }

  const vessel = vesselParts(src);
  const loading = t(src.portOfLoading || src.pol);
  const discharge = t(src.portOfDischarge || src.pod);
  const delivery = t(src.placeOfDelivery || src.pod);

  {
    const w = [CONTENT_W * 0.5, CONTENT_W * 0.5];
    const h = metaH(fonts, [vessel.combined, loading], w);
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, h, 'Vessel', vessel.combined);
    drawMetaCell(flow.page, fonts, MARGIN + w[0]!, flow.y, w[1]!, h, 'Port of Loading', loading);
    flow.consume(h);
  }
  {
    const w = [CONTENT_W * 0.35, CONTENT_W * 0.35, CONTENT_W * 0.3];
    const excess = 'Excess Value Declaration:Refer to\nclause 6(4)B+C on Reverse side';
    const h = metaH(fonts, [discharge, delivery, excess], w);
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, h, 'Port of Discharge', discharge);
    drawMetaCell(flow.page, fonts, MARGIN + w[0]!, flow.y, w[1]!, h, 'Place of Delivery', delivery);
    drawMetaCell(flow.page, fonts, MARGIN + w[0]! + w[1]!, flow.y, w[2]!, h, '', excess);
    flow.consume(h);
  }

  const marksCol = [
    'MARKS & NUMBERS',
    t(src.marks) || 'NIL MARKS',
    '',
    'CONTAINER NO / SEAL NO',
    t(src.containerNo) ? `${t(src.containerNo)} / ${t(src.sealNo)}` : '',
  ].join('\n');

  drawTable(
    flow,
    {
      x: MARGIN,
      widths: [0.28, 0.4, 0.16, 0.16].map((s) => CONTENT_W * s),
      headerFill: PANEL_GREY,
      headerInk: INK,
      border: RULE,
      size: BODY,
      hdrSize: HDR,
      lineH: LINE_H,
      hdrLineH: 7,
      padX: 2,
      padY: 2,
      align: ['l', 'l', 'r', 'r'] as Align[],
    },
    [
      'Marks and Number, Container No.',
      'Number and Kinds of Packages, Description of Goods',
      'Gross Weight (kg)',
      'Measurment (cbm)',
    ],
    [
      {
        cells: [
          marksCol,
          `${pkgs(src)}\n${cargoDesc(src)}`,
          withUnit(src.grossWeight || '', 'KGS'),
          withUnit(src.measurement || '', 'CBM'),
        ],
      },
    ],
    fonts,
  );

  flow.consume(2);
  drawParagraph(flow, 'DRAFT                        PARTICULARS OF GOODS AS DECLARED BY SHIPPER', {
    font: bold,
    size: HDR,
    x: MARGIN,
    width: CONTENT_W,
    lineH: 7,
    color: MUTED,
    gap: 2,
  });

  {
    const w = [CONTENT_W * 0.28, CONTENT_W * 0.72];
    flow.ensure(90);
    const page = flow.page;
    const top = flow.y;
    const leftH = boxedParty(
      page,
      fonts,
      MARGIN,
      top,
      w[0]!,
      'Type of Service',
      t(src.loadType) || 'FCL',
      { minH: 36 },
    );
    const legalLines = wrapLines(font, RECEIVED_19, 5.2, w[1]! - 8);
    const legalH = Math.max(leftH, 8 + legalLines.length * 6.2 + 4, 70);
    page.drawRectangle({
      x: MARGIN + w[0]!,
      y: top - legalH,
      width: w[1]!,
      height: legalH,
      borderColor: RULE,
      borderWidth: 0.65,
    });
    legalLines.slice(0, Math.floor((legalH - 8) / 6.2)).forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN + w[0]! + 4,
        y: top - 8 - 5.2 - i * 6.2,
        size: 5.2,
        font,
        color: INK,
      });
    });
    flow.consume(legalH);
  }

  drawParagraph(flow, JURISDICTION_UAE, {
    font,
    size: 5.5,
    x: MARGIN,
    width: CONTENT_W * 0.55,
    lineH: 6.8,
    color: INK,
    gap: 4,
  });

  {
    const w = [CONTENT_W * 0.45, CONTENT_W * 0.55];
    flow.ensure(70);
    const page = flow.page;
    const top = flow.y;
    const aH = boxedParty(page, fonts, MARGIN, top, w[0]!, 'Agent at Destination', agent, {
      minH: 56,
    });
    const payable = t(src.freightPayableAt) || loading;
    const issue = t(src.invoiceDate || src.executedOn);
    page.drawRectangle({
      x: MARGIN + w[0]!,
      y: top - aH,
      width: w[1]!,
      height: aH,
      borderColor: RULE,
      borderWidth: 0.65,
    });
    page.drawText('Freight Payable at', {
      x: MARGIN + w[0]! + 4,
      y: top - LABEL - 1,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    page.drawText(payable.slice(0, 24), {
      x: MARGIN + w[0]! + 4,
      y: top - LABEL - META - 2,
      size: BODY,
      font,
      color: INK,
    });
    page.drawText('Place and Date of issue', {
      x: MARGIN + w[0]! + w[1]! * 0.5,
      y: top - LABEL - 1,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    page.drawText(issue.slice(0, 20), {
      x: MARGIN + w[0]! + w[1]! * 0.5,
      y: top - LABEL - META - 2,
      size: BODY,
      font,
      color: INK,
    });
    page.drawText('No. of Original Bs/L', {
      x: MARGIN + w[0]! + 4,
      y: top - LABEL - META - LINE_H - 10,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    page.drawText(t(src.numberOfBls).slice(0, 16), {
      x: MARGIN + w[0]! + 4,
      y: top - LABEL - META - LINE_H - 10 - BODY,
      size: BODY,
      font,
      color: INK,
    });
    page.drawText('Signed on Behalf of the Carrier', {
      x: MARGIN + w[0]! + w[1]! * 0.45,
      y: top - LABEL - META - LINE_H - 10,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    page.drawText('Authorise Signatory', {
      x: MARGIN + w[0]! + w[1]! * 0.45,
      y: top - aH + 10,
      size: HDR,
      font,
      color: MUTED,
    });
    flow.consume(aH);
  }

  stampFooter(flow, fonts, printedBy, printedDate);
  const bytes = await pdf.save();
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}

async function draw20(ctx: DrawCtx): Promise<Blob> {
  const { pdf, fonts, logo, src, org, printedBy, printedDate } = ctx;
  const { font, bold } = fonts;
  const flow = new PdfFlow({
    pdf,
    pageSize: [PAGE_W, PAGE_H],
    inset: INSET,
    floor: FLOOR,
    continuationHeader: (page) =>
      drawContinuationHeader(page, org, fonts, 'BILL OF LADING', {
        pageW: PAGE_W,
        pageH: PAGE_H,
        margin: MARGIN,
        inset: INSET,
      }),
  });

  flow.begin((page) => {
    const top = PAGE_H - INSET - 4;
    if (logo?.image) {
      const lw = Math.min(logo.width, 80);
      const lh = Math.min(logo.height, 36);
      page.drawImage(logo.image, {
        x: PAGE_W - MARGIN - lw,
        y: top - lh,
        width: lw,
        height: lh,
      });
      return top - lh - 6;
    }
    return top - 8;
  });

  const leftW = CONTENT_W * 0.48;
  const rightW = CONTENT_W - leftW;
  const shipper = cleanLines(src.shipperLines).join('\n');
  const consignee = cleanLines(src.consigneeLines).join('\n');
  const notify = cleanLines(src.notifyLines).join('\n');
  const agent = deliveryAgent(org);
  const bl = t(src.hblNo || src.hawbNo);
  const booking = t(src.referenceNo || src.jobNumber);

  {
    flow.ensure(110);
    const page = flow.page;
    const top = flow.y;
    const sH = boxedParty(page, fonts, MARGIN, top, leftW, 'Shipper', shipper, { minH: 48 });
    page.drawRectangle({
      x: MARGIN + leftW,
      y: top - Math.max(sH, 100),
      width: rightW,
      height: Math.max(sH, 100),
      borderColor: RULE,
      borderWidth: 0.65,
    });
    page.drawText('BOOKING NO.', {
      x: MARGIN + leftW + 4,
      y: top - LABEL - 1,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    page.drawText(booking.slice(0, 22), {
      x: MARGIN + leftW + 4,
      y: top - LABEL - META - 2,
      size: BODY,
      font: bold,
      color: INK,
    });
    page.drawText('Bill of Lading No.', {
      x: MARGIN + leftW + rightW * 0.5,
      y: top - LABEL - 1,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    page.drawText(bl.slice(0, 22), {
      x: MARGIN + leftW + rightW * 0.5,
      y: top - LABEL - META - 2,
      size: BODY,
      font: bold,
      color: INK,
    });
    const legalTop = top - LABEL - META - LINE_H - 8;
    const legalLines = wrapLines(font, `${RECEVEID_20}\n\n${JURISDICTION_UAE}`, 5, rightW - 8);
    const bandH = Math.max(sH, 12 + legalLines.length * 6 + 8, 100);
    legalLines.slice(0, Math.floor((bandH - (top - legalTop) - 4) / 6)).forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN + leftW + 4,
        y: legalTop - 5 - i * 6,
        size: 5,
        font,
        color: INK,
      });
    });
    // redraw right box to full band
    page.drawRectangle({
      x: MARGIN + leftW,
      y: top - bandH,
      width: rightW,
      height: bandH,
      borderColor: RULE,
      borderWidth: 0.65,
    });
    // re-stamp chips + legal after border redraw — chips already drawn above border; re-draw legal
    legalLines.slice(0, Math.floor((bandH - (top - legalTop) - 4) / 6)).forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN + leftW + 4,
        y: legalTop - 5 - i * 6,
        size: 5,
        font,
        color: INK,
      });
    });
    page.drawText('BOOKING NO.', {
      x: MARGIN + leftW + 4,
      y: top - LABEL - 1,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    page.drawText(booking.slice(0, 22), {
      x: MARGIN + leftW + 4,
      y: top - LABEL - META - 2,
      size: BODY,
      font: bold,
      color: INK,
    });
    page.drawText('Bill of Lading No.', {
      x: MARGIN + leftW + rightW * 0.5,
      y: top - LABEL - 1,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    page.drawText(bl.slice(0, 22), {
      x: MARGIN + leftW + rightW * 0.5,
      y: top - LABEL - META - 2,
      size: BODY,
      font: bold,
      color: INK,
    });
    flow.consume(bandH);
  }

  {
    flow.ensure(48);
    flow.consume(
      boxedParty(
        flow.page,
        fonts,
        MARGIN,
        flow.y,
        CONTENT_W,
        'Consignee       (if "to order" so indicate)',
        consignee,
        { minH: 44 },
      ),
    );
  }

  {
    flow.ensure(56);
    const page = flow.page;
    const top = flow.y;
    const nH = boxedParty(
      page,
      fonts,
      MARGIN,
      top,
      leftW,
      'Notify Address  (Carrier not responsible for failure to notify)',
      notify,
      { minH: 48 },
    );
    const aH = boxedParty(page, fonts, MARGIN + leftW, top, rightW, 'Destination Agent', agent, {
      minH: nH,
    });
    flow.consume(Math.max(nH, aH));
  }

  const vessel = vesselParts(src);
  const receipt = t(src.placeOfReceipt || src.pol);
  const loading = t(src.portOfLoading || src.pol);
  const discharge = t(src.portOfDischarge || src.pod);
  const delivery = t(src.placeOfDelivery || src.pod);

  {
    const w = [CONTENT_W * 0.22, CONTENT_W * 0.28, CONTENT_W * 0.5];
    const h = Math.max(
      metaH(fonts, [t(src.preCarriage), receipt, DEST_CHARGES_20], w),
      56,
    );
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, h, 'Pre-Carriage by', t(src.preCarriage));
    drawMetaCell(flow.page, fonts, MARGIN + w[0]!, flow.y, w[1]!, h, 'Place of Receipt', receipt);
    drawMetaCell(flow.page, fonts, MARGIN + w[0]! + w[1]!, flow.y, w[2]!, h, '', DEST_CHARGES_20);
    flow.consume(h);
  }
  {
    const w = [CONTENT_W * 0.5, CONTENT_W * 0.5];
    const h = metaH(fonts, [vessel.combined, loading], w);
    flow.ensure(h);
    drawMetaCell(
      flow.page,
      fonts,
      MARGIN,
      flow.y,
      w[0]!,
      h,
      'Vessel Name & Voyage No.',
      vessel.combined,
    );
    drawMetaCell(flow.page, fonts, MARGIN + w[0]!, flow.y, w[1]!, h, 'Port of Loading', loading);
    flow.consume(h);
  }
  {
    const w = [CONTENT_W * 0.35, CONTENT_W * 0.35, CONTENT_W * 0.3];
    const excess = 'Excess Value Declaration:Refer to\nclause 6(4)B+C on Reverse side';
    const h = metaH(fonts, [discharge, delivery, excess], w);
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, h, 'Port of Discharge', discharge);
    drawMetaCell(flow.page, fonts, MARGIN + w[0]!, flow.y, w[1]!, h, 'Place of Delivery', delivery);
    drawMetaCell(flow.page, fonts, MARGIN + w[0]! + w[1]!, flow.y, w[2]!, h, '', excess);
    flow.consume(h);
  }

  drawParagraph(
    flow,
    'PARTICULARS OF GOODS AS DECLARED BY SHIPPER - CARRIER NOT RESPONSIBLE',
    {
      font: bold,
      size: HDR,
      x: MARGIN,
      width: CONTENT_W,
      lineH: 7,
      color: MUTED,
      gap: 2,
    },
  );

  drawTable(
    flow,
    {
      x: MARGIN,
      widths: [0.14, 0.18, 0.12, 0.12, 0.28, 0.16].map((s) => CONTENT_W * s),
      headerFill: PANEL_GREY,
      headerInk: INK,
      border: RULE,
      size: BODY,
      hdrSize: HDR,
      lineH: LINE_H,
      hdrLineH: 7,
      padX: 2,
      padY: 2,
      align: ['l', 'l', 'l', 'l', 'l', 'r'] as Align[],
    },
    [
      'Marks and Numbers',
      'Container No.',
      'Seal No.',
      'No. of Pkgs',
      'Description of Goods',
      'Gross Weight (Kgs)',
    ],
    [
      {
        cells: [
          t(src.marks) || 'NIL MARKS',
          t(src.containerNo),
          t(src.sealNo),
          pkgs(src),
          cargoDesc(src),
          withUnit(src.grossWeight || '', 'KGS'),
        ],
      },
    ],
    fonts,
  );

  drawParagraph(flow, "SHIPPER'S LOAD, STOW, SECURE, COUNT, SEAL. SAID TO CONTAIN/WEIGH/MEASURE", {
    font: bold,
    size: HDR,
    x: MARGIN,
    width: CONTENT_W,
    lineH: 7,
    color: MUTED,
    gap: 4,
  });

  const freight = normalizeFreight(src.freightTermsNote || src.incoterm || '');
  const sob = t(src.shippedOnBoardDate || src.onBoardDate);
  const issue = t(src.invoiceDate || src.executedOn);
  {
    const w = [CONTENT_W * 0.25, CONTENT_W * 0.35, CONTENT_W * 0.4];
    const h = metaH(fonts, [t(src.loadType) || 'FCL', t(src.executedAt), org.company], w);
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, h, 'Type of Service', t(src.loadType) || 'FCL');
    drawMetaCell(
      flow.page,
      fonts,
      MARGIN + w[0]!,
      flow.y,
      w[1]!,
      h,
      'Place of Issue of B/L',
      t(src.executedAt),
    );
    drawMetaCell(
      flow.page,
      fonts,
      MARGIN + w[0]! + w[1]!,
      flow.y,
      w[2]!,
      h,
      'Signed for / behalf of the carrier',
      org.company,
    );
    flow.consume(h);
  }
  {
    const w = [CONTENT_W * 0.35, CONTENT_W * 0.3, CONTENT_W * 0.35];
    const h = metaH(fonts, [t(src.numberOfBls), issue, `${freight}\nSHIPPED ON BOARD : ${sob}`], w);
    flow.ensure(h);
    drawMetaCell(
      flow.page,
      fonts,
      MARGIN,
      flow.y,
      w[0]!,
      h,
      'Number & Sequence of Original B(s)/L',
      t(src.numberOfBls),
    );
    drawMetaCell(flow.page, fonts, MARGIN + w[0]!, flow.y, w[1]!, h, 'Date of Issue of B/L', issue);
    drawMetaCell(
      flow.page,
      fonts,
      MARGIN + w[0]! + w[1]!,
      flow.y,
      w[2]!,
      h,
      'Freight Terms / Shipped on Board Date',
      `${freight}\nSHIPPED ON BOARD : ${sob}`,
    );
    flow.consume(h);
  }

  drawParagraph(flow, CARRIAGE_SEA_20, {
    font,
    size: 5.2,
    x: MARGIN,
    width: CONTENT_W,
    lineH: 6.4,
    color: INK,
    gap: 4,
  });
  drawParagraph(flow, `Bill of Lading Number                   ${bl}`, {
    font: bold,
    size: BODY,
    x: MARGIN,
    width: CONTENT_W,
    lineH: LINE_H,
    gap: 2,
  });

  stampFooter(flow, fonts, printedBy, printedDate);
  const bytes = await pdf.save();
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}

async function drawJasper(ctx: DrawCtx): Promise<Blob> {
  const { pdf, fonts, logo, src, org, printedBy, printedDate } = ctx;
  const { font, bold } = fonts;
  const flow = new PdfFlow({
    pdf,
    pageSize: [PAGE_W, PAGE_H],
    inset: INSET,
    floor: FLOOR,
    continuationHeader: (page) =>
      drawContinuationHeader(page, org, fonts, 'BILL OF LADING', {
        pageW: PAGE_W,
        pageH: PAGE_H,
        margin: MARGIN,
        inset: INSET,
      }),
  });

  flow.begin((page) => {
    const top = PAGE_H - INSET - 4;
    page.drawText('BILL OF LADING', {
      x: MARGIN,
      y: top - 12,
      size: 12,
      font: bold,
      color: NAVY,
    });
    const right = 'NOT NEGOTIABLE UNLESS CONSIGNED "TO ORDER"';
    page.drawText(right, {
      x: PAGE_W - MARGIN - measure(font, right, 6),
      y: top - 10,
      size: 6,
      font,
      color: MUTED,
    });
    return top - 28;
  });

  const leftW = CONTENT_W * 0.55;
  const rightW = CONTENT_W - leftW;
  const shipper = cleanLines(src.shipperLines).join('\n');
  const consignee = cleanLines(src.consigneeLines).join('\n');
  const notify = cleanLines(src.notifyLines).join('\n');
  const bl = t(src.hblNo || src.hawbNo);
  const agent = deliveryAgent(org);

  {
    flow.ensure(56);
    const page = flow.page;
    const top = flow.y;
    const h = boxedParty(page, fonts, MARGIN, top, leftW, 'Shipper', shipper, { minH: 48 });
    page.drawRectangle({
      x: MARGIN + leftW,
      y: top - h,
      width: rightW,
      height: h,
      borderColor: RULE,
      borderWidth: 0.65,
    });
    page.drawText('Bill of Lading No.', {
      x: MARGIN + leftW + 4,
      y: top - LABEL - 1,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    wrapLines(bold, bl, META, rightW - 10).forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN + leftW + 4,
        y: top - LABEL - 4 - META - i * LINE_H,
        size: META,
        font: bold,
        color: INK,
      });
    });
    page.drawText('F/Agent Name & Ref.', {
      x: MARGIN + leftW + 4,
      y: top - LABEL - 4 - META - LINE_H - 8,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    wrapLines(font, agent, BODY, rightW - 10)
      .slice(0, 4)
      .forEach((line, i) => {
        page.drawText(line, {
          x: MARGIN + leftW + 4,
          y: top - LABEL - 4 - META - LINE_H - 8 - LABEL - 2 - BODY - i * LINE_H,
          size: BODY,
          font,
          color: INK,
        });
      });
    if (logo?.image) {
      const lw = Math.min(logo.width, 60);
      const lh = Math.min(logo.height, 28);
      page.drawImage(logo.image, {
        x: MARGIN + leftW + rightW - lw - 4,
        y: top - h + 4,
        width: lw,
        height: lh,
      });
    }
    flow.consume(h);
  }

  {
    flow.ensure(48);
    flow.consume(
      boxedParty(flow.page, fonts, MARGIN, flow.y, CONTENT_W, 'Consignee', consignee, {
        minH: 44,
      }),
    );
  }

  {
    flow.ensure(56);
    const page = flow.page;
    const top = flow.y;
    const nH = boxedParty(page, fonts, MARGIN, top, leftW, 'Notify Party', notify, { minH: 48 });
    const bandH = Math.max(nH, 56);
    drawLetterheadRight(page, fonts, logo, org, MARGIN + leftW, top, rightW, bandH);
    page.drawText(`Prepared By :       ${printedBy}`.slice(0, 48), {
      x: MARGIN + leftW + 4,
      y: top - bandH + 8,
      size: HDR,
      font,
      color: MUTED,
    });
    flow.consume(bandH);
  }

  const vessel = vesselParts(src);
  const receipt = t(src.placeOfReceipt || src.pol);
  const loading = t(src.portOfLoading || src.pol);
  const discharge = t(src.portOfDischarge || src.pod);
  const delivery = t(src.placeOfDelivery || src.pod);

  {
    const w = [CONTENT_W * 0.28, CONTENT_W * 0.28, CONTENT_W * 0.22, CONTENT_W * 0.22];
    const h = metaH(fonts, [receipt, loading, t(src.jobNumber), t(src.preCarriage)], w);
    flow.ensure(h);
    let x = MARGIN;
    (
      [
        ['Place of Receipt', receipt],
        ['Port of Loading', loading],
        ['Job No.', t(src.jobNumber)],
        ['Pre-carriage by', t(src.preCarriage)],
      ] as Array<[string, string]>
    ).forEach(([lab, val], i) => {
      drawMetaCell(flow.page, fonts, x, flow.y, w[i]!, h, lab, val);
      x += w[i]!;
    });
    flow.consume(h);
  }
  {
    const w = [CONTENT_W * 0.28, CONTENT_W * 0.28, CONTENT_W * 0.28, CONTENT_W * 0.16];
    const h = metaH(fonts, [vessel.combined, discharge, delivery, t(src.numberOfBls)], w);
    flow.ensure(h);
    let x = MARGIN;
    (
      [
        ['Vessel/Voyage No.', vessel.combined],
        ['Port of Discharge', discharge],
        ['Place of Delivery', delivery],
        ['No.of Bills of Lading', t(src.numberOfBls)],
      ] as Array<[string, string]>
    ).forEach(([lab, val], i) => {
      drawMetaCell(flow.page, fonts, x, flow.y, w[i]!, h, lab, val);
      x += w[i]!;
    });
    flow.consume(h);
  }

  const ctr = [
    t(src.containerNo)
      ? `${t(src.containerNo)} / SEAL NO. : ${t(src.sealNo)} / ${t(src.containerType)} X 1`
      : '',
    t(src.marks) || 'NIL MARKS',
  ]
    .filter(Boolean)
    .join('\n');

  drawTable(
    flow,
    {
      x: MARGIN,
      widths: [0.28, 0.14, 0.3, 0.14, 0.14].map((s) => CONTENT_W * s),
      headerFill: PANEL_GREY,
      headerInk: INK,
      border: RULE,
      size: BODY,
      hdrSize: HDR,
      lineH: LINE_H,
      hdrLineH: 7,
      padX: 2,
      padY: 2,
      align: ['l', 'l', 'l', 'r', 'r'] as Align[],
    },
    [
      'Container No. / Seal No./ Mark & No.',
      'No. of Pkgs or Shipping Units',
      'Description of Goods & Pkgs.',
      'Gross Weight',
      'Measurement',
    ],
    [
      {
        cells: [
          ctr,
          pkgs(src),
          cargoDesc(src),
          withUnit(src.grossWeight || '', 'KGS'),
          withUnit(src.measurement || '', 'CBM'),
        ],
      },
    ],
    fonts,
  );

  const type = t(src.containerType);
  const sob = t(src.shippedOnBoardDate || src.onBoardDate);
  flow.consume(4);
  drawParagraph(
    flow,
    `Total Number of Containers SAY : ONE(${type ? `1X${type}` : ''}) CONTAINER ONLY or Packages(In words)`,
    {
      font: bold,
      size: BODY,
      x: MARGIN,
      width: CONTENT_W * 0.65,
      lineH: LINE_H,
      gap: 2,
    },
  );
  drawParagraph(flow, `ONBOARD DATE : ${sob}`, {
    font: bold,
    size: BODY,
    x: MARGIN,
    width: CONTENT_W,
    lineH: LINE_H,
    gap: 2,
  });
  drawParagraph(
    flow,
    'Excess Value Declaration: Refer to Clause 6(4)(B) + (C) on reverse side',
    {
      font,
      size: HDR,
      x: MARGIN,
      width: CONTENT_W,
      lineH: 7,
      color: MUTED,
      gap: 4,
    },
  );

  const freight = normalizeFreight(src.freightTermsNote || src.incoterm || '');
  const payable = t(src.freightPayableAt) || loading;
  {
    const w = [CONTENT_W * 0.55, CONTENT_W * 0.45];
    flow.ensure(100);
    const page = flow.page;
    const top = flow.y;
    page.drawRectangle({
      x: MARGIN,
      y: top - 100,
      width: w[0]!,
      height: 100,
      borderColor: RULE,
      borderWidth: 0.65,
    });
    page.drawText('Freight Details, Charges etc :', {
      x: MARGIN + 4,
      y: top - LABEL - 1,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    page.drawText(freight.slice(0, 28), {
      x: MARGIN + 4,
      y: top - LABEL - BODY - 4,
      size: BODY,
      font,
      color: INK,
    });
    page.drawText(`PAYABLE AT : ${payable}`.slice(0, 36), {
      x: MARGIN + 4,
      y: top - LABEL - BODY * 2 - 8,
      size: BODY,
      font,
      color: INK,
    });
    const legalLines = wrapLines(font, RECEIVED_JASPER, 5, w[0]! - 8);
    legalLines.slice(0, 8).forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN + 4,
        y: top - 48 - 5 - i * 6,
        size: 5,
        font,
        color: INK,
      });
    });
    page.drawRectangle({
      x: MARGIN + w[0]!,
      y: top - 100,
      width: w[1]!,
      height: 100,
      borderColor: RULE,
      borderWidth: 0.65,
    });
    page.drawText('Signed on behalf of the Carrier.', {
      x: MARGIN + w[0]! + 4,
      y: top - 14,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    page.drawText(`By ${org.company}`.slice(0, 36), {
      x: MARGIN + w[0]! + 4,
      y: top - 30,
      size: BODY,
      font: bold,
      color: INK,
    });
    page.drawText('AS AGENT FOR THE CARRIER', {
      x: MARGIN + w[0]! + 4,
      y: top - 46,
      size: HDR,
      font: bold,
      color: MUTED,
    });
    page.drawText(t(src.carrier || src.vesselFlight).slice(0, 28), {
      x: MARGIN + w[0]! + 4,
      y: top - 62,
      size: BODY,
      font,
      color: INK,
    });
    page.drawText('DRAFT', {
      x: MARGIN + w[0]! + w[1]! - measure(bold, 'DRAFT', 9) - 6,
      y: top - 90,
      size: 9,
      font: bold,
      color: INK,
    });
    flow.consume(100);
  }

  drawParagraph(
    flow,
    `Place and Date of Issue                ${[t(src.executedAt), t(src.invoiceDate || src.executedOn)].filter(Boolean).join(' ')}`,
    {
      font,
      size: BODY,
      x: MARGIN,
      width: CONTENT_W,
      lineH: LINE_H,
      gap: 2,
    },
  );

  stampFooter(flow, fonts, printedBy, printedDate);
  const bytes = await pdf.save();
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}

async function draw33(ctx: DrawCtx): Promise<Blob> {
  const { pdf, fonts, logo, src, org, printedBy, printedDate } = ctx;
  const { font, bold } = fonts;
  const flow = new PdfFlow({
    pdf,
    pageSize: [PAGE_W, PAGE_H],
    inset: INSET,
    floor: FLOOR,
    continuationHeader: (page) =>
      drawContinuationHeader(page, org, fonts, 'BILL OF LADING', {
        pageW: PAGE_W,
        pageH: PAGE_H,
        margin: MARGIN,
        inset: INSET,
      }),
  });

  flow.begin((page) => {
    const top = PAGE_H - INSET - 4;
    page.drawText('BILL OF LADING', {
      x: MARGIN,
      y: top - 12,
      size: 11,
      font: bold,
      color: NAVY,
    });
    const bl = t(src.hblNo || src.hawbNo);
    page.drawText(bl.slice(0, 28), {
      x: PAGE_W - MARGIN - measure(bold, bl.slice(0, 28), META),
      y: top - 12,
      size: META,
      font: bold,
      color: INK,
    });
    if (logo?.image) {
      const lw = Math.min(logo.width, 70);
      const lh = Math.min(logo.height, 32);
      page.drawImage(logo.image, {
        x: PAGE_W - MARGIN - lw,
        y: top - 18 - lh,
        width: lw,
        height: lh,
      });
      return top - 18 - lh - 4;
    }
    return top - 28;
  });

  const leftW = CONTENT_W * 0.55;
  const rightW = CONTENT_W - leftW;
  const shipper = cleanLines(src.shipperLines).join('\n');
  const consignee = cleanLines(src.consigneeLines).join('\n');
  const notify = cleanLines(src.notifyLines).join('\n');
  const agent = deliveryAgent(org);

  flow.consume(
    boxedParty(flow.page, fonts, MARGIN, flow.y, CONTENT_W, 'Shipper', shipper, { minH: 44 }),
  );
  flow.ensure(48);
  flow.consume(
    boxedParty(flow.page, fonts, MARGIN, flow.y, CONTENT_W, 'Consignee', consignee, {
      minH: 44,
    }),
  );
  {
    flow.ensure(56);
    const top = flow.y;
    const nH = boxedParty(flow.page, fonts, MARGIN, top, leftW, 'Notify Party', notify, {
      minH: 48,
    });
    const aH = boxedParty(flow.page, fonts, MARGIN + leftW, top, rightW, 'Destination Agent', agent, {
      minH: nH,
    });
    flow.consume(Math.max(nH, aH));
  }

  const vessel = vesselParts(src);
  const receipt = t(src.placeOfReceipt || src.pol);
  const loading = t(src.portOfLoading || src.pol);
  const discharge = t(src.portOfDischarge || src.pod);
  const delivery = t(src.placeOfDelivery || src.pod);

  {
    const w = [CONTENT_W * 0.5, CONTENT_W * 0.5];
    const h = metaH(fonts, [receipt, loading], w);
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, h, 'Place of Receipt', receipt);
    drawMetaCell(flow.page, fonts, MARGIN + w[0]!, flow.y, w[1]!, h, 'Port of Loading', loading);
    flow.consume(h);
  }
  {
    const w = [CONTENT_W * 0.34, CONTENT_W * 0.33, CONTENT_W * 0.33];
    const h = metaH(fonts, [vessel.combined, discharge, delivery], w);
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, h, 'Vessel / Voyage', vessel.combined);
    drawMetaCell(flow.page, fonts, MARGIN + w[0]!, flow.y, w[1]!, h, 'Port of Discharge', discharge);
    drawMetaCell(
      flow.page,
      fonts,
      MARGIN + w[0]! + w[1]!,
      flow.y,
      w[2]!,
      h,
      'Place of Delivery',
      delivery,
    );
    flow.consume(h);
  }

  const ctr = [
    t(src.containerNo) ? `${t(src.containerNo)} - ${t(src.containerType)}` : '',
    t(src.sealNo) ? `Seal : ${t(src.sealNo)}` : '',
    t(src.marks) || 'NIL MARKS',
    t(src.loadType),
  ]
    .filter(Boolean)
    .join('\n');

  drawTable(
    flow,
    {
      x: MARGIN,
      widths: [0.22, 0.14, 0.34, 0.15, 0.15].map((s) => CONTENT_W * s),
      headerFill: PANEL_GREY,
      headerInk: INK,
      border: RULE,
      size: BODY,
      hdrSize: HDR,
      lineH: LINE_H,
      hdrLineH: 7,
      padX: 2,
      padY: 2,
      align: ['l', 'l', 'l', 'r', 'r'] as Align[],
    },
    ['Container / Marks', 'No. of Packages', 'Description of Goods', 'Gross Weight', 'Measurement'],
    [
      {
        cells: [
          ctr,
          pkgs(src),
          cargoDesc(src),
          [
            'SAID TO WEIGHT & MEASUREMENT',
            withUnit(src.grossWeight || '', 'KGS'),
            t(src.netWeight) ? `NET WEIGHT: ${withUnit(src.netWeight, 'KGS')}` : '',
          ]
            .filter(Boolean)
            .join('\n'),
          withUnit(src.measurement || '', 'CBM'),
        ],
      },
    ],
    fonts,
  );

  flow.consume(8);
  const issue = [t(src.executedAt), t(src.invoiceDate || src.executedOn)].filter(Boolean).join(' ');
  drawParagraph(flow, issue, {
    font: bold,
    size: BODY,
    x: MARGIN + CONTENT_W * 0.55,
    width: CONTENT_W * 0.45,
    lineH: LINE_H,
    gap: 4,
  });
  drawParagraph(flow, 'Authorised Signatory', {
    font,
    size: HDR,
    x: MARGIN + CONTENT_W * 0.55,
    width: CONTENT_W * 0.45,
    lineH: 7,
    color: MUTED,
    gap: 2,
  });

  stampFooter(flow, fonts, printedBy, printedDate);
  const bytes = await pdf.save();
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}

async function draw87(ctx: DrawCtx): Promise<Blob> {
  const { pdf, fonts, logo, src, org, printedBy, printedDate } = ctx;
  const { font, bold } = fonts;
  const flow = new PdfFlow({
    pdf,
    pageSize: [PAGE_W, PAGE_H],
    inset: INSET,
    floor: FLOOR,
    continuationHeader: (page) =>
      drawContinuationHeader(page, org, fonts, 'BILL OF LADING', {
        pageW: PAGE_W,
        pageH: PAGE_H,
        margin: MARGIN,
        inset: INSET,
      }),
  });

  flow.begin((page) => {
    const top = PAGE_H - INSET - 4;
    const booking = t(src.referenceNo || src.jobNumber);
    const bl = t(src.hblNo || src.hawbNo);
    page.drawText(booking.slice(0, 24), {
      x: PAGE_W - MARGIN - 200,
      y: top - 10,
      size: META,
      font: bold,
      color: INK,
    });
    page.drawText(bl.slice(0, 24), {
      x: PAGE_W - MARGIN - measure(bold, bl.slice(0, 24), META),
      y: top - 10,
      size: META,
      font: bold,
      color: INK,
    });
    if (logo?.image) {
      const lw = Math.min(logo.width, 70);
      const lh = Math.min(logo.height, 32);
      page.drawImage(logo.image, {
        x: PAGE_W - MARGIN - lw,
        y: top - 16 - lh,
        width: lw,
        height: lh,
      });
      return top - 16 - lh - 4;
    }
    return top - 24;
  });

  const leftW = CONTENT_W * 0.55;
  const rightW = CONTENT_W - leftW;
  const shipper = cleanLines(src.shipperLines).join('\n');
  const consignee = cleanLines(src.consigneeLines).join('\n');
  const notify = cleanLines(src.notifyLines).join('\n');
  const agent = deliveryAgent(org);

  flow.ensure(48);
  flow.consume(
    boxedParty(flow.page, fonts, MARGIN, flow.y, CONTENT_W, 'Shipper', shipper, { minH: 44 }),
  );
  flow.ensure(48);
  flow.consume(
    boxedParty(flow.page, fonts, MARGIN, flow.y, CONTENT_W, 'Consignee', consignee, {
      minH: 44,
    }),
  );
  {
    flow.ensure(70);
    const page = flow.page;
    const top = flow.y;
    const nH = boxedParty(page, fonts, MARGIN, top, leftW, 'Notify Party', notify, { minH: 56 });
    const rightBody = [notify, '', agent].filter(Boolean).join('\n');
    const aH = boxedParty(page, fonts, MARGIN + leftW, top, rightW, 'Notify / Destination Agent', rightBody, {
      minH: nH,
    });
    flow.consume(Math.max(nH, aH));
  }

  const vessel = vesselParts(src);
  const loading = t(src.portOfLoading || src.pol);
  const discharge = t(src.portOfDischarge || src.pod);
  const delivery = t(src.placeOfDelivery || src.pod);

  {
    const w = [CONTENT_W * 0.4, CONTENT_W * 0.3, CONTENT_W * 0.3];
    const h = metaH(fonts, [vessel.combined, loading, agent], w);
    flow.ensure(Math.max(h, 48));
    const hh = Math.max(h, 48);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, hh, 'Vessel / Voyage', vessel.combined);
    drawMetaCell(flow.page, fonts, MARGIN + w[0]!, flow.y, w[1]!, hh, 'Port of Loading', loading);
    boxedParty(flow.page, fonts, MARGIN + w[0]! + w[1]!, flow.y, w[2]!, 'Destination Agent', agent, {
      minH: hh,
    });
    flow.consume(hh);
  }
  {
    const w = [CONTENT_W * 0.5, CONTENT_W * 0.5];
    const h = metaH(fonts, [discharge, delivery], w);
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, h, 'Port of Discharge', discharge);
    drawMetaCell(flow.page, fonts, MARGIN + w[0]!, flow.y, w[1]!, h, 'Place of Delivery', delivery);
    flow.consume(h);
  }

  const seal = t(src.sealNo);
  const marksCol = [
    t(src.marks) || 'NIL MARKS',
    t(src.containerNo) ? `CNTR NO: ${t(src.containerNo)} / ${t(src.containerType)}` : '',
    seal ? `A/SEAL NO:${seal}` : '',
    seal ? `C/SEAL NO:${seal}` : '',
    seal ? `M/SEAL NO:${seal}` : '',
    seal ? `L/SEAL NO:${seal}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  drawTable(
    flow,
    {
      x: MARGIN,
      widths: [0.28, 0.14, 0.3, 0.14, 0.14].map((s) => CONTENT_W * s),
      headerFill: PANEL_GREY,
      headerInk: INK,
      border: RULE,
      size: BODY,
      hdrSize: HDR,
      lineH: LINE_H,
      hdrLineH: 7,
      padX: 2,
      padY: 2,
      align: ['l', 'l', 'l', 'r', 'r'] as Align[],
    },
    ['Marks / Container / Seals', 'No. of Packages', 'Description of Goods', 'Gross Weight', 'Measurement'],
    [
      {
        cells: [
          marksCol,
          pkgs(src),
          cargoDesc(src),
          [
            withUnit(src.grossWeight || '', 'KGS'),
            t(src.netWeight) ? `Net Weight :\n${withUnit(src.netWeight, 'KGS')}` : '',
          ]
            .filter(Boolean)
            .join('\n'),
          withUnit(src.measurement || '', 'CBM'),
        ],
      },
    ],
    fonts,
  );

  flow.consume(8);
  const issue = t(src.invoiceDate || src.executedOn);
  const originals = t(src.numberOfBls) || '0 (ZERO)';
  {
    const w = [CONTENT_W * 0.5, CONTENT_W * 0.5];
    const h = metaH(fonts, [issue, originals], w);
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, h, 'Place and Date of Issue', issue);
    drawMetaCell(
      flow.page,
      fonts,
      MARGIN + w[0]!,
      flow.y,
      w[1]!,
      h,
      'No. of Original Bs/L',
      originals,
    );
    flow.consume(h);
  }

  stampFooter(flow, fonts, printedBy, printedDate);
  const bytes = await pdf.save();
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}

/**
 * HBL Draft Format 19 / 20 / Jasper + Original 33 / Original Jasper 87 —
 * dedicated growing-cell faces; skips measured / pilot truncate paths.
 */
export async function generateHblDraftFormat1920JasperOriginalFamilyPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  const variant = resolveHblDraft1920JasperOriginalVariant(code);
  if (!variant) return null;

  const src = withPreviewSample(data);
  const org = await resolveOrgBlock(data, options);
  const printedBy = t(data.printedBy);
  const printedDate = formatPrintedDate(data);

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const fonts: Fonts = { font, bold };
  const logo = await embedOrganizationPdfLogo(pdf, org.logoUrl, {
    maxHeight: 48,
    allowProductFallback: true,
  });

  const ctx: DrawCtx = { pdf, fonts, logo, src, org, printedBy, printedDate };
  if (variant === '19') return draw19(ctx);
  if (variant === '20') return draw20(ctx);
  if (variant === 'jasper') return drawJasper(ctx);
  if (variant === '33') return draw33(ctx);
  return draw87(ctx);
}

export {
  HBL_DRAFT_FORMAT_19_CODE,
  HBL_DRAFT_FORMAT_20_CODE,
  HBL_DRAFT_FORMAT_JASPER_CODE,
  HBL_DRAFT_FORMAT_33_CODE,
  FG_HBL_ORIGINAL_FORMAT_87_CODE,
  isHblDraftFormat19Code,
  isHblDraftFormat20Code,
  isHblDraftFormatJasperDedicatedCode,
  isHblDraftFormat33Code,
  isFgHblOriginalFormat87Code,
};
