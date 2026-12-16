import { PDFDocument, StandardFonts, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import type { EmbeddedPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import {
  HBL_DRAFT_FORMAT_9_CODE,
  isHblDraftFormat9Code,
} from '../templates/official/hblDraftFormat9/hblDraftFormat9.types';
import {
  HBL_DRAFT_FORMAT_10_CODE,
  isHblDraftFormat10Code,
} from '../templates/official/hblDraftFormat10/hblDraftFormat10.types';
import {
  HBL_DRAFT_FORMAT_11_CODE,
  isHblDraftFormat11Code,
} from '../templates/official/hblDraftFormat11/hblDraftFormat11.types';
import {
  HBL_DRAFT_FORMAT_12_CODE,
  isHblDraftFormat12Code,
} from '../templates/official/hblDraftFormat12/hblDraftFormat12.types';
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

export type HblDraft912FamilyVariant = '9' | '10' | '11' | '12';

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

const TAKEN_10 =
  'Taken in charge in apparently good condition hereinat the place of receipt for transport and delivery as mentioned above, unless otherwise stated. The MTO in accordance with the provisions contained in the MTD undertakes to perform or to procure the performance of the multimodal transport from the place at which the goods are taken in charge, to the place designated for delivery and assumes responsibility for such transport.\n\nOne of the MTD (S) must be surrendered, duly endorsed in exchange for the goods. In witness where of the original MTD all of this tenure and date have been signed in the number indicated below one of which being accomplished the other(s) to be void.';

const RECEIVED_11 =
  'RECEIVED the goods in apparent good order and condition, as far as Ascertained by reasonable means of checking, as specified above unless Otherwise stated. The MTO, in accordance with and to the extent of the provisions contained in this MT Bill of Lading, and with liberty to sub-contract, undertakes to perform and/or in his own name to procure performance of the multimodal transport and the delivery of the goods, include all services related thereto, from the place and time of taking the goods in charge to the place and time of delivery and accepts responsibility for such transport and such services. One of the MT Bills of Lading must be surrendered duly endorsed in exchange for the goods or delivery order. IN WITNESS whereof MT Bill(s) of Lading has/have been signed in the number indicated below, one of which being accomplished the other(s) to be void.';

const POLESTAR_12 =
  'Received in apparent good order and condition for transportation from the place of receipt to the place of delivery subject to the terms and conditions of polestar (see reverse) as well as to the conditions and exceptions of the steamship companies, carriers, organisations or firms who have part in receiving, shipping, carrying, forwarding, storing, handling and delivery of the said goods. the above mentioned packages said to be marked and numbered as in the margin, weight, measurement, quality, contents and value unknown subject to the conditions contained in the bill of lading. the delivery will be effected at the above designated place of destination thereto via any route carriers designated by the forwarding agents. one original bill of lading duly endorsed must be surrendered to the above agent in exchange for the goods or the delivery order in witness whereof the number of original bill of lading stated above has been signed all of this tenor and data. one of which being accomplished the other to stand void';

const RECEIVED_9 =
  'Received by carrier from shipper in apparent good order and condition unless otherwise indicated herein, the goods or packages specified to be transported to such place as agreed subject to all terms and conditions appearing on the face and reverse of this Bill of Lading. IN WITHNESS HEREOF three(3) original Bills of Lading have been signed, one of which being accomplished the other(s) to be void.';

export function resolveHblDraft912FamilyVariant(
  code: string,
): HblDraft912FamilyVariant | null {
  if (isHblDraftFormat9Code(code)) return '9';
  if (isHblDraftFormat10Code(code)) return '10';
  if (isHblDraftFormat11Code(code)) return '11';
  if (isHblDraftFormat12Code(code)) return '12';
  return null;
}

export function isHblDraft912FamilyCode(code: string): boolean {
  return resolveHblDraft912FamilyVariant(code) !== null;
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
      : ['Sample Shipper LLC', 'Chennai Road 12', 'Chennai, India'],
    consigneeLines: data.consigneeLines?.length
      ? data.consigneeLines
      : ['Sample Consignee LLC', 'Jebel Ali Free Zone', 'Dubai, UAE'],
    notifyLines: data.notifyLines?.length
      ? data.notifyLines
      : ['Sample Notify LLC', 'Jebel Ali, UAE'],
    hblNo: data.hblNo || data.hawbNo || 'HBL-SAMPLE-912',
    referenceNo: data.referenceNo || 'BK-SAMPLE-912',
    jobNumber: data.jobNumber || 'JOB-SAMPLE-912',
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
  const labelH = LABEL + 4;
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

async function draw9(ctx: DrawCtx): Promise<Blob> {
  const { pdf, fonts, src, org, printedBy, printedDate } = ctx;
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
    page.drawText(org.company.slice(0, 40), {
      x: MARGIN,
      y: top - 10,
      size: BODY,
      font: bold,
      color: NAVY,
    });
    page.drawText('BILL OF LADING', {
      x: PAGE_W - MARGIN - measure(bold, 'BILL OF LADING', 11),
      y: top - 12,
      size: 11,
      font: bold,
      color: NAVY,
    });
    const sub = 'FOR COMBINED TRANSPORT OR PORT TO PORT SHIPMENT';
    page.drawText(sub, {
      x: PAGE_W - MARGIN - measure(font, sub, 6),
      y: top - 24,
      size: 6,
      font,
      color: MUTED,
    });
    return top - 36;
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
    const h = boxedParty(page, fonts, MARGIN, top, leftW, 'SHIPPER', shipper, { minH: 44 });
    page.drawRectangle({
      x: MARGIN + leftW,
      y: top - h,
      width: rightW,
      height: h,
      borderColor: RULE,
      borderWidth: 0.65,
    });
    const half = rightW / 2;
    page.drawText('DOCUMENT NUMBER', {
      x: MARGIN + leftW + 4,
      y: top - LABEL - 1,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    page.drawText('B/L NUMBER', {
      x: MARGIN + leftW + half + 4,
      y: top - LABEL - 1,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    page.drawText(bl.slice(0, 22), {
      x: MARGIN + leftW + 4,
      y: top - LABEL - 4 - META,
      size: META,
      font: bold,
      color: INK,
    });
    page.drawText(bl.slice(0, 22), {
      x: MARGIN + leftW + half + 4,
      y: top - LABEL - 4 - META,
      size: META,
      font: bold,
      color: INK,
    });
    flow.consume(h);
  }

  {
    flow.ensure(90);
    const page = flow.page;
    const top = flow.y;
    const cH = boxedParty(page, fonts, MARGIN, top, leftW, 'CONSIGNEE', consignee, { minH: 48 });
    const rightBody = `EXPORT REFERENCES\nDESTINATION AGENT:\n${agent}`;
    const aH = boxedParty(page, fonts, MARGIN + leftW, top, rightW, 'DESTINATION AGENT', agent, {
      minH: cH,
    });
    void rightBody;
    flow.consume(Math.max(cH, aH));
  }

  {
    flow.ensure(56);
    const page = flow.page;
    const top = flow.y;
    const nH = boxedParty(page, fonts, MARGIN, top, leftW, 'NOTIFY PARTY', notify, { minH: 48 });
    page.drawRectangle({
      x: MARGIN + leftW,
      y: top - nH,
      width: rightW,
      height: nH,
      borderColor: RULE,
      borderWidth: 0.65,
    });
    page.drawText('POINT(STATE) OF ORIGIN OR F T Z NUMBER', {
      x: MARGIN + leftW + 4,
      y: top - LABEL - 1,
      size: HDR,
      font: bold,
      color: MUTED,
    });
    page.drawText('EXPORT INSTRUCTIONS', {
      x: MARGIN + leftW + 4,
      y: top - LABEL - LINE_H - 6,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    flow.consume(nH);
  }

  const vessel = vesselParts(src);
  const receipt = t(src.placeOfReceipt || src.pol);
  const loading = t(src.portOfLoading || src.pol);
  const discharge = t(src.portOfDischarge || src.pod);
  const delivery = t(src.placeOfDelivery || src.pod);
  const move = t(src.loadType) || 'FCL';

  {
    const w = [CONTENT_W * 0.5, CONTENT_W * 0.5];
    const h = metaH(fonts, [t(src.preCarriage), receipt], w);
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, h, 'PRE-CARRIAGE BY', t(src.preCarriage));
    drawMetaCell(
      flow.page,
      fonts,
      MARGIN + w[0]!,
      flow.y,
      w[1]!,
      h,
      'PLACE OF RECEIPT BY PRE- CARRIER',
      receipt,
    );
    flow.consume(h);
  }
  {
    const w = [CONTENT_W * 0.34, CONTENT_W * 0.34, CONTENT_W * 0.32];
    const h = metaH(fonts, [vessel.combined, loading, ''], w);
    flow.ensure(h);
    drawMetaCell(
      flow.page,
      fonts,
      MARGIN,
      flow.y,
      w[0]!,
      h,
      'EXPORTING CARRIER VOYAGE#',
      vessel.combined,
    );
    drawMetaCell(flow.page, fonts, MARGIN + w[0]!, flow.y, w[1]!, h, 'PORT OF LOADING', loading);
    drawMetaCell(
      flow.page,
      fonts,
      MARGIN + w[0]! + w[1]!,
      flow.y,
      w[2]!,
      h,
      'LOADING FIER/TERMINAL',
      '',
    );
    flow.consume(h);
  }
  {
    const w = [CONTENT_W * 0.28, CONTENT_W * 0.28, CONTENT_W * 0.22, CONTENT_W * 0.22];
    const h = metaH(fonts, [discharge, delivery, move, 'Yes'], w);
    flow.ensure(h);
    let x = MARGIN;
    (
      [
        ['PORT OF DISCHARGE', discharge],
        ['PORT OF DELIVERY', delivery],
        ['TYPE OF MOVE', move],
        ['CONTAINERIZED', 'Yes'],
      ] as Array<[string, string]>
    ).forEach(([lab, val], i) => {
      drawMetaCell(flow.page, fonts, x, flow.y, w[i]!, h, lab, val);
      x += w[i]!;
    });
    flow.consume(h);
  }

  const marks = [
    t(src.containerNo) ? `${t(src.containerNo)} - SEAL NO : ${t(src.sealNo)} ${t(src.containerType)}` : '',
    t(src.marks) || 'NIL MARKS',
  ]
    .filter(Boolean)
    .join('\n');

  drawTable(
    flow,
    {
      x: MARGIN,
      widths: [0.2, 0.14, 0.38, 0.14, 0.14].map((s) => CONTENT_W * s),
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
      'MARKS AND NUMBERS',
      'NUMBER OF PACKAGES',
      'DESCRIPTION OF COMMODITIES in Schedule B detail',
      'GROSS WEIGHT',
      'Measurement',
    ],
    [
      {
        cells: [
          marks,
          pkgs(src),
          cargoDesc(src),
          withUnit(src.grossWeight || '', 'KGS'),
          withUnit(src.measurement || '', 'CBM'),
        ],
      },
    ],
    fonts,
  );

  flow.consume(2);
  drawParagraph(flow, `Net Weight : ${withUnit(src.netWeight || '', 'KGS')}`, {
    font,
    size: BODY,
    x: MARGIN + CONTENT_W * 0.7,
    width: CONTENT_W * 0.3,
    lineH: LINE_H,
    gap: 2,
  });
  const sob = t(src.shippedOnBoardDate || src.onBoardDate);
  drawParagraph(flow, 'DRAFT', {
    font: bold,
    size: 9,
    x: MARGIN + CONTENT_W * 0.55,
    width: CONTENT_W * 0.45,
    lineH: 10,
    gap: 1,
  });
  drawParagraph(flow, `SHIPPED ON BOARD:${sob.replace(/\s+/g, '')}`, {
    font: bold,
    size: BODY,
    x: MARGIN,
    width: CONTENT_W,
    lineH: LINE_H,
    gap: 2,
  });
  drawParagraph(
    flow,
    'Carrier has a policy against payment,solicitation,of reciept of any rebate,directly or indirectly,which would be unlawful under the United State Shipping act,1984 as amended',
    {
      font,
      size: 5,
      x: MARGIN,
      width: CONTENT_W,
      lineH: 6,
      color: MUTED,
      gap: 2,
    },
  );
  drawParagraph(flow, 'DECLARED VALUE READ CLAUSE 29 HEREOF CONCERNING EXTRA FREIGHT AND CARRIER\'S LIMITATION OF LIABILITY.', {
    font,
    size: HDR,
    x: MARGIN,
    width: CONTENT_W,
    lineH: 7,
    color: MUTED,
    gap: 4,
  });

  {
    const w = [CONTENT_W * 0.45, CONTENT_W * 0.55];
    flow.ensure(80);
    const page = flow.page;
    const top = flow.y;
    const freight = normalizeFreight(src.freightTermsNote || src.incoterm || '');
    const left = boxedParty(
      page,
      fonts,
      MARGIN,
      top,
      w[0]!,
      'FREIGHT RATES WEIGHTS AND/OR MEASUREMENTS',
      `SUBJECT TO CORRECTION\nPREPAID / COLLECT\nOCEAN FREIGHT\n${freight}`,
      { minH: 70 },
    );
    const rightLines = wrapLines(font, RECEIVED_9, 5.2, w[1]! - 8);
    const boxH = Math.max(left, 8 + rightLines.length * 6.2 + 4);
    page.drawRectangle({
      x: MARGIN + w[0]!,
      y: top - boxH,
      width: w[1]!,
      height: boxH,
      borderColor: RULE,
      borderWidth: 0.55,
    });
    rightLines.slice(0, Math.floor((boxH - 8) / 6.2)).forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN + w[0]! + 4,
        y: top - 8 - 5.2 - i * 6.2,
        size: 5.2,
        font,
        color: INK,
      });
    });
    flow.consume(boxH);
  }

  const issue = [t(src.executedAt), t(src.invoiceDate || src.executedOn)].filter(Boolean).join(' ');
  {
    const w = [CONTENT_W * 0.35, CONTENT_W * 0.35, CONTENT_W * 0.3];
    const h = metaH(fonts, [issue, org.company, 'AGENT FOR THE CARRIER'], w);
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, h, 'Issued At', issue);
    drawMetaCell(flow.page, fonts, MARGIN + w[0]!, flow.y, w[1]!, h, 'Issued By', org.company);
    drawMetaCell(
      flow.page,
      fonts,
      MARGIN + w[0]! + w[1]!,
      flow.y,
      w[2]!,
      h,
      'AGENT FOR THE CARRIER',
      '',
    );
    flow.consume(h);
  }
  drawParagraph(flow, 'FORM-OCEHBL08', {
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

async function draw10(ctx: DrawCtx): Promise<Blob> {
  const { pdf, fonts, logo, src, org, printedBy, printedDate } = ctx;
  const { font, bold } = fonts;
  const flow = new PdfFlow({
    pdf,
    pageSize: [PAGE_W, PAGE_H],
    inset: INSET,
    floor: FLOOR,
    continuationHeader: (page) =>
      drawContinuationHeader(page, org, fonts, 'MULTI- MODAL TRANSPORT DOCUMENT', {
        pageW: PAGE_W,
        pageH: PAGE_H,
        margin: MARGIN,
        inset: INSET,
      }),
  });

  flow.begin((page) => {
    const top = PAGE_H - INSET - 4;
    page.drawText('DRAFT', {
      x: PAGE_W - MARGIN - measure(bold, 'DRAFT', 11),
      y: top - 10,
      size: 11,
      font: bold,
      color: INK,
    });
    const title = 'MULTI- MODAL TRANSPORT DOCUMENT';
    page.drawText(title, {
      x: (PAGE_W - measure(bold, title, 11)) / 2,
      y: top - 24,
      size: 11,
      font: bold,
      color: NAVY,
    });
    return top - 40;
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
    const h = boxedParty(page, fonts, MARGIN, top, leftW, 'Shipper/Consignor', shipper, {
      minH: 48,
    });
    page.drawRectangle({
      x: MARGIN + leftW,
      y: top - h,
      width: rightW,
      height: h,
      borderColor: RULE,
      borderWidth: 0.65,
    });
    page.drawText('MTD No. :', {
      x: MARGIN + leftW + 4,
      y: top - LABEL - 1,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    page.drawText(mtd.slice(0, 28), {
      x: MARGIN + leftW + 4,
      y: top - LABEL - 4 - META,
      size: META,
      font: bold,
      color: INK,
    });
    page.drawText('SHIPMENT REFERENCE NO. :', {
      x: MARGIN + leftW + 4,
      y: top - LABEL - 4 - META - LINE_H - 6,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    page.drawText(ref.slice(0, 28), {
      x: MARGIN + leftW + 4,
      y: top - LABEL - 4 - META - LINE_H - 6 - LABEL - 2,
      size: BODY,
      font,
      color: INK,
    });
    if (logo?.image) {
      const lw = Math.min(logo.width, 70);
      const lh = Math.min(logo.height, 30);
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
    const top = flow.y;
    const h = boxedParty(flow.page, fonts, MARGIN, top, leftW, 'Consignee', consignee, {
      minH: 44,
    });
    const issuer = cleanLines([org.company, ...org.address.split(/\r?\n/).slice(0, 2)]).join('\n');
    boxedParty(flow.page, fonts, MARGIN + leftW, top, rightW, 'Issuer', issuer, { minH: h });
    flow.consume(h);
  }

  {
    flow.ensure(90);
    const page = flow.page;
    const top = flow.y;
    const nH = boxedParty(page, fonts, MARGIN, top, leftW, 'Notify Party', notify, { minH: 56 });
    const legalLines = wrapLines(font, TAKEN_10, 5.2, rightW - 8);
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
  const discharge = t(src.portOfDischarge || src.pod);
  const delivery = t(src.placeOfDelivery || src.pod);
  const payable = t(src.freightPayableAt) || t(src.portOfLoading || src.pol);

  {
    const w = [CONTENT_W * 0.5, CONTENT_W * 0.5];
    const h = metaH(fonts, [vessel.combined, receipt], w);
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, h, 'Vessel', vessel.combined);
    drawMetaCell(flow.page, fonts, MARGIN + w[0]!, flow.y, w[1]!, h, 'Place of Acceptance', receipt);
    flow.consume(h);
  }
  {
    const w = [CONTENT_W * 0.28, CONTENT_W * 0.28, CONTENT_W * 0.22, CONTENT_W * 0.22];
    const h = metaH(fonts, [delivery, discharge, '', payable], w);
    flow.ensure(h);
    let x = MARGIN;
    (
      [
        ['Port of Delivery', delivery],
        ['Port of Discharge', discharge],
        ['Date or period of delivery', ''],
        ['Freight and Charges Payable at', payable],
      ] as Array<[string, string]>
    ).forEach(([lab, val], i) => {
      drawMetaCell(flow.page, fonts, x, flow.y, w[i]!, h, lab, val);
      x += w[i]!;
    });
    flow.consume(h);
  }

  drawTable(
    flow,
    {
      x: MARGIN,
      widths: [0.16, 0.18, 0.38, 0.14, 0.14].map((s) => CONTENT_W * s),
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
      'Conatiner No(s)',
      'Number of packages,Kind of packages,general description of goods',
      'Gross weight',
      'Measurement M3',
    ],
    [
      {
        cells: [
          t(src.marks) || 'NIL MARKS',
          `${t(src.containerNo)} ${t(src.containerType)}`.trim(),
          `${pkgs(src)}\n${cargoDesc(src)}`,
          withUnit(src.grossWeight || '', 'KGS'),
          withUnit(src.measurement || '', 'CBM'),
        ],
      },
    ],
    fonts,
  );

  flow.consume(2);
  drawParagraph(flow, `Net Weight : ${withUnit(src.netWeight || '', 'KGS')}`, {
    font,
    size: BODY,
    x: MARGIN + CONTENT_W * 0.65,
    width: CONTENT_W * 0.35,
    lineH: LINE_H,
    gap: 2,
  });

  drawTable(
    flow,
    {
      x: MARGIN,
      widths: [0.22, 0.18, 0.2, 0.2, 0.2].map((s) => CONTENT_W * s),
      headerFill: PANEL_GREY,
      headerInk: INK,
      border: RULE,
      size: BODY,
      hdrSize: HDR,
      lineH: LINE_H,
      hdrLineH: 7,
      padX: 2,
      padY: 2,
      align: ['l', 'l', 'r', 'r', 'r'] as Align[],
    },
    ['Container No.', 'Seal No.', 'No. of Pcs', 'GR.WT/KGS', 'NT.WT/KGS'],
    [
      {
        cells: [
          t(src.containerNo),
          t(src.sealNo),
          t(src.pieces),
          withUnit(src.grossWeight || '', ''),
          withUnit(src.netWeight || '', ''),
        ],
      },
    ],
    fonts,
  );

  flow.consume(4);
  drawParagraph(flow, 'Particulars above furrnished by consignee/consignor', {
    font,
    size: HDR,
    x: MARGIN,
    width: CONTENT_W,
    lineH: 7,
    color: MUTED,
    gap: 2,
  });

  const freight = normalizeFreight(src.freightTermsNote || src.incoterm || '');
  const issue = [t(src.executedAt), t(src.invoiceDate || src.executedOn)].filter(Boolean).join(' ');
  {
    const w = [CONTENT_W * 0.25, CONTENT_W * 0.3, CONTENT_W * 0.2, CONTENT_W * 0.25];
    const h = metaH(fonts, [freight, payable, t(src.numberOfBls), issue], w);
    flow.ensure(h);
    let x = MARGIN;
    (
      [
        ['Freight Amount', freight],
        ['Freight payable at by consignor/ consignee', payable],
        ['Number of Original MTD', t(src.numberOfBls)],
        ['Place and Date of Issue', issue],
      ] as Array<[string, string]>
    ).forEach(([lab, val], i) => {
      drawMetaCell(flow.page, fonts, x, flow.y, w[i]!, h, lab, val);
      x += w[i]!;
    });
    flow.consume(h);
  }

  {
    const agent = deliveryAgent(org);
    const w = [CONTENT_W * 0.55, CONTENT_W * 0.45];
    flow.ensure(48);
    const page = flow.page;
    const top = flow.y;
    const aH = boxedParty(
      page,
      fonts,
      MARGIN,
      top,
      w[0]!,
      'Other particulars ( if any)/Delivery AgentPort',
      agent,
      { minH: 40 },
    );
    page.drawRectangle({
      x: MARGIN + w[0]!,
      y: top - aH,
      width: w[1]!,
      height: aH,
      borderColor: RULE,
      borderWidth: 0.65,
    });
    page.drawText('(Authorized Signatory)', {
      x: MARGIN + w[0]! + 4,
      y: top - aH + 10,
      size: HDR,
      font,
      color: MUTED,
    });
    flow.consume(aH);
  }

  drawParagraph(flow, 'Weight and measurement of container not be included', {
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

async function draw11(ctx: DrawCtx): Promise<Blob> {
  const { pdf, fonts, src, org, printedBy, printedDate } = ctx;
  const { font, bold } = fonts;
  const flow = new PdfFlow({
    pdf,
    pageSize: [PAGE_W, PAGE_H],
    inset: INSET,
    floor: FLOOR,
    continuationHeader: (page) =>
      drawContinuationHeader(page, org, fonts, 'Bill of Lading', {
        pageW: PAGE_W,
        pageH: PAGE_H,
        margin: MARGIN,
        inset: INSET,
      }),
  });

  flow.begin((page) => {
    const top = PAGE_H - INSET - 4;
    const title = 'Bill of Lading FOR COMBINED TRANSPORT OR PORT TO PORT SHIPMENT';
    wrapLines(bold, title, 9, CONTENT_W).forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN,
        y: top - 10 - i * 11,
        size: 9,
        font: bold,
        color: NAVY,
      });
    });
    return top - 36;
  });

  const leftW = CONTENT_W * 0.55;
  const rightW = CONTENT_W - leftW;
  const shipper = cleanLines(src.shipperLines).join('\n');
  const consignee = cleanLines(src.consigneeLines).join('\n');
  const notify = cleanLines(src.notifyLines).join('\n');
  const bl = t(src.hblNo || src.hawbNo);
  const agent = deliveryAgent(org);
  const vessel = vesselParts(src);

  {
    flow.ensure(52);
    const page = flow.page;
    const top = flow.y;
    const h = boxedParty(page, fonts, MARGIN, top, leftW, 'SHIPPER', shipper, { minH: 44 });
    page.drawRectangle({
      x: MARGIN + leftW,
      y: top - h,
      width: rightW,
      height: h,
      borderColor: RULE,
      borderWidth: 0.65,
    });
    page.drawText('BILL OF LADING NUMBER', {
      x: MARGIN + leftW + 4,
      y: top - LABEL - 1,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    page.drawText(bl.slice(0, 28), {
      x: MARGIN + leftW + 4,
      y: top - LABEL - 4 - META,
      size: META,
      font: bold,
      color: INK,
    });
    flow.consume(h);
  }

  {
    flow.ensure(56);
    const page = flow.page;
    const top = flow.y;
    const cH = boxedParty(page, fonts, MARGIN, top, leftW, 'CONSIGNEE OR ORDER', consignee, {
      minH: 48,
    });
    const issuer = cleanLines([org.company, ...org.address.split(/\r?\n/).slice(0, 2)]).join('\n');
    boxedParty(page, fonts, MARGIN + leftW, top, rightW, 'Issuer', issuer, { minH: cH });
    flow.consume(cH);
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
      'NOTIFY ADDRESS (Carrier not responsible for failure to notify:see clause 20(1) here of)',
      notify,
      { minH: 52 },
    );
    const aH = boxedParty(
      page,
      fonts,
      MARGIN + leftW,
      top,
      rightW,
      'APPLICATION FOR DELIVERY AT DESTINATION MUST BE MADE TO:',
      agent,
      { minH: nH },
    );
    flow.consume(Math.max(nH, aH));
  }

  const receipt = t(src.placeOfReceipt || src.pol);
  const loading = t(src.portOfLoading || src.pol);
  const discharge = t(src.portOfDischarge || src.pod);
  const delivery = t(src.placeOfDelivery || src.pod);

  {
    const w = [CONTENT_W * 0.5, CONTENT_W * 0.5];
    const h = metaH(fonts, [vessel.combined, vessel.voy || receipt], w);
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, h, 'OCEAN VESSEL', vessel.combined);
    drawMetaCell(flow.page, fonts, MARGIN + w[0]!, flow.y, w[1]!, h, 'VOYAGE NUMBER', vessel.voy);
    flow.consume(h);
  }
  {
    const w = [CONTENT_W * 0.5, CONTENT_W * 0.5];
    const h = metaH(fonts, [receipt, loading], w);
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, h, 'PLACE OF RECEIPT', receipt);
    drawMetaCell(flow.page, fonts, MARGIN + w[0]!, flow.y, w[1]!, h, 'PORT OF LOADING', loading);
    flow.consume(h);
  }
  {
    const w = [CONTENT_W * 0.28, CONTENT_W * 0.28, CONTENT_W * 0.22, CONTENT_W * 0.22];
    const freight = normalizeFreight(src.freightTermsNote || src.incoterm || '');
    const h = metaH(fonts, [discharge, delivery, freight, t(src.numberOfBls)], w);
    flow.ensure(h);
    let x = MARGIN;
    (
      [
        ['PORT OF DISCHARGE', discharge],
        ['PLACE OF DELIVERY', delivery],
        ['FREIGHT CHARGES', freight],
        ['NO. OF ORIGINAL / BL', t(src.numberOfBls)],
      ] as Array<[string, string]>
    ).forEach(([lab, val], i) => {
      drawMetaCell(flow.page, fonts, x, flow.y, w[i]!, h, lab, val);
      x += w[i]!;
    });
    flow.consume(h);
  }

  const marks = [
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
      'Container Nos, Seal Nos, Mark and Nos',
      'Number and kind of packages : description of goods',
      'Gross Weight(Kg)',
      'Volume',
    ],
    [
      {
        cells: [
          marks,
          cargoDesc(src),
          withUnit(src.grossWeight || '', 'KGS'),
          withUnit(src.measurement || '', 'CBM'),
        ],
      },
    ],
    fonts,
  );

  flow.consume(4);
  drawParagraph(flow, 'ABOVE PARTICULARS AS DECLARED BY SHIPPER', {
    font: bold,
    size: HDR,
    x: MARGIN,
    width: CONTENT_W,
    lineH: 7,
    color: MUTED,
    gap: 4,
  });

  {
    const w = [CONTENT_W * 0.4, CONTENT_W * 0.6];
    flow.ensure(90);
    const page = flow.page;
    const top = flow.y;
    const left = boxedParty(page, fonts, MARGIN, top, w[0]!, 'CHARGES', 'PREPAID\nCOLLECT', {
      minH: 70,
    });
    const rightLines = wrapLines(font, RECEIVED_11, 5.2, w[1]! - 8);
    const boxH = Math.max(left, Math.min(8 + rightLines.length * 6.2 + 4, 120));
    page.drawRectangle({
      x: MARGIN + w[0]!,
      y: top - boxH,
      width: w[1]!,
      height: boxH,
      borderColor: RULE,
      borderWidth: 0.55,
    });
    rightLines.slice(0, Math.floor((boxH - 8) / 6.2)).forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN + w[0]! + 4,
        y: top - 8 - 5.2 - i * 6.2,
        size: 5.2,
        font,
        color: INK,
      });
    });
    flow.consume(boxH);
  }

  const issue = [t(src.executedAt), t(src.invoiceDate || src.executedOn)].filter(Boolean).join(' ');
  {
    const w = [CONTENT_W * 0.5, CONTENT_W * 0.5];
    const h = metaH(fonts, [issue, 'As Agents for the carrier'], w);
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, h, 'PLACE AND DATE OF ISSUE', issue);
    drawMetaCell(
      flow.page,
      fonts,
      MARGIN + w[0]!,
      flow.y,
      w[1]!,
      h,
      'As Agents for the carrier',
      org.company,
    );
    flow.consume(h);
  }

  stampFooter(flow, fonts, printedBy, printedDate);
  const bytes = await pdf.save();
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}

async function draw12(ctx: DrawCtx): Promise<Blob> {
  const { pdf, fonts, logo, src, org, printedBy, printedDate } = ctx;
  const { font, bold } = fonts;
  const flow = new PdfFlow({
    pdf,
    pageSize: [PAGE_W, PAGE_H],
    inset: INSET,
    floor: FLOOR,
    continuationHeader: (page) =>
      drawContinuationHeader(page, org, fonts, 'Bill of Lading', {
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
    }
    return top - 8;
  });

  const leftW = CONTENT_W * 0.55;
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
    page.drawText('B/L No.', {
      x: MARGIN + leftW + 4,
      y: top - LABEL - 1,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    page.drawText(bl.slice(0, 28), {
      x: MARGIN + leftW + 4,
      y: top - LABEL - 4 - META,
      size: META,
      font: bold,
      color: INK,
    });
    flow.consume(h);
  }

  {
    flow.ensure(90);
    const page = flow.page;
    const top = flow.y;
    const cH = boxedParty(page, fonts, MARGIN, top, leftW, 'Consignee', consignee, { minH: 56 });
    const legalLines = wrapLines(font, POLESTAR_12, 5, rightW - 8);
    const h = Math.max(cH, Math.min(8 + legalLines.length * 6 + 4, 140));
    page.drawRectangle({
      x: MARGIN + leftW,
      y: top - h,
      width: rightW,
      height: h,
      borderColor: RULE,
      borderWidth: 0.65,
    });
    legalLines.slice(0, Math.floor((h - 8) / 6)).forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN + leftW + 4,
        y: top - 8 - 5 - i * 6,
        size: 5,
        font,
        color: INK,
      });
    });
    flow.consume(h);
  }

  {
    flow.ensure(56);
    const page = flow.page;
    const top = flow.y;
    const nH = boxedParty(page, fonts, MARGIN, top, leftW, 'Notify Party', notify, { minH: 48 });
    // continue legal already drawn; empty right or agent note
    page.drawRectangle({
      x: MARGIN + leftW,
      y: top - nH,
      width: rightW,
      height: nH,
      borderColor: RULE,
      borderWidth: 0.65,
    });
    flow.consume(nH);
  }

  const vessel = vesselParts(src);
  const receipt = t(src.placeOfReceipt || src.pol);
  const loading = t(src.portOfLoading || src.pol);
  const discharge = t(src.portOfDischarge || src.pod);
  const delivery = t(src.placeOfDelivery || src.pod);

  {
    const w = [CONTENT_W * 0.28, CONTENT_W * 0.32, CONTENT_W * 0.4];
    const h = metaH(fonts, [t(src.preCarriage), receipt, agent], w);
    flow.ensure(Math.max(h, 48));
    const hh = Math.max(h, 48);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, hh, 'Pre - carriage by', t(src.preCarriage));
    drawMetaCell(flow.page, fonts, MARGIN + w[0]!, flow.y, w[1]!, hh, 'Place of Receipt', receipt);
    boxedParty(
      flow.page,
      fonts,
      MARGIN + w[0]! + w[1]!,
      flow.y,
      w[2]!,
      'For delivery of goods please apply to:',
      agent,
      { minH: hh },
    );
    flow.consume(hh);
  }
  {
    const w = [CONTENT_W * 0.5, CONTENT_W * 0.5];
    const h = metaH(fonts, [vessel.combined, loading], w);
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, h, 'Ocean Vessel', vessel.combined);
    drawMetaCell(flow.page, fonts, MARGIN + w[0]!, flow.y, w[1]!, h, 'Port of Loading', loading);
    flow.consume(h);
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
  const marks = [
    t(src.containerNo) ? `${t(src.containerNo)} - ${t(src.containerType)}` : '',
    seal ? `Actual Seal : ${seal}` : '',
    seal ? `Custom Seal : ${seal}` : '',
    seal ? `Manifest Seal : ${seal}` : '',
    seal ? `Line Seal : ${seal}` : '',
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
      'MARKS & NUMBER',
      'Quandity & Kind of Packages',
      'DESCRIPTION OF PACKAGES AND GOODS',
      'Gross Weight KGS',
      'Measurement CBM',
    ],
    [
      {
        cells: [
          marks,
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
  drawParagraph(flow, 'DRAFT', {
    font: bold,
    size: 9,
    x: MARGIN + CONTENT_W * 0.4,
    width: CONTENT_W * 0.2,
    lineH: 10,
    gap: 2,
  });
  drawParagraph(
    flow,
    `Total Number of Containers or Packages (In words)  ONE(${type ? `1X${type}` : ''}) CONTAINER ONLY`,
    {
      font: bold,
      size: BODY,
      x: MARGIN,
      width: CONTENT_W,
      lineH: LINE_H,
      gap: 2,
    },
  );
  drawParagraph(flow, `ON BOARD : ${sob}`, {
    font: bold,
    size: BODY,
    x: MARGIN,
    width: CONTENT_W,
    lineH: LINE_H,
    gap: 4,
  });

  const payable = t(src.freightPayableAt) || loading;
  const issue = t(src.executedAt) || receipt;
  {
    const w = [CONTENT_W * 0.25, CONTENT_W * 0.25, CONTENT_W * 0.25, CONTENT_W * 0.25];
    const h = metaH(fonts, ['', '', payable, issue], w);
    flow.ensure(h);
    let x = MARGIN;
    (
      [
        ['Ex.Rate', ''],
        ['Prepaid at', ''],
        ['Payable at', payable],
        ['Place of issue', issue],
      ] as Array<[string, string]>
    ).forEach(([lab, val], i) => {
      drawMetaCell(flow.page, fonts, x, flow.y, w[i]!, h, lab, val);
      x += w[i]!;
    });
    flow.consume(h);
  }
  {
    const w = [CONTENT_W * 0.35, CONTENT_W * 0.3, CONTENT_W * 0.35];
    const originals = t(src.numberOfBls) || 'THREE (03)';
    const h = metaH(fonts, ['', originals, org.company], w);
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, h, 'Total Prepaid in', '');
    drawMetaCell(
      flow.page,
      fonts,
      MARGIN + w[0]!,
      flow.y,
      w[1]!,
      h,
      'No of original B/L',
      originals,
    );
    drawMetaCell(
      flow.page,
      fonts,
      MARGIN + w[0]! + w[1]!,
      flow.y,
      w[2]!,
      h,
      'AS CARRIER',
      org.company,
    );
    flow.consume(h);
  }
  drawParagraph(flow, `Date ${t(src.invoiceDate || src.executedOn)}`, {
    font,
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

/**
 * HBL Draft Report Format 9 / 10 / 11 / 12 — dedicated growing-cell faces.
 * Skips measured fixed-slot stamps that truncate parties/cargo.
 */
export async function generateHblDraftFormat912FamilyPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  const variant = resolveHblDraft912FamilyVariant(code);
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
  if (variant === '9') return draw9(ctx);
  if (variant === '10') return draw10(ctx);
  if (variant === '11') return draw11(ctx);
  return draw12(ctx);
}

export {
  HBL_DRAFT_FORMAT_9_CODE,
  HBL_DRAFT_FORMAT_10_CODE,
  HBL_DRAFT_FORMAT_11_CODE,
  HBL_DRAFT_FORMAT_12_CODE,
  isHblDraftFormat9Code,
  isHblDraftFormat10Code,
  isHblDraftFormat11Code,
  isHblDraftFormat12Code,
};
