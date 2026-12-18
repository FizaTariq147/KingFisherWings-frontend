import { PDFDocument, StandardFonts, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import type { EmbeddedPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import {
  HBL_DRAFT_FORMAT_6_CODE,
  isHblDraftFormat6Code,
} from '../templates/official/hblDraftFormat6/hblDraftFormat6.types';
import {
  HBL_DRAFT_FORMAT_7_CODE,
  isHblDraftFormat7Code,
} from '../templates/official/hblDraftFormat7/hblDraftFormat7.types';
import {
  HBL_DRAFT_FORMAT_8_CODE,
  isHblDraftFormat8Code,
} from '../templates/official/hblDraftFormat8/hblDraftFormat8.types';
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
import {
  hblRealMarksOnly,
  hblSplitContainerNumbers,
} from '../templates/official/hblShared/hblBoundText';

export type HblDraft678FamilyVariant = '6' | '7' | '8';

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

const RECEIVED_6 =
  'RECEIVED by the Carrier the Goods as specified above in appearent good order and condition unless otherwise stated, to be transported to such place as agreed, authorised or permitted herein and subject to all the terms and conditions appearing on the fornt and reverse of the Bill of Lading to which the Merchant agrees by accepting this Bills of Lading, any local privileges and customs notwithstanding. The particulars given above as stated by the shipper and the weight, measure, quantity, condition, contents and value of the Goods are unknown to the Carrier.\n\nIn WITNESS whenreof one (1) original Bill of Lading has been signed if not otherwise stated above, the same being accomplished the other(s). If any, to be void, if required by the Carrier one (1) original Bill of Lading must be surrendered duty andorsed in exchange fo the Goods or delivery order.';

const RECEIVED_7 =
  'RECEIVED by the Carrier from the shipper apparent good order and condition (unless otherwise noted herein) the total nemberor quantitiy of containers or other packages or units indicated, stated by the shipper to comprise the Goods specified above, for carriage subject to all terms hereof (INCLUDING THE TERMS ON THE REVERSE HEREOF AND THE TERMS OF THE CARRIER\'S APPLICABLE TARIFF) from the Place of Receip or the Port of Lading, whicever is applicable, to the port of discharge or the Place of Delivery, whichever is applicable, one original Bill of Lading must be surrendered duly endorsed in exchangefor the Goods. In accepting this Bill of Lading the Merchant expressly accepts and agrees to all its terms, conditions, and exceptions, whether printed, stampet or wretten, or Otherwiseincorporated, notwitstanding the non-signing of the bill of Lading by the Merchant.';

const TAKEN_8 =
  'Taken in charge in apparently good condition hereinat the place of receipt for transport and delivery as mentioned above, unless otherwise stated. The MTO in accordance with the provisions contained in the MTD undertakes to perform or to procure the performance of the multimodal transport from the place at which the goods are taken in charge, to the place designated for delivery and assumes responsibility for such transport.\n\nOne of the MTD(s) must be surrendered, duly endorsed in exchange for the goods. In witness where of the original MTD all of this tenure and date have been signed in the number indicated below one of which being accomplished the other(s) to be void.';

export function resolveHblDraft678FamilyVariant(
  code: string,
): HblDraft678FamilyVariant | null {
  if (isHblDraftFormat6Code(code)) return '6';
  if (isHblDraftFormat7Code(code)) return '7';
  if (isHblDraftFormat8Code(code)) return '8';
  return null;
}

export function isHblDraft678FamilyCode(code: string): boolean {
  return resolveHblDraft678FamilyVariant(code) !== null;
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

/** Unbound preview only — never alias getHblFormatUiLayout (Format-11 Fresa leak). */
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
    hblNo: data.hblNo || data.hawbNo || 'HBL-SAMPLE-678',
    referenceNo: data.referenceNo || 'BK-SAMPLE-678',
    jobNumber: data.jobNumber || 'JOB-SAMPLE-678',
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
    printedBy: data.printedBy || 'ops@sample.example',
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

async function draw6(ctx: DrawCtx): Promise<Blob> {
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
  const rawBl = t(src.hblNo || src.hawbNo);
  // Never put a job number (JB…) into Bill of Lading No.
  const bl =
    rawBl && !/^JB/i.test(rawBl) && !/\bJOB\b/i.test(rawBl) ? rawBl : '';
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
    const top = flow.y;
    const h = boxedParty(flow.page, fonts, MARGIN, top, leftW, 'Consignee', consignee, {
      minH: 44,
    });
    flow.page.drawRectangle({
      x: MARGIN + leftW,
      y: top - h,
      width: rightW,
      height: h,
      borderColor: RULE,
      borderWidth: 0.65,
    });
    flow.consume(h);
  }

  {
    flow.ensure(56);
    const page = flow.page;
    const top = flow.y;
    const nH = boxedParty(page, fonts, MARGIN, top, leftW, 'Notify Party', notify, { minH: 48 });
    const orgBlock = cleanLines([
      org.company,
      org.phone ? `Tel: ${org.phone}` : '',
      org.email ? `Email: ${org.email}` : '',
      `Prepared By : ${printedBy}`,
    ]).join('\n');
    const oH = boxedParty(page, fonts, MARGIN + leftW, top, rightW, 'Issuer', orgBlock, {
      minH: nH,
    });
    flow.consume(Math.max(nH, oH));
  }

  const vessel = vesselParts(src);
  const receipt = t(src.placeOfReceipt || src.pol);
  const loading = t(src.portOfLoading || src.pol);
  const discharge = t(src.portOfDischarge || src.pod);
  const delivery = t(src.placeOfDelivery || src.pod);
  const job = t(src.jobNumber);
  const ref = t(src.referenceNo);

  {
    const w = [CONTENT_W * 0.35, CONTENT_W * 0.35, CONTENT_W * 0.3];
    const h = metaH(fonts, [receipt, loading, `${job}\n${ref}`], w);
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, h, 'Place of Receipt', receipt);
    drawMetaCell(flow.page, fonts, MARGIN + w[0]!, flow.y, w[1]!, h, 'Port of Loading', loading);
    drawMetaCell(
      flow.page,
      fonts,
      MARGIN + w[0]! + w[1]!,
      flow.y,
      w[2]!,
      h,
      'Job No. / Job ref',
      [job, ref ? `Job ref: ${ref}` : ''].filter(Boolean).join('\n'),
    );
    flow.consume(h);
  }
  {
    const w = [CONTENT_W * 0.28, CONTENT_W * 0.28, CONTENT_W * 0.28, CONTENT_W * 0.16];
    const pre = t(src.preCarriage);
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
    void pre;
    flow.consume(h);
  }

  const containerNos = hblSplitContainerNumbers(src.containerNo || '');
  const seal = t(src.sealNo);
  const load = t(src.loadType);
  const containerLines = containerNos.map((num, i) => {
    if (i === 0) {
      const tail = [seal ? `SEAL NO. : ${seal}` : '', pkgs(src), load]
        .filter(Boolean)
        .join(' ');
      return tail ? `${num} / ${tail}` : num;
    }
    return num;
  });
  const realMarks =
    hblRealMarksOnly(src.marks, containerNos) || (containerNos.length ? 'NIL MARKS' : t(src.marks) || 'NIL MARKS');
  const marksCol = [
    ...containerLines,
    t(src.containerType) ? `/ ${t(src.containerType)} X 1` : '',
    realMarks,
  ]
    .filter(Boolean)
    .join('\n');

  drawTable(
    flow,
    {
      x: MARGIN,
      widths: [0.28, 0.14, 0.34, 0.12, 0.12].map((s) => CONTENT_W * s),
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
      'Container No. / Seal No. / Mark & No.',
      'No. of Pkgs or Shipping Units',
      'Description of Goods & Pkgs.',
      'Gross Weight',
      'Measurement',
    ],
    [
      {
        cells: [
          marksCol,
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
    `Total Number of Containers or Packages(In words)  SAY : ONE(${type ? `1X${type}` : ''}) CONTAINER ONLY`,
    {
      font: bold,
      size: BODY,
      x: MARGIN,
      width: CONTENT_W * 0.7,
      lineH: LINE_H,
      gap: 2,
    },
  );
  drawParagraph(flow, `ONBOARD DATE : ${sob}`, {
    font: bold,
    size: BODY,
    x: MARGIN + CONTENT_W * 0.65,
    width: CONTENT_W * 0.35,
    lineH: LINE_H,
    gap: 4,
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
      gap: 2,
    },
  );

  const freight = normalizeFreight(src.freightTermsNote || src.incoterm || '');
  const payable = t(src.freightPayableAt) || loading;
  {
    const w = [CONTENT_W * 0.55, CONTENT_W * 0.45];
    flow.ensure(90);
    const page = flow.page;
    const top = flow.y;
    const leftBody = `Freight Details, Charges etc :\n${freight}\nPAYABLE AT : ${payable}\nAS ARRANGED\n\n${RECEIVED_6}`;
    const leftLines = wrapLines(font, leftBody, 5.2, w[0]! - 8);
    const boxH = Math.min(8 + leftLines.length * 6.2 + 4, Math.max(flow.y - FLOOR - 60, 100));
    page.drawRectangle({
      x: MARGIN,
      y: top - boxH,
      width: w[0]!,
      height: boxH,
      borderColor: RULE,
      borderWidth: 0.55,
    });
    leftLines.slice(0, Math.floor((boxH - 8) / 6.2)).forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN + 4,
        y: top - 8 - 5.2 - i * 6.2,
        size: 5.2,
        font,
        color: INK,
      });
    });
    page.drawRectangle({
      x: MARGIN + w[0]!,
      y: top - boxH,
      width: w[1]!,
      height: boxH,
      borderColor: RULE,
      borderWidth: 0.55,
    });
    page.drawText('Signed on behalf of the Carrier.', {
      x: MARGIN + w[0]! + 4,
      y: top - 14,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    page.drawText(`By ${org.company}`, {
      x: MARGIN + w[0]! + 4,
      y: top - 28,
      size: BODY,
      font: bold,
      color: INK,
    });
    page.drawText('AS AGENT FOR THE CARRIER', {
      x: MARGIN + w[0]! + 4,
      y: top - boxH + 24,
      size: HDR,
      font: bold,
      color: MUTED,
    });
    page.drawText('DRAFT', {
      x: MARGIN + w[0]! + w[1]! - measure(bold, 'DRAFT', 9) - 6,
      y: top - boxH + 10,
      size: 9,
      font: bold,
      color: INK,
    });
    flow.consume(boxH);
  }

  {
    const issue = [t(src.executedAt), t(src.invoiceDate || src.executedOn)].filter(Boolean).join(' ');
    const h = metaH(fonts, [issue], [CONTENT_W]);
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, CONTENT_W, h, 'Place and Date of Issue', issue);
    flow.consume(h);
  }

  stampFooter(flow, fonts, printedBy, printedDate);
  const bytes = await pdf.save();
  // Face only — catalogue appends official BL Terms & Conditions as page 2.
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}

async function draw7(ctx: DrawCtx): Promise<Blob> {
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
    const top = PAGE_H - INSET - 4;
    const title = 'OCEAN BILL OF LADING';
    page.drawText(title, {
      x: (PAGE_W - measure(bold, title, 12)) / 2,
      y: top - 12,
      size: 12,
      font: bold,
      color: NAVY,
    });
    if (logo?.image) {
      const lw = Math.min(logo.width, 90);
      const lh = Math.min(logo.height, 40);
      page.drawImage(logo.image, {
        x: PAGE_W - MARGIN - lw,
        y: top - 18 - lh,
        width: lw,
        height: lh,
      });
    }
    return top - 40;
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
    page.drawText('Bill of Lading No.:', {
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
    flow.consume(h);
  }

  {
    flow.ensure(56);
    const page = flow.page;
    const top = flow.y;
    const cH = boxedParty(page, fonts, MARGIN, top, leftW, 'Consignee', consignee, { minH: 48 });
    const aH = boxedParty(
      page,
      fonts,
      MARGIN + leftW,
      top,
      rightW,
      'FOR DELIVERY PLEASE APPLY TO',
      agent,
      { minH: cH },
    );
    flow.consume(Math.max(cH, aH));
  }

  {
    flow.ensure(48);
    flow.consume(
      boxedParty(flow.page, fonts, MARGIN, flow.y, CONTENT_W, 'Notify Address', notify, {
        minH: 44,
      }),
    );
  }

  const vessel = vesselParts(src);
  const loading = t(src.portOfLoading || src.pol);
  const discharge = t(src.portOfDischarge || src.pod);

  {
    const w = [CONTENT_W * 0.34, CONTENT_W * 0.34, CONTENT_W * 0.32];
    const h = metaH(fonts, [loading, discharge, vessel.combined], w);
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, h, 'Port of Loading', loading);
    drawMetaCell(flow.page, fonts, MARGIN + w[0]!, flow.y, w[1]!, h, 'Port of Discharge', discharge);
    drawMetaCell(
      flow.page,
      fonts,
      MARGIN + w[0]! + w[1]!,
      flow.y,
      w[2]!,
      h,
      'Ocean Vessel',
      vessel.combined,
    );
    flow.consume(h);
  }

  drawTable(
    flow,
    {
      x: MARGIN,
      widths: [0.18, 0.18, 0.36, 0.14, 0.14].map((s) => CONTENT_W * s),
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
      'Numbers and kind of packages',
      'Description of goods',
      'Gross Weight',
      'Measurement',
    ],
    [
      {
        cells: [
          [t(src.loadType) || 'FCL', t(src.marks)].filter(Boolean).join('\n'),
          pkgs(src),
          cargoDesc(src),
          withUnit(src.grossWeight || '', 'KGS'),
          withUnit(src.measurement || '', 'CBM'),
        ],
      },
    ],
    fonts,
  );

  flow.consume(4);
  const seal = t(src.sealNo);
  const ctrDetail = [
    `${t(src.containerNo)} ${t(src.containerType)}`.trim(),
    seal ? `Manifest Seal : ${seal}` : '',
    seal ? `Acutual Seal : ${seal}` : '',
    seal ? `Custom Seal : ${seal}` : '',
    seal ? `Liner Seal : ${seal}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  drawTable(
    flow,
    {
      x: MARGIN,
      widths: [0.4, 0.15, 0.2, 0.25].map((s) => CONTENT_W * s),
      headerFill: PANEL_GREY,
      headerInk: INK,
      border: RULE,
      size: BODY,
      hdrSize: HDR,
      lineH: LINE_H,
      hdrLineH: 7,
      padX: 2,
      padY: 2,
      align: ['l', 'r', 'r', 'r'] as Align[],
    },
    ['Container Details', 'No.of PCS', 'G.Weight', 'Volume'],
    [
      {
        cells: [
          ctrDetail,
          t(src.pieces),
          withUnit(src.grossWeight || '', ''),
          withUnit(src.measurement || '', ''),
        ],
      },
    ],
    fonts,
  );

  const freight = normalizeFreight(src.freightTermsNote || src.incoterm || '');
  const sob = t(src.shippedOnBoardDate || src.onBoardDate);
  flow.consume(4);
  drawParagraph(flow, freight, {
    font: bold,
    size: BODY,
    x: MARGIN,
    width: CONTENT_W,
    lineH: LINE_H,
    gap: 1,
  });
  drawParagraph(flow, `SHIPPED ON BOARD:${sob.replace(/\s+/g, '')}`, {
    font: bold,
    size: BODY,
    x: MARGIN,
    width: CONTENT_W,
    lineH: LINE_H,
    gap: 1,
  });
  drawParagraph(flow, "SHIPPER'S LOAD STOW AND COUNT", {
    font: bold,
    size: HDR,
    x: MARGIN,
    width: CONTENT_W,
    lineH: 7,
    color: MUTED,
    gap: 1,
  });
  drawParagraph(flow, 'ABOVE PARTICULARS AS DECLARE BY SHIPPER', {
    font,
    size: HDR,
    x: MARGIN,
    width: CONTENT_W,
    lineH: 7,
    color: MUTED,
    gap: 4,
  });

  {
    const leftW2 = CONTENT_W * 0.4;
    const rightW2 = CONTENT_W - leftW2;
    const chargeLines = [
      '*Total No.of Containers/packages',
      'Movement',
      'Freight and Charges(indicate whether prepaid or collect)',
      'Origin inland Haulage charge',
      'Origin Terminal Handling/LCL Service Charge',
      'Ocean freight',
      'Destination Terminal Handling/LCL Service Charge',
      'Destination inland Haulage Charge',
    ].join('\n');
    flow.ensure(120);
    const page = flow.page;
    const top = flow.y;
    const leftLines = wrapLines(font, chargeLines, BODY, leftW2 - 8);
    const rightLines = wrapLines(font, RECEIVED_7, 5.2, rightW2 - 8);
    const boxH = Math.min(
      Math.max(leftLines.length * LINE_H, rightLines.length * 6.2) + 16,
      Math.max(flow.y - FLOOR - 50, 100),
    );
    page.drawRectangle({
      x: MARGIN,
      y: top - boxH,
      width: leftW2,
      height: boxH,
      borderColor: RULE,
      borderWidth: 0.55,
    });
    page.drawRectangle({
      x: MARGIN + leftW2,
      y: top - boxH,
      width: rightW2,
      height: boxH,
      borderColor: RULE,
      borderWidth: 0.55,
    });
    leftLines.slice(0, Math.floor((boxH - 8) / LINE_H)).forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN + 4,
        y: top - 8 - BODY - i * LINE_H,
        size: BODY,
        font,
        color: INK,
      });
    });
    rightLines.slice(0, Math.floor((boxH - 8) / 6.2)).forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN + leftW2 + 4,
        y: top - 8 - 5.2 - i * 6.2,
        size: 5.2,
        font,
        color: INK,
      });
    });
    flow.consume(boxH);
  }

  drawParagraph(flow, 'AS AGENT ON BEHALF OF THE CARRIER', {
    font: bold,
    size: BODY,
    x: MARGIN + CONTENT_W * 0.45,
    width: CONTENT_W * 0.55,
    lineH: LINE_H,
    gap: 2,
  });
  drawParagraph(flow, 'DRAFT', {
    font: bold,
    size: 9,
    x: MARGIN + CONTENT_W * 0.8,
    width: CONTENT_W * 0.2,
    lineH: 10,
    gap: 2,
  });

  const payable = t(src.freightPayableAt) || loading;
  {
    const w = [CONTENT_W * 0.5, CONTENT_W * 0.5];
    const h = metaH(fonts, [payable, t(src.numberOfBls)], w);
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, h, 'Freight payable at:', payable);
    drawMetaCell(
      flow.page,
      fonts,
      MARGIN + w[0]!,
      flow.y,
      w[1]!,
      h,
      'Number of original bills of lading',
      t(src.numberOfBls),
    );
    flow.consume(h);
  }

  stampFooter(flow, fonts, printedBy, printedDate);
  const bytes = await pdf.save();
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}

async function draw8(ctx: DrawCtx): Promise<Blob> {
  const { pdf, fonts, logo, src, org, printedBy, printedDate } = ctx;
  const { font, bold } = fonts;
  const flow = new PdfFlow({
    pdf,
    pageSize: [PAGE_W, PAGE_H],
    inset: INSET,
    floor: FLOOR,
    continuationHeader: (page) =>
      drawContinuationHeader(page, org, fonts, 'MULTI-MODAL TRANSPORT DOCUMENT', {
        pageW: PAGE_W,
        pageH: PAGE_H,
        margin: MARGIN,
        inset: INSET,
      }),
  });

  flow.begin((page) => {
    const top = PAGE_H - INSET - 4;
    const title = 'MULTI-MODAL TRANSPORT DOCUMENT';
    page.drawText(title, {
      x: MARGIN,
      y: top - 12,
      size: 11,
      font: bold,
      color: NAVY,
    });
    const hbl = `HBL : ${t(src.hblNo || src.hawbNo)}`;
    page.drawText(hbl.slice(0, 36), {
      x: PAGE_W - MARGIN - measure(bold, hbl.slice(0, 36), META),
      y: top - 12,
      size: META,
      font: bold,
      color: INK,
    });
    if (logo?.image) {
      const lw = Math.min(logo.width, 100);
      const lh = Math.min(logo.height, 44);
      page.drawImage(logo.image, {
        x: PAGE_W - MARGIN - lw,
        y: top - 20 - lh,
        width: lw,
        height: lh,
      });
    }
    return top - 36;
  });

  const leftW = CONTENT_W * 0.55;
  const rightW = CONTENT_W - leftW;
  const shipper = cleanLines(src.shipperLines).join('\n');
  const consignee = cleanLines(src.consigneeLines).join('\n');
  const notify = cleanLines(src.notifyLines).join('\n');
  const mtdNo = t(src.hblNo || src.hawbNo);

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
    wrapLines(bold, mtdNo, META, rightW - 10).forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN + leftW + 4,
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
    const top = flow.y;
    const h = boxedParty(flow.page, fonts, MARGIN, top, leftW, 'Consignee (or order)', consignee, {
      minH: 44,
    });
    flow.page.drawRectangle({
      x: MARGIN + leftW,
      y: top - h,
      width: rightW,
      height: h,
      borderColor: RULE,
      borderWidth: 0.65,
    });
    flow.consume(h);
  }

  {
    flow.ensure(90);
    const page = flow.page;
    const top = flow.y;
    const nH = boxedParty(
      page,
      fonts,
      MARGIN,
      top,
      leftW,
      'Notify Address\n(No responsibility shall be attached to MTO or his agents for failure to notify)',
      notify,
      { minH: 56 },
    );
    const legalLines = wrapLines(font, TAKEN_8, 5, rightW - 8);
    const h = Math.max(nH, Math.min(8 + legalLines.length * 6.2 + 4, 150));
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
        y: top - 8 - 5 - i * 6.2,
        size: 5,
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
  const agent = deliveryAgent(org);
  const move = t(src.loadType) || 'FCL';

  {
    const w = [CONTENT_W * 0.28, CONTENT_W * 0.32, CONTENT_W * 0.4];
    const h = metaH(fonts, [t(src.preCarriage), receipt, agent], w);
    flow.ensure(Math.max(h, 48));
    const hh = Math.max(h, 48);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, hh, 'Pre-Carriage by', t(src.preCarriage));
    drawMetaCell(flow.page, fonts, MARGIN + w[0]!, flow.y, w[1]!, hh, 'Place of Receipt', receipt);
    boxedParty(flow.page, fonts, MARGIN + w[0]! + w[1]!, flow.y, w[2]!, 'Delivery Agent', agent, {
      minH: hh,
    });
    flow.consume(hh);
  }
  {
    const w = [CONTENT_W * 0.28, CONTENT_W * 0.14, CONTENT_W * 0.58];
    const h = metaH(fonts, [vessel.vessel, vessel.voy, loading], w);
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, h, 'Ocean vessel', vessel.vessel);
    drawMetaCell(flow.page, fonts, MARGIN + w[0]!, flow.y, w[1]!, h, 'Voy No.', vessel.voy);
    drawMetaCell(
      flow.page,
      fonts,
      MARGIN + w[0]! + w[1]!,
      flow.y,
      w[2]!,
      h,
      'Port of Loading',
      loading,
    );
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
        ['Mode / Means of Transport', move],
        ['Route / Place of Transshipment', ''],
      ] as Array<[string, string]>
    ).forEach(([lab, val], i) => {
      drawMetaCell(flow.page, fonts, x, flow.y, w[i]!, h, lab, val);
      x += w[i]!;
    });
    flow.consume(h);
  }

  const seal = t(src.sealNo);
  const ctrCol = [
    t(src.containerNo) ? `${t(src.containerNo)} - ${t(src.containerType)}` : '',
    seal ? `Actual Seal : ${seal}` : '',
    seal ? `Custom Seal : ${seal}` : '',
    seal ? `Manifest Seal : ${seal}` : '',
    seal ? `Line Seal : ${seal}` : '',
  ]
    .filter(Boolean)
    .join('\n');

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
      'Container Nos.(s) / Seal No.',
      'Marks and Numbers',
      'Number of packages, kinds of packages, general description of goods (said to contain)',
      'Gross Weight Kgs.',
      'Measurement M3',
    ],
    [
      {
        cells: [
          ctrCol,
          t(src.marks) || 'NIL MARKS',
          `${pkgs(src)}\n${cargoDesc(src)}`,
          withUnit(src.grossWeight || '', 'KGS'),
          withUnit(src.measurement || '', 'CBM'),
        ],
      },
    ],
    fonts,
  );

  const sob = t(src.shippedOnBoardDate || src.onBoardDate);
  flow.consume(4);
  drawParagraph(flow, `SHIPPED ON BOARD:${sob.replace(/\s+/g, '')}`, {
    font: bold,
    size: BODY,
    x: MARGIN,
    width: CONTENT_W * 0.7,
    lineH: LINE_H,
    gap: 1,
  });
  drawParagraph(flow, 'Particulars above furnished by shipper/consignor', {
    font,
    size: HDR,
    x: MARGIN,
    width: CONTENT_W * 0.7,
    lineH: 7,
    color: MUTED,
    gap: 1,
  });
  drawParagraph(flow, 'DRAFT', {
    font: bold,
    size: 9,
    x: MARGIN + CONTENT_W * 0.8,
    width: CONTENT_W * 0.2,
    lineH: 10,
    gap: 4,
  });

  const payable = t(src.freightPayableAt) || loading;
  const freight = normalizeFreight(src.freightTermsNote || src.incoterm || '');
  const issue = [t(src.executedAt), t(src.invoiceDate || src.executedOn)].filter(Boolean).join(' ');
  {
    const w = [CONTENT_W * 0.25, CONTENT_W * 0.25, CONTENT_W * 0.25, CONTENT_W * 0.25];
    const h = metaH(fonts, [freight, payable, t(src.numberOfBls), issue], w);
    flow.ensure(h);
    let x = MARGIN;
    (
      [
        ['Freight & Charges Amount', freight],
        ['Freight payable at', payable],
        ['Number of original MTD(s)', t(src.numberOfBls)],
        ['Place and Date of Issue', issue],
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
    page.drawText(org.company.slice(0, 36), {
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

/**
 * HBL Draft Report Format 6 / 7 / 8 — Jasper BL / Ocean BL / Multimodal MTD
 * dedicated growing-cell faces. Skips measured fixed-slot stamps.
 * Page 2 Terms & Conditions are appended by catalogue generate (official BL T&C).
 */
export async function generateHblDraftFormat678FamilyPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  const variant = resolveHblDraft678FamilyVariant(code);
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
  if (variant === '6') return draw6(ctx);
  if (variant === '7') return draw7(ctx);
  return draw8(ctx);
}

export {
  HBL_DRAFT_FORMAT_6_CODE,
  HBL_DRAFT_FORMAT_7_CODE,
  HBL_DRAFT_FORMAT_8_CODE,
  isHblDraftFormat6Code,
  isHblDraftFormat7Code,
  isHblDraftFormat8Code,
};
