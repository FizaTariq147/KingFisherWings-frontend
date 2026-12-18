import { PDFDocument, StandardFonts, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import {
  HBL_DRAFT_FORMAT_147_CODE,
  isHblDraftFormat147Code,
} from '../templates/official/hblDraftFormat147/hblDraftFormat147.types';
import {
  HBL_DRAFT_FORMAT_148_CODE,
  isHblDraftFormat148Code,
} from '../templates/official/hblDraftFormat148/hblDraftFormat148.types';
import {
  HBL_DRAFT_FORMAT_149_CODE,
  isHblDraftFormat149Code,
} from '../templates/official/hblDraftFormat149/hblDraftFormat149.types';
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
  type TableRow,
} from './catalogDynamicFaceKit';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';
import type { EmbeddedPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import {
  hblRealMarksOnly,
  hblSplitContainerNumbers,
} from '../templates/official/hblShared/hblBoundText';

export type HblDraft147FamilyVariant = '147' | '148' | '149';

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

const RECEIVED_148 =
  'RECEIVED by the CARRIER the Goods as specified above in apparent good order and condition unless otherwise stated, to be transported to such place as agreed, authorised or permitted herein and subject to all the terms and conditions appearing on the front and reverse of this Bill of Lading to which the Merchant agrees by accepting this Bill of Lading, any local privileges and customs notwithstanding. The particulars given above as stated by the shipper and the weight, measure, quantity, condition, contents and value of the Goods are unknown to the Carrier.\n\nIn WITNESS whereof one (1) original Bill of Lading have been signed if not otherwise stated below, the same being accomplished the other(s), if any, to be void. One (1) original Bill of Lading must be surrendered duly endorsed in exchange for the Goods or delivery order.';

const TAKEN_149 =
  "Taken in charge of the sealed containers or other packages which are said to contain goods herein mentioned in apparent good order and condition (unless otherwise stated herein) to be delivered subject to the exception, conditions, provisions and liberties herein contained in the like good order and condition to the herein consignee or to his or their assigns. Freight for the said goods shall be due and payable by the merchant/consignee at place of receipt. The Merchant/shipper agrees to all the terms on the face and back hereof.";

export function resolveHblDraft147FamilyVariant(
  code: string,
): HblDraft147FamilyVariant | null {
  if (isHblDraftFormat147Code(code)) return '147';
  if (isHblDraftFormat148Code(code)) return '148';
  if (isHblDraftFormat149Code(code)) return '149';
  return null;
}

export function isHblDraft147FamilyCode(code: string): boolean {
  return resolveHblDraft147FamilyVariant(code) !== null;
}

function t(v: string | undefined): string {
  return safePdfText(v || '', '').trim();
}

function vesselLine(src: InvoiceFormatPdfData): { vessel: string; voy: string; combined: string } {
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

/**
 * Unbound catalogue preview only. Do NOT pull `getHblFormatUiLayout` —
 * Format 147/148/149 alias to Format-11 and would leak Fresa pin parties.
 */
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
    hblNo: data.hblNo || data.hawbNo || 'HBL-SAMPLE-147',
    referenceNo: data.referenceNo || 'BK-SAMPLE-147',
    jobNumber: data.jobNumber || 'JOB-SAMPLE-147',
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
    measurement: data.measurement || '24.000',
    netWeight: data.netWeight || '17,000.000',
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

function cargoDescription(src: InvoiceFormatPdfData): string {
  const parts = [t(src.commodity)];
  const freight = normalizeFreight(src.freightTermsNote || src.incoterm || '');
  if (freight && !parts.some((p) => /freight/i.test(p))) parts.push(freight);
  return parts.filter(Boolean).join('\n');
}

function containerCell(src: InvoiceFormatPdfData): string {
  const lines: string[] = [];
  const nos = hblSplitContainerNumbers(src.containerNo || '');
  const type = t(src.containerType);
  if (nos.length) {
    nos.forEach((num, i) => {
      lines.push(i === 0 && type ? num : num);
    });
    if (type) lines.push(type.startsWith('1') || /x/i.test(type) ? type : `1 X ${type}`);
  } else if (type) {
    lines.push(type.startsWith('1') || /x/i.test(type) ? type : `1 X ${type}`);
  }
  const seal = t(src.sealNo);
  if (seal) lines.push(`Seal ${seal}`);
  return lines.join('\n');
}

/** Marks that only echo container nos stay blank (or NIL) so they do not double-print. */
function marksCell(src: InvoiceFormatPdfData, fallbackNil = false): string {
  const nos = hblSplitContainerNumbers(src.containerNo || '');
  const real = hblRealMarksOnly(src.marks, nos);
  if (real) return real;
  return fallbackNil ? 'NIL MARKS' : '';
}

function marksAndContainerCell(src: InvoiceFormatPdfData): string {
  return [marksCell(src), containerCell(src)].filter(Boolean).join('\n');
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

async function draw147(ctx: DrawCtx): Promise<Blob> {
  const { pdf, fonts, logo, src, org, printedBy, printedDate } = ctx;
  const { font, bold } = fonts;
  const flow = new PdfFlow({
    pdf,
    pageSize: [PAGE_W, PAGE_H],
    inset: INSET,
    floor: FLOOR,
    continuationHeader: (page) =>
      drawContinuationHeader(page, org, fonts, 'OCEAN BILL OF LADING', {
        pageW: PAGE_W,
        pageH: PAGE_H,
        margin: MARGIN,
        inset: INSET,
      }),
  });

  flow.begin((page) => {
    const top = PAGE_H - INSET - 6;
    if (logo?.image) {
      const lw = Math.min(logo.width, 120);
      const lh = Math.min(logo.height, 48);
      page.drawImage(logo.image, {
        x: PAGE_W - MARGIN - lw,
        y: top - lh,
        width: lw,
        height: lh,
      });
    }
    const title = 'OCEAN BILL OF LADING';
    page.drawText(title, {
      x: PAGE_W - MARGIN - measure(bold, title, 11) - (logo?.image ? 130 : 0),
      y: top - 58,
      size: 11,
      font: bold,
      color: NAVY,
    });
    page.drawText('DRAFT', {
      x: PAGE_W - MARGIN - measure(bold, 'DRAFT', 9) - (logo?.image ? 130 : 0),
      y: top - 46,
      size: 9,
      font: bold,
      color: INK,
    });
    return top - 70;
  });

  const leftW = CONTENT_W * 0.55;
  const rightW = CONTENT_W - leftW;
  const shipper = cleanLines(src.shipperLines).join('\n');
  const consignee = cleanLines(src.consigneeLines).join('\n');
  const notify = cleanLines(src.notifyLines).join('\n');
  const agent = cleanLines([
    org.company,
    ...org.address.split(/\r?\n/).slice(0, 2),
    org.phone ? `TEL: ${org.phone}` : '',
    org.email ? `EMAIL: ${org.email}` : '',
  ]).join('\n');

  {
    flow.ensure(70);
    const page = flow.page;
    const top = flow.y;
    const h = boxedParty(page, fonts, MARGIN, top, leftW, 'SHIPPER / EXPORTER (NAME & ADDRESS)', shipper, {
      minH: 56,
    });
    page.drawRectangle({
      x: MARGIN + leftW,
      y: top - h,
      width: rightW,
      height: h,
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
    page.drawText('BILL OF LADING NO.', {
      x: MARGIN + leftW + rightW * 0.48,
      y: top - LABEL - 1,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    wrapLines(bold, t(src.referenceNo), META, rightW * 0.45).forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN + leftW + 4,
        y: top - LABEL - 4 - META - i * LINE_H,
        size: META,
        font: bold,
        color: INK,
      });
    });
    wrapLines(bold, t(src.hblNo || src.hawbNo), META, rightW * 0.48).forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN + leftW + rightW * 0.48,
        y: top - LABEL - 4 - META - i * LINE_H,
        size: META,
        font: bold,
        color: INK,
      });
    });
    flow.consume(h);
  }

  {
    flow.ensure(50);
    const page = flow.page;
    const top = flow.y;
    const hL = boxedParty(page, fonts, MARGIN, top, leftW, 'CONSIGNEE (NAME & ADDRESS)', consignee, {
      minH: 44,
    });
    const agentH = boxedParty(
      page,
      fonts,
      MARGIN + leftW,
      top,
      rightW,
      'PARTY TO CONTACT FOR CARGO RELEASE',
      agent,
      { minH: hL },
    );
    flow.consume(Math.max(hL, agentH));
  }

  {
    flow.ensure(44);
    const page = flow.page;
    const top = flow.y;
    const h = boxedParty(page, fonts, MARGIN, top, leftW, 'NOTIFY (NAME & ADDRESS)', notify, {
      minH: 40,
    });
    page.drawRectangle({
      x: MARGIN + leftW,
      y: top - h,
      width: rightW,
      height: h,
      borderColor: RULE,
      borderWidth: 0.65,
    });
    flow.consume(h);
  }

  const vessel = vesselLine(src);
  const receipt = t(src.placeOfReceipt || src.pol);
  const loading = t(src.portOfLoading || src.pol);
  const discharge = t(src.portOfDischarge || src.pod);
  const delivery = t(src.placeOfDelivery || src.pod);
  const payable = t(src.freightPayableAt) || loading;

  const r1W = [CONTENT_W * 0.35, CONTENT_W * 0.65];
  const r1V = ['', receipt];
  {
    const h = metaH(fonts, r1V, r1W);
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, r1W[0]!, h, 'INITIAL CARRIAGE BY (MODE)', '');
    drawMetaCell(
      flow.page,
      fonts,
      MARGIN + r1W[0]!,
      flow.y,
      r1W[1]!,
      h,
      'PLACE OF RECEIPT OF GOODS*',
      receipt,
    );
    flow.consume(h);
  }

  const r2W = [CONTENT_W * 0.28, CONTENT_W * 0.12, CONTENT_W * 0.3, CONTENT_W * 0.3];
  const r2V = [vessel.vessel, vessel.voy, loading, payable];
  {
    const h = metaH(fonts, r2V, r2W);
    flow.ensure(h);
    let x = MARGIN;
    (
      [
        ['LOADING VESSEL*', vessel.vessel],
        ['VOY*', vessel.voy],
        ['PORT OF LOADING*', loading],
        ['PAYABLE AT', payable],
      ] as Array<[string, string]>
    ).forEach(([lab, val], i) => {
      drawMetaCell(flow.page, fonts, x, flow.y, r2W[i]!, h, lab, val);
      x += r2W[i]!;
    });
    flow.consume(h);
  }

  const r3W = [CONTENT_W * 0.5, CONTENT_W * 0.5];
  {
    const h = metaH(fonts, [discharge, delivery], r3W);
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, r3W[0]!, h, 'PORT OF DISCHARGE', discharge);
    drawMetaCell(
      flow.page,
      fonts,
      MARGIN + r3W[0]!,
      flow.y,
      r3W[1]!,
      h,
      'FINAL DESTINATION*',
      delivery,
    );
    flow.consume(h);
  }

  drawParagraph(flow, 'PARTICULARS AS FURNISHED BY SHIPPER', {
    font: bold,
    size: HDR,
    x: MARGIN,
    width: CONTENT_W,
    lineH: 8,
    color: MUTED,
    gap: 2,
  });

  const pcs = t(src.pieces);
  const cargoRows: TableRow[] = [
    {
      cells: [
        marksAndContainerCell(src),
        typeOrPkgs(src),
        cargoDescription(src),
        [
          withUnit(src.grossWeight || '', 'KGS'),
          src.netWeight ? `NET WEIGHT :\n${withUnit(src.netWeight, 'KGS')}` : '',
        ]
          .filter(Boolean)
          .join('\n'),
        withUnit(src.measurement || '', 'CBM'),
      ],
    },
  ];
  drawTable(
    flow,
    {
      x: MARGIN,
      widths: [0.18, 0.14, 0.4, 0.16, 0.12].map((s) => CONTENT_W * s),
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
      'MKS & NOS. / CONT.NOS./SEAL NOS.',
      'NO.OF CONTAINERS OR PKGS.',
      'KIND OF PACKAGES: DESCRIPTION OF GOODS',
      'GROSS WEIGHT',
      'MEASUREMENT',
    ],
    cargoRows,
    fonts,
  );

  flow.consume(4);
  if (pcs) {
    drawParagraph(flow, `Total: ${pcs}\nPACKAGES`, {
      font: bold,
      size: BODY,
      x: MARGIN + CONTENT_W * 0.18,
      width: CONTENT_W * 0.3,
      lineH: LINE_H,
      gap: 4,
    });
  }

  const freight = normalizeFreight(src.freightTermsNote || src.incoterm || '');
  const loadType = t(src.loadType) || 'FCL';
  const sob = t(src.shippedOnBoardDate || src.onBoardDate);
  drawParagraph(
    flow,
    `${loadType}          SHIPPED ON BOARD : ${sob}          ${freight}`.trim(),
    {
      font: bold,
      size: BODY,
      x: MARGIN,
      width: CONTENT_W,
      lineH: LINE_H,
      gap: 2,
    },
  );
  drawParagraph(flow, '"SHIPPER\'S LOAD STOWAGE & COUNT"', {
    font,
    size: HDR,
    x: MARGIN,
    width: CONTENT_W,
    lineH: 8,
    color: MUTED,
    gap: 6,
  });

  {
    const issueDate = t(src.invoiceDate || src.executedOn);
    const issue = [t(src.executedAt), issueDate].filter(Boolean).join(' ');
    const h = metaH(fonts, [t(src.numberOfBls), issue], [CONTENT_W * 0.5, CONTENT_W * 0.5]);
    flow.ensure(h);
    drawMetaCell(
      flow.page,
      fonts,
      MARGIN,
      flow.y,
      CONTENT_W * 0.5,
      h,
      'NUMBER OF ORIGINAL B/L(S)',
      t(src.numberOfBls),
    );
    drawMetaCell(
      flow.page,
      fonts,
      MARGIN + CONTENT_W * 0.5,
      flow.y,
      CONTENT_W * 0.5,
      h,
      'PLACE AND DATE OF ISSUE',
      issue,
    );
    flow.consume(h);
  }

  drawParagraph(flow, `FOR ${org.company.toUpperCase() || 'CARRIER'}`, {
    font: bold,
    size: BODY,
    x: MARGIN + CONTENT_W * 0.55,
    width: CONTENT_W * 0.45,
    lineH: LINE_H,
    gap: 2,
  });
  drawParagraph(flow, 'Authorised Signatory', {
    font,
    size: HDR,
    x: MARGIN + CONTENT_W * 0.55,
    width: CONTENT_W * 0.45,
    lineH: 8,
    color: MUTED,
    gap: 2,
  });

  stampFooter(flow, fonts, printedBy, printedDate);
  const bytes = await pdf.save();
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}

function typeOrPkgs(src: InvoiceFormatPdfData): string {
  const type = t(src.containerType);
  const pcs = t(src.pieces);
  if (type && pcs) return `1 x ${type}\n${pcs} PACKAGES`;
  if (type) return `1 x ${type}`;
  return pcs ? `${pcs} PACKAGES` : '';
}

async function draw148(ctx: DrawCtx): Promise<Blob> {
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
      const lw = Math.min(logo.width, 70);
      const lh = Math.min(logo.height, 34);
      page.drawImage(logo.image, {
        x: PAGE_W - MARGIN - lw,
        y: top - 16 - lh,
        width: lw,
        height: lh,
      });
    }
    const orgLines = wrapLines(font, cleanLines([org.company, ...org.address.split(/\r?\n/).slice(0, 2), org.phone ? `Phone : ${org.phone}` : '', org.email ? `Email : ${org.email}` : '']).join('\n'), 6, 140);
    orgLines.forEach((line, i) => {
      page.drawText(line, {
        x: PAGE_W - MARGIN - 140,
        y: top - 52 - i * 7.5,
        size: 6,
        font,
        color: INK,
      });
    });
    return top - 70;
  });

  const leftW = CONTENT_W * 0.52;
  const rightW = CONTENT_W - leftW;
  const shipper = cleanLines(src.shipperLines).join('\n');
  const consignee = cleanLines(src.consigneeLines).join('\n');
  const notify = cleanLines(src.notifyLines).join('\n');
  const agent = cleanLines([
    org.company,
    ...org.address.split(/\r?\n/).slice(0, 2),
    org.phone ? `TEL: ${org.phone}` : '',
    org.email ? `EMAIL: ${org.email}` : '',
  ]).join('\n');
  const bl = t(src.hblNo || src.hawbNo);

  {
    flow.ensure(60);
    const page = flow.page;
    const top = flow.y;
    const h = boxedParty(page, fonts, MARGIN, top, leftW, 'Shipper', shipper, { minH: 52 });
    page.drawRectangle({
      x: MARGIN + leftW,
      y: top - h,
      width: rightW,
      height: h,
      borderColor: RULE,
      borderWidth: 0.65,
    });
    page.drawText('Bill of Lading No. :', {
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
    page.drawText('DRAFT', {
      x: MARGIN + leftW + rightW - measure(bold, 'DRAFT', 9) - 6,
      y: top - 14,
      size: 9,
      font: bold,
      color: INK,
    });
    flow.consume(h);
  }

  {
    flow.ensure(90);
    const page = flow.page;
    const top = flow.y;
    const consH = boxedParty(
      page,
      fonts,
      MARGIN,
      top,
      leftW,
      'Consignee (if "to order" so indicate)',
      consignee,
      { minH: 48 },
    );
    const legalLines = wrapLines(font, RECEIVED_148, 5.2, rightW - 8);
    const legalH = 8 + legalLines.length * 6.2 + 4;
    const h = Math.max(consH, Math.min(legalH, 120));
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

  {
    flow.ensure(50);
    const page = flow.page;
    const top = flow.y;
    const nH = boxedParty(
      page,
      fonts,
      MARGIN,
      top,
      leftW,
      'Notify Address (Carrier not responsible for failure to notify)',
      notify,
      { minH: 44 },
    );
    const aH = boxedParty(page, fonts, MARGIN + leftW, top, rightW, 'Agent at Destination', agent, {
      minH: nH,
    });
    flow.consume(Math.max(nH, aH));
  }

  const vessel = vesselLine(src);
  const loading = t(src.portOfLoading || src.pol);
  const discharge = t(src.portOfDischarge || src.pod);
  const freight = normalizeFreight(src.freightTermsNote || src.incoterm || '');
  const payable = t(src.freightPayableAt) || loading;
  const loadType = t(src.loadType) || 'FCL';

  {
    const w = [CONTENT_W * 0.55, CONTENT_W * 0.45];
    const vals = [vessel.combined, t(src.numberOfBls) || '0 (ZERO) & 1 copies'];
    const h = metaH(fonts, vals, w);
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, h, 'Vessel / Voy No.', vessel.combined);
    drawMetaCell(
      flow.page,
      fonts,
      MARGIN + w[0]!,
      flow.y,
      w[1]!,
      h,
      'No. of Original & Copy',
      vals[1]!,
    );
    flow.consume(h);
  }

  {
    const w = [CONTENT_W * 0.28, CONTENT_W * 0.28, CONTENT_W * 0.22, CONTENT_W * 0.12, CONTENT_W * 0.1];
    const vals = [loading, discharge, payable, freight.replace(/^FREIGHT\s+/i, ''), loadType];
    const h = metaH(fonts, vals, w);
    flow.ensure(h);
    let x = MARGIN;
    (
      [
        ['Port of Loading', loading],
        ['Port of Discharge', discharge],
        ['Freight Payable at', payable],
        ['Freight Status', vals[3]!],
        ['Type of Service', loadType],
      ] as Array<[string, string]>
    ).forEach(([lab, val], i) => {
      drawMetaCell(flow.page, fonts, x, flow.y, w[i]!, h, lab, val);
      x += w[i]!;
    });
    flow.consume(h);
  }

  drawParagraph(
    flow,
    'PARTICULARS DECLARED BY THE SHIPPER BUT NOT ACKNOWLEDGED BY THE CARRIER',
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
      widths: [0.2, 0.14, 0.4, 0.14, 0.12].map((s) => CONTENT_W * s),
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
      'Marks and Number\nContainer and Seal',
      'No. of Packages\nContainer type',
      'Description of Packages and goods as stated by shipper',
      'Gross Weight',
      'M3',
    ],
    [
      {
        cells: [
          marksAndContainerCell(src),
          typeOrPkgs(src),
          cargoDescription(src),
          withUnit(src.grossWeight || '', 'KGS'),
          withUnit(src.measurement || '', 'CBM'),
        ],
      },
    ],
    fonts,
  );

  flow.consume(4);
  const type = t(src.containerType);
  drawParagraph(
    flow,
    `Total CNTR(s) : ${type ? `1X${type.replace(/^1\s*[xX]\s*/,'')}` : ''}    Total Gross Weight: ${withUnit(src.grossWeight || '', 'KGS')}`,
    {
      font: bold,
      size: BODY,
      x: MARGIN,
      width: CONTENT_W,
      lineH: LINE_H,
      gap: 4,
    },
  );

  {
    const w = [CONTENT_W * 0.4, CONTENT_W * 0.3, CONTENT_W * 0.3];
    const issue = [t(src.executedAt), t(src.invoiceDate || src.executedOn)]
      .filter(Boolean)
      .join(' / ');
    const sob = t(src.shippedOnBoardDate || src.onBoardDate);
    const h = metaH(fonts, [issue, sob, t(src.carrier)], w);
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, h, 'Place and Date of issue', issue);
    drawMetaCell(flow.page, fonts, MARGIN + w[0]!, flow.y, w[1]!, h, 'Shipped On Board', sob);
    drawMetaCell(
      flow.page,
      fonts,
      MARGIN + w[0]! + w[1]!,
      flow.y,
      w[2]!,
      h,
      'Signed on Behalf of the Carrier',
      t(src.carrier),
    );
    flow.consume(h);
  }

  drawParagraph(flow, `By ${org.company || ''}`, {
    font: bold,
    size: BODY,
    x: MARGIN + CONTENT_W * 0.35,
    width: CONTENT_W * 0.4,
    lineH: LINE_H,
    gap: 2,
  });
  drawParagraph(flow, 'By Authorise Signatory', {
    font,
    size: HDR,
    x: MARGIN + CONTENT_W * 0.7,
    width: CONTENT_W * 0.3,
    lineH: 8,
    color: MUTED,
    gap: 2,
  });

  stampFooter(flow, fonts, printedBy, printedDate);
  const bytes = await pdf.save();
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}

async function draw149(ctx: DrawCtx): Promise<Blob> {
  const { pdf, fonts, logo, src, org, printedBy, printedDate } = ctx;
  const { font, bold } = fonts;
  const flow = new PdfFlow({
    pdf,
    pageSize: [PAGE_W, PAGE_H],
    inset: INSET,
    floor: FLOOR,
    continuationHeader: (page) =>
      drawContinuationHeader(page, org, fonts, 'BILL OF LADING FOR MULTIMODAL TRANSPORTATION', {
        pageW: PAGE_W,
        pageH: PAGE_H,
        margin: MARGIN,
        inset: INSET,
      }),
  });

  flow.begin((page) => {
    const top = PAGE_H - INSET - 4;
    const titleLines = wrapLines(
      bold,
      'BILL OF LADING FOR MULTIMODAL TRANSPORTATION/COMBINED TRANSPORTATION AND PORT TO PORT SHIPMENTS',
      9,
      CONTENT_W * 0.55,
    );
    titleLines.forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN,
        y: top - 10 - i * 11,
        size: 9,
        font: bold,
        color: NAVY,
      });
    });
    page.drawText('DRAFT', {
      x: PAGE_W - MARGIN - measure(bold, 'DRAFT', 10),
      y: top - 10,
      size: 10,
      font: bold,
      color: INK,
    });
    if (logo?.image) {
      const lw = Math.min(logo.width, 110);
      const lh = Math.min(logo.height, 48);
      page.drawImage(logo.image, {
        x: PAGE_W - MARGIN - lw,
        y: top - 20 - lh,
        width: lw,
        height: lh,
      });
    }
    page.drawText('BL / MTD No.', {
      x: PAGE_W - MARGIN - 160,
      y: top - 72,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    const bl = t(src.hblNo || src.hawbNo);
    page.drawText(bl.slice(0, 28), {
      x: PAGE_W - MARGIN - 160,
      y: top - 72 - META - 2,
      size: META,
      font: bold,
      color: INK,
    });
    page.drawText('NOT NEGOTIABLE UNLESS CONSIGNED "TO ORDER"', {
      x: MARGIN,
      y: top - 10 - titleLines.length * 11 - 4,
      size: 6,
      font,
      color: MUTED,
    });
    return top - 88;
  });

  const leftW = CONTENT_W * 0.52;
  const rightW = CONTENT_W - leftW;
  const shipper = cleanLines(src.shipperLines).join('\n');
  const consignee = cleanLines(src.consigneeLines).join('\n');
  const notify = cleanLines(src.notifyLines).join('\n');

  {
    flow.ensure(52);
    const page = flow.page;
    const top = flow.y;
    const h = boxedParty(page, fonts, MARGIN, top, CONTENT_W, 'Shipper / Consignor', shipper, {
      minH: 48,
    });
    flow.consume(h);
  }
  {
    flow.ensure(48);
    const page = flow.page;
    const top = flow.y;
    const h = boxedParty(page, fonts, MARGIN, top, CONTENT_W, 'Consignee (or Order)', consignee, {
      minH: 44,
    });
    flow.consume(h);
  }
  {
    flow.ensure(70);
    const page = flow.page;
    const top = flow.y;
    const nH = boxedParty(page, fonts, MARGIN, top, leftW, 'Notify Party Address', notify, {
      minH: 56,
    });
    const legalLines = wrapLines(font, TAKEN_149, 5.2, rightW - 8);
    const h = Math.max(nH, 8 + legalLines.length * 6.2 + 4);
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

  const vessel = vesselLine(src);
  const receipt = t(src.placeOfReceipt || src.pol);
  const delivery = t(src.placeOfDelivery || src.pod);
  const loading = t(src.portOfLoading || src.pol);
  const discharge = t(src.portOfDischarge || src.pod);

  {
    const w = [CONTENT_W * 0.5, CONTENT_W * 0.5];
    const h = metaH(fonts, [receipt, delivery], w);
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, h, 'Place of Receipt(*)', receipt);
    drawMetaCell(flow.page, fonts, MARGIN + w[0]!, flow.y, w[1]!, h, 'Place of Delivery(*)', delivery);
    flow.consume(h);
  }
  {
    const w = [CONTENT_W * 0.5, CONTENT_W * 0.5];
    const h = metaH(fonts, [loading, vessel.combined], w);
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, h, 'Port of Loading', loading);
    drawMetaCell(
      flow.page,
      fonts,
      MARGIN + w[0]!,
      flow.y,
      w[1]!,
      h,
      'Ocean Vessel / Voyage No',
      vessel.combined,
    );
    flow.consume(h);
  }
  {
    const w = [CONTENT_W * 0.35, CONTENT_W * 0.35, CONTENT_W * 0.3];
    const h = metaH(fonts, [discharge, delivery, ''], w);
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, h, 'Port of Discharge', discharge);
    drawMetaCell(
      flow.page,
      fonts,
      MARGIN + w[0]!,
      flow.y,
      w[1]!,
      h,
      'Final Place of Delivery',
      delivery,
    );
    drawMetaCell(
      flow.page,
      fonts,
      MARGIN + w[0]! + w[1]!,
      flow.y,
      w[2]!,
      h,
      'Modes / Means of Transport',
      '',
    );
    flow.consume(h);
  }

  drawParagraph(flow, 'PARTICULARS FURNISHED BY CONSIGNOR & SAID TO CONTAIN CARRIER NOT RESPONSIBLE', {
    font: bold,
    size: HDR,
    x: MARGIN,
    width: CONTENT_W,
    lineH: 7,
    color: MUTED,
    gap: 2,
  });

  drawTable(
    flow,
    {
      x: MARGIN,
      widths: [0.18, 0.14, 0.4, 0.16, 0.12].map((s) => CONTENT_W * s),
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
      'Number of Packages, Kinds of Packages, General Description of Goods',
      'Gross Weight',
      'Measurement',
    ],
    [
      {
        cells: [
          containerCell(src),
          marksCell(src, true),
          cargoDescription(src),
          withUnit(src.grossWeight || '', 'KGS'),
          withUnit(src.measurement || '', 'CBM'),
        ],
      },
    ],
    fonts,
  );

  flow.consume(6);
  {
    const agent = cleanLines([
      org.company,
      ...org.address.split(/\r?\n/).slice(0, 2),
      org.phone ? `TEL: ${org.phone}` : '',
    ]).join('\n');
    const w = [CONTENT_W * 0.55, CONTENT_W * 0.45];
    flow.ensure(56);
    const page = flow.page;
    const top = flow.y;
    const aH = boxedParty(page, fonts, MARGIN, top, w[0]!, 'Destination Agent', agent, {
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
    page.drawText(`FOR ${org.company.toUpperCase() || ''}`, {
      x: MARGIN + w[0]! + 4,
      y: top - 16,
      size: BODY,
      font: bold,
      color: INK,
    });
    page.drawText('Authorised Signatory', {
      x: MARGIN + w[0]! + 4,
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

function stampFooter(
  flow: PdfFlow,
  fonts: Fonts,
  printedBy: string,
  printedDate: string,
): void {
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

/**
 * HBL Draft Jasper 147 / 148 / 149 — dedicated growing-cell faces that skip
 * measured fixed slots. Parties, routing, cargo and legal wrap fully.
 */
export async function generateHblDraftFormat147FamilyPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  const variant = resolveHblDraft147FamilyVariant(code);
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
  if (variant === '147') return draw147(ctx);
  if (variant === '148') return draw148(ctx);
  return draw149(ctx);
}

export {
  HBL_DRAFT_FORMAT_147_CODE,
  HBL_DRAFT_FORMAT_148_CODE,
  HBL_DRAFT_FORMAT_149_CODE,
  isHblDraftFormat147Code,
  isHblDraftFormat148Code,
  isHblDraftFormat149Code,
};
