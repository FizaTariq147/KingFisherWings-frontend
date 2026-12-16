import { PDFDocument, StandardFonts, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import type { EmbeddedPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import {
  HBL_DRAFT_FORMAT_16_CODE,
  isHblDraftFormat16Code,
} from '../templates/official/hblDraftFormat16/hblDraftFormat16.types';
import {
  HBL_DRAFT_FORMAT_17_CODE,
  isHblDraftFormat17Code,
} from '../templates/official/hblDraftFormat17/hblDraftFormat17.types';
import {
  HBL_DRAFT_FORMAT_18_CODE,
  isHblDraftFormat18Code,
} from '../templates/official/hblDraftFormat18/hblDraftFormat18.types';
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

export type HblDraft1618FamilyVariant = '16' | '17' | '18';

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

const TAKEN_16 =
  'Taken in charge in apparently good condition herein at the placeof receipt for tansport and delivery as mentained above unless otherwise stated.The MTO in accordance with the provition contained in the MTD undertakes to perform or to procure the perfor-mance of the multimodal transport from the place at which the goods are taken in charge , to the place designated for delivery & assume responsiblity for such transport.\n\nOne of the MTD (S) must be surrendered ,duly endorsed exchange for the goods in witness where of the original MTD all of this tenor & date have been singed in the number indicated below one of which being accompolished the other (s) to be void.';

const RECEIVED_17 =
  'RECEIVED in apparent external good order and condition except as otherwise stated the total number of Containers or other packages or units enumerated below for transportation from the Place of Receipt to the Place of Delivery subject to the terms hereof. One of the signed Bill of Lading must be surrendered duly endorsed in exchanged for the Goods or delivery order on presentation of the document (duly endorsed) to the carrier by or on behalf of the Holder and rights and liabilities arising in accordance with the terms hereof shall (without prejudice to any rule of common law or statute rendering them binding on the Merchant) become binding in all respects between the Carrier and the Merchant.';

const RECEIVED_18 =
  'RECEIVED by the CARRIER the Goods as specified above in apparent good order and condition unless otherwise stated, to be transported to such place as agreed, authorised or permitted herein and subject to all the terms and conditions appearing on the front and reverse of this Bill of Lading to which the Merchant agrees by accepting this Bill of Lading, any local privileges and customs notwithstanding.\n\nThe particulars given above as stated by the shipper and the weight, measure, quantity, condition, contents and value of the Goods are unknown to the Carrier.\n\nIn WITNESS whereof one (1) original Bill of Lading have been signed if not otherwise stated below, the same being accomplished the other(s), if any, to be void. one (1) original Bill of Lading must be surrendered duly endorsed in exchange for the Goods or delivery order.';

const JURISDICTION_18 =
  'JURISDICTION AND LAW CLAUSE\nThe Contract evidenced by or contained in this BILL OF LADING is governed by the law of UAE and any claim or dispute arising hereunder or in connection herewith shall be determined by the court in UAE and no other Court.';

export function resolveHblDraft1618FamilyVariant(
  code: string,
): HblDraft1618FamilyVariant | null {
  if (isHblDraftFormat16Code(code)) return '16';
  if (isHblDraftFormat17Code(code)) return '17';
  if (isHblDraftFormat18Code(code)) return '18';
  return null;
}

export function isHblDraft1618FamilyCode(code: string): boolean {
  return resolveHblDraft1618FamilyVariant(code) !== null;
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
    hblNo: data.hblNo || data.hawbNo || 'HBL-SAMPLE-1618',
    referenceNo: data.referenceNo || 'BK-SAMPLE-1618',
    jobNumber: data.jobNumber || 'JOB-SAMPLE-1618',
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

function sealCtrCol(src: InvoiceFormatPdfData): string {
  const seal = t(src.sealNo);
  return [
    t(src.containerNo) ? `${t(src.containerNo)} - ${t(src.containerType)}` : '',
    seal ? `Actual Seal : ${seal}` : '',
    seal ? `Custom Seal : ${seal}` : '',
    seal ? `Manifest Seal : ${seal}` : '',
    seal ? `Line Seal : ${seal}` : '',
  ]
    .filter(Boolean)
    .join('\n');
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

function drawLetterheadBand(
  page: PDFPage,
  fonts: Fonts,
  logo: EmbeddedPdfLogo,
  org: OrgBlock,
  x: number,
  top: number,
  w: number,
  h: number,
  regLabel: string,
): void {
  const { font, bold } = fonts;
  page.drawRectangle({
    x,
    y: top - h,
    width: w,
    height: h,
    borderColor: RULE,
    borderWidth: 0.65,
  });
  const logoH = logo?.image ? Math.min(logo.height, 42) : 0;
  const logoW = logo?.image ? Math.min(logo.width, 100) : 0;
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
      org.phone ? `TEL: ${org.phone}` : '',
      org.email ? `EMAIL: ${org.email}` : '',
    ]).join('\n'),
    BODY,
    w - logoW - 14,
  );
  let cy = top - 8;
  hub.forEach((line) => {
    page.drawText(line, { x: x + 4, y: cy - BODY, size: BODY, font, color: INK });
    cy -= LINE_H;
  });
  page.drawText(regLabel, {
    x: x + 4,
    y: Math.max(top - h + 6, cy - LABEL - 2),
    size: LABEL,
    font: bold,
    color: MUTED,
  });
}

async function draw16(ctx: DrawCtx): Promise<Blob> {
  const { pdf, fonts, logo, src, org, printedBy, printedDate } = ctx;
  const { font, bold } = fonts;
  const flow = new PdfFlow({
    pdf,
    pageSize: [PAGE_W, PAGE_H],
    inset: INSET,
    floor: FLOOR,
    continuationHeader: (page) =>
      drawContinuationHeader(page, org, fonts, 'MULTIMODAL TRANSPORT DOCUMENT', {
        pageW: PAGE_W,
        pageH: PAGE_H,
        margin: MARGIN,
        inset: INSET,
      }),
  });

  flow.begin((page) => {
    const top = PAGE_H - INSET - 4;
    page.drawText('MULTIMODAL TRANSPORT DOCUMENT', {
      x: MARGIN,
      y: top - 12,
      size: 11,
      font: bold,
      color: NAVY,
    });
    page.drawText('DRAFT', {
      x: PAGE_W - MARGIN - measure(bold, 'DRAFT', 10),
      y: top - 12,
      size: 10,
      font: bold,
      color: INK,
    });
    return top - 28;
  });

  const leftW = CONTENT_W * 0.55;
  const rightW = CONTENT_W - leftW;
  const shipper = cleanLines(src.shipperLines).join('\n');
  const consignee = cleanLines(src.consigneeLines).join('\n');
  const notify = cleanLines(src.notifyLines).join('\n');
  const mtd = t(src.hblNo || src.hawbNo);
  const ref = t(src.referenceNo || src.jobNumber);

  {
    flow.ensure(56);
    const page = flow.page;
    const top = flow.y;
    const h = boxedParty(page, fonts, MARGIN, top, leftW, 'Consignor', shipper, { minH: 48 });
    page.drawRectangle({
      x: MARGIN + leftW,
      y: top - h,
      width: rightW,
      height: h,
      borderColor: RULE,
      borderWidth: 0.65,
    });
    page.drawText('MTD Number', {
      x: MARGIN + leftW + 4,
      y: top - LABEL - 1,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    wrapLines(bold, mtd, META, rightW - 10).forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN + leftW + 4,
        y: top - LABEL - 4 - META - i * LINE_H,
        size: META,
        font: bold,
        color: INK,
      });
    });
    const refY = top - LABEL - 4 - META - LINE_H - 6;
    page.drawText('Shipment Reference No.', {
      x: MARGIN + leftW + 4,
      y: refY,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    wrapLines(font, ref, BODY, rightW - 10).forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN + leftW + 4,
        y: refY - LABEL - 2 - i * LINE_H,
        size: BODY,
        font,
        color: INK,
      });
    });
    flow.consume(h);
  }

  {
    const logoH = logo?.image ? Math.min(logo.height, 42) : 0;
    const letterH = Math.max(52, 8 + logoH + 24);
    flow.ensure(letterH);
    const page = flow.page;
    const top = flow.y;
    const h = boxedParty(page, fonts, MARGIN, top, leftW, 'Consignee (or Order)', consignee, {
      minH: letterH,
    });
    const bandH = Math.max(h, letterH);
    drawLetterheadBand(
      page,
      fonts,
      logo,
      org,
      MARGIN + leftW,
      top,
      rightW,
      bandH,
      'Reg. No. :',
    );
    flow.consume(bandH);
  }

  {
    flow.ensure(90);
    const page = flow.page;
    const top = flow.y;
    const nH = boxedParty(page, fonts, MARGIN, top, leftW, 'Notify Address', notify, {
      minH: 56,
    });
    const legalLines = wrapLines(font, TAKEN_16, 5.2, rightW - 8);
    const h = Math.max(nH, Math.min(8 + legalLines.length * 6.2 + 4, 140));
    page.drawRectangle({
      x: MARGIN + leftW,
      y: top - h,
      width: rightW,
      height: h,
      borderColor: RULE,
      borderWidth: 0.65,
    });
    legalLines.slice(0, Math.floor((h - 8) / 6.2)).forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN + leftW + 4,
        y: top - 8 - 5.2 - i * 6.2,
        size: 5.2,
        font,
        color: INK,
      });
    });
    flow.consume(h);
  }

  const vessel = vesselParts(src);
  const receipt = t(src.placeOfReceipt || src.pol);
  const loading = t(src.portOfLoading || src.pol);
  const discharge = t(src.portOfDischarge || src.pod);
  const delivery = t(src.placeOfDelivery || src.pod);
  const move = t(src.loadType) || 'SEA';

  {
    const w = [CONTENT_W * 0.5, CONTENT_W * 0.5];
    const h = metaH(fonts, [receipt, loading], w);
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, h, 'Place of Acceptance', receipt);
    drawMetaCell(flow.page, fonts, MARGIN + w[0]!, flow.y, w[1]!, h, 'Port of Loading', loading);
    flow.consume(h);
  }
  {
    const w = [CONTENT_W * 0.28, CONTENT_W * 0.28, CONTENT_W * 0.22, CONTENT_W * 0.22];
    const h = metaH(fonts, [discharge, delivery, move, ''], w);
    flow.ensure(h);
    let x = MARGIN;
    (
      [
        ['Port of Discharge', discharge],
        ['Place of Delivery', delivery],
        ['Modes / Means of Transport', move],
        ['Rout / Place of Transhipment', ''],
      ] as Array<[string, string]>
    ).forEach(([lab, val], i) => {
      drawMetaCell(flow.page, fonts, x, flow.y, w[i]!, h, lab, val);
      x += w[i]!;
    });
    flow.consume(h);
  }
  {
    const h = metaH(fonts, [vessel.combined], [CONTENT_W]);
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, CONTENT_W, h, 'Vessel & Voyage No.', vessel.combined);
    flow.consume(h);
  }

  drawTable(
    flow,
    {
      x: MARGIN,
      widths: [0.2, 0.16, 0.36, 0.14, 0.14].map((s) => CONTENT_W * s),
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
      'Container No.(s)',
      'Marks and Numbers',
      'Number of Packages, Kinds of Packages, general description of goods',
      'Gross Weight',
      'Measurment M3',
    ],
    [
      {
        cells: [
          sealCtrCol(src),
          t(src.marks) || 'NIL MARKS',
          `SAID TO CONTAIN / WEIGHT & MEASURE\n${cargoDesc(src)}`,
          [
            withUnit(src.grossWeight || '', 'KGS'),
            t(src.netWeight) ? `Net Weight : ${withUnit(src.netWeight, 'KGS')}` : '',
          ]
            .filter(Boolean)
            .join('\n'),
          withUnit(src.measurement || '', 'CBM'),
        ],
      },
    ],
    fonts,
  );

  flow.consume(4);
  drawParagraph(flow, 'Particulars above furnished by Consignor / Consignee', {
    font,
    size: HDR,
    x: MARGIN,
    width: CONTENT_W,
    lineH: 7,
    color: MUTED,
    gap: 4,
  });

  const freight = normalizeFreight(src.freightTermsNote || src.incoterm || '');
  const payable = t(src.freightPayableAt) || loading;
  const issue = [t(src.executedAt), t(src.invoiceDate || src.executedOn)].filter(Boolean).join(' ');
  {
    const w = [CONTENT_W * 0.25, CONTENT_W * 0.25, CONTENT_W * 0.25, CONTENT_W * 0.25];
    const h = metaH(fonts, [freight, payable, t(src.numberOfBls), issue], w);
    flow.ensure(h);
    let x = MARGIN;
    (
      [
        ['Freight Amount', freight],
        ['Freight Payable at', payable],
        ['Number of Original MTD(s)', t(src.numberOfBls)],
        ['Place and Date of issue', issue],
      ] as Array<[string, string]>
    ).forEach(([lab, val], i) => {
      drawMetaCell(flow.page, fonts, x, flow.y, w[i]!, h, lab, val);
      x += w[i]!;
    });
    flow.consume(h);
  }

  {
    const w = [CONTENT_W * 0.55, CONTENT_W * 0.45];
    flow.ensure(44);
    const page = flow.page;
    const top = flow.y;
    const oH = boxedParty(page, fonts, MARGIN, top, w[0]!, 'Other Particulars (if any)', '', {
      minH: 40,
    });
    page.drawRectangle({
      x: MARGIN + w[0]!,
      y: top - oH,
      width: w[1]!,
      height: oH,
      borderColor: RULE,
      borderWidth: 0.65,
    });
    page.drawText(`FOR ${org.company.toUpperCase()}`.slice(0, 36), {
      x: MARGIN + w[0]! + 4,
      y: top - 16,
      size: BODY,
      font: bold,
      color: INK,
    });
    page.drawText('Authorised Signatory', {
      x: MARGIN + w[0]! + 4,
      y: top - oH + 10,
      size: HDR,
      font,
      color: MUTED,
    });
    flow.consume(oH);
  }

  drawParagraph(flow, 'Weight and measurement of container not to be included', {
    font,
    size: HDR,
    x: MARGIN,
    width: CONTENT_W,
    lineH: 7,
    color: MUTED,
    gap: 1,
  });
  drawParagraph(flow, '(TERMS CONTINUED ON BACK HEREOF)', {
    font,
    size: HDR,
    x: MARGIN,
    width: CONTENT_W,
    lineH: 7,
    color: MUTED,
    gap: 2,
  });

  stampFooter(flow, fonts, printedBy, printedDate);
  const bytes = await pdf.save();
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}

async function draw17(ctx: DrawCtx): Promise<Blob> {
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
      const lw = Math.min(logo.width, 90);
      const lh = Math.min(logo.height, 40);
      page.drawImage(logo.image, {
        x: PAGE_W - MARGIN - lw,
        y: top - lh,
        width: lw,
        height: lh,
      });
    }
    return top - (logo?.image ? Math.min(logo.height, 40) + 8 : 8);
  });

  const leftW = CONTENT_W * 0.52;
  const rightW = CONTENT_W - leftW;
  const shipper = cleanLines(src.shipperLines).join('\n');
  const consignee = cleanLines(src.consigneeLines).join('\n');
  const notify = cleanLines(src.notifyLines).join('\n');
  const bl = t(src.hblNo || src.hawbNo);
  const agent = deliveryAgent(org);

  {
    flow.ensure(52);
    const page = flow.page;
    const top = flow.y;
    const h = boxedParty(page, fonts, MARGIN, top, leftW, 'Shipper', shipper, { minH: 44 });
    page.drawRectangle({
      x: MARGIN + leftW,
      y: top - h,
      width: rightW,
      height: h,
      borderColor: RULE,
      borderWidth: 0.65,
    });
    page.drawText(`B/L No. ${bl}`.slice(0, 40), {
      x: MARGIN + leftW + 4,
      y: top - LABEL - 4,
      size: META,
      font: bold,
      color: INK,
    });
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
    flow.ensure(100);
    const page = flow.page;
    const top = flow.y;
    const nH = boxedParty(page, fonts, MARGIN, top, leftW, 'Notify Party', notify, { minH: 56 });
    const title = 'BILL OF LADING';
    const legalLines = wrapLines(font, RECEIVED_17, 5.2, rightW - 8);
    const h = Math.max(nH, 18 + legalLines.length * 6.2 + 8, 90);
    page.drawRectangle({
      x: MARGIN + leftW,
      y: top - h,
      width: rightW,
      height: h,
      borderColor: RULE,
      borderWidth: 0.65,
    });
    page.drawText(title, {
      x: MARGIN + leftW + (rightW - measure(bold, title, 9)) / 2,
      y: top - 12,
      size: 9,
      font: bold,
      color: NAVY,
    });
    legalLines.slice(0, Math.floor((h - 20) / 6.2)).forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN + leftW + 4,
        y: top - 20 - 5.2 - i * 6.2,
        size: 5.2,
        font,
        color: INK,
      });
    });
    flow.consume(h);
  }

  const vessel = vesselParts(src);
  const receipt = t(src.placeOfReceipt || src.pol);
  const loading = t(src.portOfLoading || src.pol);
  const discharge = t(src.portOfDischarge || src.pod);
  const delivery = t(src.placeOfDelivery || src.pod);
  const freight = normalizeFreight(src.freightTermsNote || src.incoterm || '');

  {
    const w = [CONTENT_W * 0.28, CONTENT_W * 0.28, CONTENT_W * 0.28, CONTENT_W * 0.16];
    const h = metaH(fonts, [vessel.combined, receipt, loading, t(src.numberOfBls)], w);
    flow.ensure(h);
    let x = MARGIN;
    (
      [
        ['Vessel', vessel.combined],
        ['Place of Receipt', receipt],
        ['Port of Loading', loading],
        ['Number of original Bs/L', t(src.numberOfBls)],
      ] as Array<[string, string]>
    ).forEach(([lab, val], i) => {
      drawMetaCell(flow.page, fonts, x, flow.y, w[i]!, h, lab, val);
      x += w[i]!;
    });
    flow.consume(h);
  }
  {
    const w = [CONTENT_W * 0.28, CONTENT_W * 0.28, CONTENT_W * 0.28, CONTENT_W * 0.16];
    const h = metaH(fonts, [discharge, delivery, delivery, freight], w);
    flow.ensure(h);
    let x = MARGIN;
    (
      [
        ['Port of Discharge', discharge],
        ['Port of Delivery', delivery],
        ['Final Destination', delivery],
        ['Freight and Charges Payable at', freight],
      ] as Array<[string, string]>
    ).forEach(([lab, val], i) => {
      drawMetaCell(flow.page, fonts, x, flow.y, w[i]!, h, lab, val);
      x += w[i]!;
    });
    flow.consume(h);
  }

  const marksCol = [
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
      widths: [0.22, 0.16, 0.34, 0.14, 0.14].map((s) => CONTENT_W * s),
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
      'Mark and Numbers',
      'Numbers and Type of package',
      'Description of goods',
      'Weight kilos',
      'Measurement M3',
    ],
    [
      {
        cells: [
          marksCol,
          pkgs(src),
          `SHIPPER'S LOAD STOW COUNT WEIGH AND SEAL\nSAID TO CONTAIN\n${cargoDesc(src)}`,
          withUnit(src.grossWeight || '', 'KGS') || 'SAID TO WEIGH',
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
    `TOTAL NUMBER OF CONTAINERS OR PACKAGES (IN WORDS) ${pkgs(src)} ONLY`,
    {
      font: bold,
      size: BODY,
      x: MARGIN,
      width: CONTENT_W,
      lineH: LINE_H,
      gap: 2,
    },
  );
  drawParagraph(
    flow,
    `Conatiner Nos. ONE(${type ? `1X${type}` : ''}) CONTAINER ONLY`,
    {
      font: bold,
      size: BODY,
      x: MARGIN,
      width: CONTENT_W * 0.55,
      lineH: LINE_H,
      gap: 2,
    },
  );
  drawParagraph(flow, `SHIPPED ON THE BOARD THE VESSEL DATE ${sob}`, {
    font: bold,
    size: BODY,
    x: MARGIN,
    width: CONTENT_W,
    lineH: LINE_H,
    gap: 4,
  });

  {
    const w = [CONTENT_W * 0.55, CONTENT_W * 0.45];
    flow.ensure(56);
    const page = flow.page;
    const top = flow.y;
    const aH = boxedParty(page, fonts, MARGIN, top, w[0]!, 'Delivery Agent', agent, {
      minH: 48,
    });
    page.drawRectangle({
      x: MARGIN + w[0]!,
      y: top - aH,
      width: w[1]!,
      height: aH,
      borderColor: RULE,
      borderWidth: 0.65,
    });
    page.drawText(`For ${org.company}`.slice(0, 36), {
      x: MARGIN + w[0]! + 4,
      y: top - 16,
      size: BODY,
      font: bold,
      color: INK,
    });
    page.drawText('As Agents', {
      x: MARGIN + w[0]! + 4,
      y: top - aH + 12,
      size: HDR,
      font,
      color: MUTED,
    });
    flow.consume(aH);
  }

  const issue = [t(src.executedAt), t(src.invoiceDate || src.executedOn)].filter(Boolean).join(' ');
  const payable = t(src.freightPayableAt) || loading;
  {
    const w = [CONTENT_W * 0.4, CONTENT_W * 0.3, CONTENT_W * 0.3];
    const h = metaH(fonts, [issue, t(src.invoiceDate || src.executedOn), payable], w);
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, h, 'signed at', t(src.executedAt));
    drawMetaCell(
      flow.page,
      fonts,
      MARGIN + w[0]!,
      flow.y,
      w[1]!,
      h,
      'Date',
      t(src.invoiceDate || src.executedOn),
    );
    drawMetaCell(
      flow.page,
      fonts,
      MARGIN + w[0]! + w[1]!,
      flow.y,
      w[2]!,
      h,
      'Charges payable at',
      payable,
    );
    flow.consume(h);
  }

  flow.breakPage();
  drawParagraph(flow, 'TERMS AND CONDITIONS FOR CARRIAGE', {
    font: bold,
    size: 10,
    x: MARGIN,
    width: CONTENT_W,
    lineH: 12,
    color: NAVY,
    gap: 2,
  });
  drawParagraph(flow, `${org.company.toUpperCase()} – BILL OF LADING`, {
    font: bold,
    size: BODY,
    x: MARGIN,
    width: CONTENT_W,
    lineH: LINE_H,
    gap: 4,
  });
  drawParagraph(
    flow,
    'GENERAL PROVISIONS — Applicability, Definitions (Carrier / Merchant), Carrier\'s Tariff, Time Bar, Law and Jurisdiction, Sub-contracting, Methods and Routes of Transportation, Carrier\'s Responsibility, Amount of Compensation, Description of Goods, Freight and Lien, and related clauses continue on the reverse of this Bill of Lading. The Merchant expressly accepts all terms printed hereon and on the reverse.',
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

async function draw18(ctx: DrawCtx): Promise<Blob> {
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
    if (logo?.image) {
      const lw = Math.min(logo.width, 80);
      const lh = Math.min(logo.height, 36);
      page.drawImage(logo.image, {
        x: PAGE_W - MARGIN - lw,
        y: top - 18 - lh,
        width: lw,
        height: lh,
      });
      return top - 18 - lh - 6;
    }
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
    page.drawText('BOOKING NO. :', {
      x: MARGIN + leftW + 4,
      y: top - LABEL - 1,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    page.drawText(booking.slice(0, 28), {
      x: MARGIN + leftW + 4,
      y: top - LABEL - 4 - META,
      size: META,
      font: bold,
      color: INK,
    });
    page.drawText('Bill of Lading No. :', {
      x: MARGIN + leftW + 4,
      y: top - LABEL - 4 - META - LINE_H - 6,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    page.drawText(bl.slice(0, 28), {
      x: MARGIN + leftW + 4,
      y: top - LABEL - 4 - META - LINE_H - 6 - LABEL - 2,
      size: BODY,
      font: bold,
      color: INK,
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
        'Consignee        (if "to order" so indicate)',
        consignee,
        { minH: 44 },
      ),
    );
  }

  {
    flow.ensure(70);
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
      { minH: 56 },
    );
    page.drawRectangle({
      x: MARGIN + leftW,
      y: top - nH,
      width: rightW,
      height: nH,
      borderColor: RULE,
      borderWidth: 0.65,
    });
    page.drawText('Trade License No.:', {
      x: MARGIN + leftW + 4,
      y: top - LABEL - 1,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    page.drawText('Commercial Register No.:', {
      x: MARGIN + leftW + 4,
      y: top - LABEL - LINE_H - 8,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    page.drawText('Ocean Bill of Lading', {
      x: MARGIN + leftW + 4,
      y: top - LABEL - LINE_H * 2 - 16,
      size: BODY,
      font: bold,
      color: NAVY,
    });
    flow.consume(nH);
  }

  {
    flow.ensure(48);
    const page = flow.page;
    const top = flow.y;
    const w = [CONTENT_W * 0.4, CONTENT_W * 0.6];
    const pre = metaH(fonts, [t(src.preCarriage), t(src.placeOfReceipt || src.pol)], w);
    const hh = Math.max(pre, 40);
    drawMetaCell(page, fonts, MARGIN, top, w[0]!, hh, 'Pre-Carriage by', t(src.preCarriage));
    drawMetaCell(
      page,
      fonts,
      MARGIN + w[0]!,
      top,
      w[1]!,
      hh,
      'Place of Receipt',
      t(src.placeOfReceipt || src.pol),
    );
    flow.consume(hh);
  }

  const vessel = vesselParts(src);
  const loading = t(src.portOfLoading || src.pol);
  const discharge = t(src.portOfDischarge || src.pod);
  const delivery = t(src.placeOfDelivery || src.pod);

  {
    flow.ensure(90);
    const page = flow.page;
    const top = flow.y;
    const leftMeta = CONTENT_W * 0.55;
    const rightMeta = CONTENT_W - leftMeta;
    const row1 = metaH(fonts, [vessel.combined, loading], [leftMeta * 0.5, leftMeta * 0.5]);
    const row2 = metaH(fonts, [discharge, delivery], [leftMeta * 0.5, leftMeta * 0.5]);
    const agentH = boxedParty(
      page,
      fonts,
      MARGIN + leftMeta,
      top,
      rightMeta,
      'Agent at Destination',
      agent,
      { minH: row1 + row2 + 28 },
    );
    const leftH = row1 + row2 + 28;
    const bandH = Math.max(agentH, leftH);
    drawMetaCell(page, fonts, MARGIN, top, leftMeta * 0.5, row1, 'Vessel / Voy No.', vessel.combined);
    drawMetaCell(
      page,
      fonts,
      MARGIN + leftMeta * 0.5,
      top,
      leftMeta * 0.5,
      row1,
      'Port of Loading',
      loading,
    );
    drawMetaCell(
      page,
      fonts,
      MARGIN,
      top - row1,
      leftMeta * 0.5,
      row2,
      'Port of Discharge',
      discharge,
    );
    drawMetaCell(
      page,
      fonts,
      MARGIN + leftMeta * 0.5,
      top - row1,
      leftMeta * 0.5,
      row2,
      'Place of Delivery',
      delivery,
    );
    page.drawRectangle({
      x: MARGIN,
      y: top - bandH,
      width: leftMeta,
      height: bandH - row1 - row2,
      borderColor: RULE,
      borderWidth: 0.55,
    });
    page.drawText('Excess Value Declaration:Refer to', {
      x: MARGIN + 3,
      y: top - row1 - row2 - LABEL - 2,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    page.drawText('clause 6(4)B+C on Reverse side', {
      x: MARGIN + 3,
      y: top - row1 - row2 - LABEL - LINE_H - 2,
      size: HDR,
      font,
      color: INK,
    });
    flow.consume(bandH);
  }

  const marksCol = [
    'MARKS & NUMBERS',
    t(src.marks) || 'NIL MARKS',
    '',
    'CONTAINER NO / SEAL NO',
    t(src.containerNo) ? `${t(src.containerNo)} / ${t(src.sealNo)}` : '',
  ]
    .filter((x, i, a) => x || a[i - 1])
    .join('\n');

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

  flow.consume(4);
  {
    const w = [CONTENT_W * 0.28, CONTENT_W * 0.72];
    flow.ensure(90);
    const page = flow.page;
    const top = flow.y;
    const leftH = boxedParty(page, fonts, MARGIN, top, w[0]!, 'Type of Service', t(src.loadType) || 'FCL', {
      minH: 40,
    });
    const legalLines = wrapLines(font, RECEIVED_18, 5.2, w[1]! - 8);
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

  drawParagraph(flow, JURISDICTION_18, {
    font,
    size: 5.5,
    x: MARGIN,
    width: CONTENT_W * 0.55,
    lineH: 6.8,
    color: INK,
    gap: 4,
  });

  const freight = normalizeFreight(src.freightTermsNote || src.incoterm || '');
  const payable = t(src.freightPayableAt) || loading;
  const issue = t(src.invoiceDate || src.executedOn);
  {
    const w = [CONTENT_W * 0.5, CONTENT_W * 0.5];
    const h = metaH(fonts, [payable, issue], w);
    flow.ensure(h + 40);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, h, 'Freight Payable at', payable || freight);
    drawMetaCell(flow.page, fonts, MARGIN + w[0]!, flow.y, w[1]!, h, 'Place and Date of issue', issue);
    flow.consume(h);
  }
  {
    const w = [CONTENT_W * 0.5, CONTENT_W * 0.5];
    flow.ensure(48);
    const page = flow.page;
    const top = flow.y;
    const oH = Math.max(
      metaH(fonts, [t(src.numberOfBls)], [w[0]!]),
      44,
    );
    drawMetaCell(page, fonts, MARGIN, top, w[0]!, oH, 'No. of Original Bs/L', t(src.numberOfBls));
    page.drawRectangle({
      x: MARGIN + w[0]!,
      y: top - oH,
      width: w[1]!,
      height: oH,
      borderColor: RULE,
      borderWidth: 0.65,
    });
    page.drawText('Signed on Behalf of the Carrier', {
      x: MARGIN + w[0]! + 4,
      y: top - LABEL - 1,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    page.drawText('By :', {
      x: MARGIN + w[0]! + 4,
      y: top - LABEL - LINE_H - 4,
      size: BODY,
      font,
      color: INK,
    });
    page.drawText('Authorise Signatory', {
      x: MARGIN + w[0]! + 4,
      y: top - oH + 10,
      size: HDR,
      font,
      color: MUTED,
    });
    flow.consume(oH);
  }

  stampFooter(flow, fonts, printedBy, printedDate);
  const bytes = await pdf.save();
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}

/**
 * HBL Draft Report Format 16 / 17 / 18 — dedicated growing-cell faces.
 * Skips measured fixed-slot stamps that truncate parties/cargo.
 */
export async function generateHblDraftFormat1618FamilyPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  const variant = resolveHblDraft1618FamilyVariant(code);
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
  if (variant === '16') return draw16(ctx);
  if (variant === '17') return draw17(ctx);
  return draw18(ctx);
}

export {
  HBL_DRAFT_FORMAT_16_CODE,
  HBL_DRAFT_FORMAT_17_CODE,
  HBL_DRAFT_FORMAT_18_CODE,
  isHblDraftFormat16Code,
  isHblDraftFormat17Code,
  isHblDraftFormat18Code,
};
