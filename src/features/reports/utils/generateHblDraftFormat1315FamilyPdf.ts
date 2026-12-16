import { PDFDocument, StandardFonts, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import type { EmbeddedPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import {
  HBL_DRAFT_FORMAT_13_CODE,
  isHblDraftFormat13Code,
} from '../templates/official/hblDraftFormat13/hblDraftFormat13.types';
import {
  HBL_DRAFT_FORMAT_14_CODE,
  isHblDraftFormat14Code,
} from '../templates/official/hblDraftFormat14/hblDraftFormat14.types';
import {
  HBL_DRAFT_FORMAT_15_CODE,
  isHblDraftFormat15Code,
} from '../templates/official/hblDraftFormat15/hblDraftFormat15.types';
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

export type HblDraft1315FamilyVariant = '13' | '14' | '15';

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

const TAKEN_14 =
  'Taken in charge in apparently good condition herein at the placeof receipt for tansport and delivery as mentained above unless otherwise stated. The MTO in accordance with the provition contained in the MTD undertakes to perform or to procure the perfor-mance of the multimodal transport from the place at which the goods are taken in charge, to the place designated for delivery & assume responsiblity for such transport.\n\nOne of the MTD (S) must be surrendered, duly endorsed exchange for the goods in witness where of the original MTD all of this tenor & date have been singed in the number indicated below one of which being accompolished the other (s) to be void.';

const TAKEN_15 =
  'Taken in Charge in apparently good condition, herein at the place of receipt, for transport and delivery as mentioned above, unless otherwise stated. The MTO, in accordance with the provisions contained in the MTD, undertakes to perform or to procure the performance of the multimodal transport from the place at which the goods are taken in charge, to the place designated for delivery and assumes the responsibility for such transport.\n\nOne of the MTD(s) must be surrendered, duly endorsed in exchange for the goods in witness where of the original MTD all of this tenor and date have been signed in the number indicated below one of which being accomplished the other(s) to be void.';

const ACCEPT_15 =
  'By accepting this Bill of lading the Merchant expressly accepts and agrees to all its terms and conditions. Freight collect charges, demurrage, detention and packing charges are for Merchant account. Delivery must be taken within 90 days. Inland trucking, weight and volume declarations remain Merchant responsibility.';

export function resolveHblDraft1315FamilyVariant(
  code: string,
): HblDraft1315FamilyVariant | null {
  if (isHblDraftFormat13Code(code)) return '13';
  if (isHblDraftFormat14Code(code)) return '14';
  if (isHblDraftFormat15Code(code)) return '15';
  return null;
}

export function isHblDraft1315FamilyCode(code: string): boolean {
  return resolveHblDraft1315FamilyVariant(code) !== null;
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
    hblNo: data.hblNo || data.hawbNo || 'HBL-SAMPLE-1315',
    referenceNo: data.referenceNo || 'BK-SAMPLE-1315',
    jobNumber: data.jobNumber || 'JOB-SAMPLE-1315',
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

async function draw13(ctx: DrawCtx): Promise<Blob> {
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
    const bl = `B/L No.   ${t(src.hblNo || src.hawbNo)}`;
    page.drawText(bl.slice(0, 40), {
      x: PAGE_W - MARGIN - measure(bold, bl.slice(0, 40), META),
      y: top - 10,
      size: META,
      font: bold,
      color: INK,
    });
    page.drawText('MULTIMODAL TRANSPORT DOCUMENT', {
      x: MARGIN,
      y: top - 24,
      size: 11,
      font: bold,
      color: NAVY,
    });
    if (logo?.image) {
      const lw = Math.min(logo.width, 90);
      const lh = Math.min(logo.height, 40);
      page.drawImage(logo.image, {
        x: PAGE_W - MARGIN - lw,
        y: top - 30 - lh,
        width: lw,
        height: lh,
      });
    }
    return top - 48;
  });

  const leftW = CONTENT_W * 0.58;
  const rightW = CONTENT_W - leftW;
  const shipper = cleanLines(src.shipperLines).join('\n');
  const consignee = cleanLines(src.consigneeLines).join('\n');
  const notify = cleanLines(src.notifyLines).join('\n');
  const agent = deliveryAgent(org);
  const issuer = cleanLines([org.company, ...org.address.split(/\r?\n/).slice(0, 2)]).join('\n');

  {
    flow.ensure(52);
    const top = flow.y;
    const h = boxedParty(flow.page, fonts, MARGIN, top, leftW, 'Consignor :', shipper, {
      minH: 44,
    });
    boxedParty(flow.page, fonts, MARGIN + leftW, top, rightW, 'Issuer', issuer, { minH: h });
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
        'Consignee : (if "TO ORDER" so indicate)',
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
      'Notify address : (Complete with phone, fax, email and name of person)\n(No responsibility shall attach to MTO or his agent of failure to notify)',
      notify,
      { minH: 56 },
    );
    const aH = boxedParty(page, fonts, MARGIN + leftW, top, rightW, 'Delivery Agent', agent, {
      minH: nH,
    });
    flow.consume(Math.max(nH, aH));
  }

  const vessel = vesselParts(src);
  const receipt = t(src.placeOfReceipt || src.pol);
  const loading = t(src.portOfLoading || src.pol);
  const discharge = t(src.portOfDischarge || src.pod);
  const delivery = t(src.placeOfDelivery || src.pod);
  const move = t(src.loadType) || 'FCL';

  {
    const w = [CONTENT_W * 0.5, CONTENT_W * 0.5];
    const h = metaH(fonts, [receipt, loading], w);
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, h, 'Date & Place of acceptance', receipt);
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
  {
    const w = [CONTENT_W * 0.28, CONTENT_W * 0.28, CONTENT_W * 0.22, CONTENT_W * 0.22];
    const h = metaH(fonts, [vessel.combined, delivery, move, ''], w);
    flow.ensure(h);
    let x = MARGIN;
    (
      [
        ['Vessel & Voyage', vessel.combined],
        ['Date & Period of Delivery', delivery],
        ['Modes / means of transport', move],
        ['Route / Place of transhipment (if any)', ''],
      ] as Array<[string, string]>
    ).forEach(([lab, val], i) => {
      drawMetaCell(flow.page, fonts, x, flow.y, w[i]!, h, lab, val);
      x += w[i]!;
    });
    flow.consume(h);
  }

  const ctr = t(src.containerNo)
    ? `${t(src.containerNo)} - ${t(src.containerType)}`
    : t(src.containerType);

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
      'Container No.(s) including size & type',
      'Marks and numbers',
      'Number of packages, kind of packages, general description of goods.',
      'Gross Weight in Kg. (s)',
      'Measurement in m3',
    ],
    [
      {
        cells: [
          ctr,
          [t(src.marks) || 'NIL MARKS', pkgs(src), t(src.loadType)].filter(Boolean).join('\n'),
          `${pkgs(src)} ONLY\n${cargoDesc(src)}`,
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
  drawParagraph(flow, 'Particulars above furnished by consignor/consignee.', {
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
        ['Freight amount', freight],
        ['Freight payable at', payable],
        ['Number of Original MTD(s)', t(src.numberOfBls)],
        ['Place and date of issue', issue],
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

async function draw14(ctx: DrawCtx): Promise<Blob> {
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
    // Logo belongs in the Consignee-right letterhead band (pin), not the title strip.
    return top - 28;
  });

  const leftW = CONTENT_W * 0.55;
  const rightW = CONTENT_W - leftW;
  const shipper = cleanLines(src.shipperLines).join('\n');
  const consignee = cleanLines(src.consigneeLines).join('\n');
  const notify = cleanLines(src.notifyLines).join('\n');
  const mtd = t(src.hblNo || src.hawbNo);
  const ref = t(src.referenceNo || src.jobNumber);
  const agent = deliveryAgent(org);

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
    page.drawText('Shipment Reference No', {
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
    const logoW = logo?.image ? Math.min(logo.width, 100) : 0;
    const hubLines = wrapLines(
      font,
      cleanLines([
        org.company,
        ...org.address.split(/\r?\n/).slice(0, 3),
        org.phone ? `TEL: ${org.phone}` : '',
        org.email ? `EMAIL: ${org.email}` : '',
      ]).join('\n'),
      BODY,
      rightW - logoW - 14,
    );
    const letterH = Math.max(
      52,
      8 + logoH + 4,
      8 + hubLines.length * LINE_H + LABEL + 10,
    );
    flow.ensure(letterH);
    const page = flow.page;
    const top = flow.y;
    const h = boxedParty(page, fonts, MARGIN, top, leftW, 'Consignee', consignee, {
      minH: letterH,
    });
    const bandH = Math.max(h, letterH);
    page.drawRectangle({
      x: MARGIN + leftW,
      y: top - bandH,
      width: rightW,
      height: bandH,
      borderColor: RULE,
      borderWidth: 0.65,
    });
    if (logo?.image) {
      page.drawImage(logo.image, {
        x: MARGIN + leftW + rightW - logoW - 6,
        y: top - 6 - logoH,
        width: logoW,
        height: logoH,
      });
    }
    let cy = top - 8;
    hubLines.forEach((line) => {
      page.drawText(line, {
        x: MARGIN + leftW + 4,
        y: cy - BODY,
        size: BODY,
        font,
        color: INK,
      });
      cy -= LINE_H;
    });
    cy -= 4;
    page.drawText('Registration No. :', {
      x: MARGIN + leftW + 4,
      y: Math.max(top - bandH + 6, cy - LABEL),
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    flow.consume(bandH);
  }

  {
    flow.ensure(90);
    const page = flow.page;
    const top = flow.y;
    const nH = boxedParty(page, fonts, MARGIN, top, leftW, 'Notify', notify, { minH: 56 });
    const legalLines = wrapLines(font, TAKEN_14, 5.2, rightW - 8);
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
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, h, 'Ocean Vessel', vessel.vessel);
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
    const w = [CONTENT_W * 0.4, CONTENT_W * 0.35, CONTENT_W * 0.25];
    const h = metaH(fonts, [discharge, delivery, ''], w);
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, h, 'Port of Discharge', discharge);
    drawMetaCell(flow.page, fonts, MARGIN + w[0]!, flow.y, w[1]!, h, 'Place of Delivery', delivery);
    drawMetaCell(
      flow.page,
      fonts,
      MARGIN + w[0]! + w[1]!,
      flow.y,
      w[2]!,
      h,
      'Route / Place of Transshipment',
      '',
    );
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
      'Container No.(s)',
      'Marks & Numbers',
      'Number of packages, kinds of packages, general description of goods ( said to contain)',
      'Gross Weight',
      'Measurment M3',
    ],
    [
      {
        cells: [
          ctrCol,
          t(src.marks) || 'NIL MARKS',
          `SAID TO CONTAIN / WEIGHT & MEASURE\n${cargoDesc(src)}`,
          withUnit(src.grossWeight || '', 'KGS'),
          withUnit(src.measurement || '', 'CBM'),
        ],
      },
    ],
    fonts,
  );

  flow.consume(4);
  drawParagraph(flow, 'Particulars above furnished by Shipper / Consignor', {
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
        ['Freight & Charges Amount', freight],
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

async function draw15(ctx: DrawCtx): Promise<Blob> {
  const { pdf, fonts, logo, src, org, printedBy, printedDate } = ctx;
  const { font, bold } = fonts;
  const flow = new PdfFlow({
    pdf,
    pageSize: [PAGE_W, PAGE_H],
    inset: INSET,
    floor: FLOOR,
    continuationHeader: (page) =>
      drawContinuationHeader(page, org, fonts, 'Multimodal Transport Document', {
        pageW: PAGE_W,
        pageH: PAGE_H,
        margin: MARGIN,
        inset: INSET,
      }),
  });

  flow.begin((page) => {
    const top = PAGE_H - INSET - 4;
    if (logo?.image) {
      const lw = Math.min(logo.width, 100);
      const lh = Math.min(logo.height, 44);
      page.drawImage(logo.image, {
        x: PAGE_W - MARGIN - lw,
        y: top - lh,
        width: lw,
        height: lh,
      });
    }
    const mtd = `MTD NO. : ${t(src.hblNo || src.hawbNo)}`;
    page.drawText(mtd.slice(0, 36), {
      x: PAGE_W - MARGIN - measure(bold, mtd.slice(0, 36), META) - (logo?.image ? 110 : 0),
      y: top - 12,
      size: META,
      font: bold,
      color: INK,
    });
    const ref = `Shipper Reference No. : ${t(src.referenceNo || src.jobNumber)}`;
    page.drawText(ref.slice(0, 40), {
      x: PAGE_W - MARGIN - measure(font, ref.slice(0, 40), BODY) - (logo?.image ? 110 : 0),
      y: top - 24,
      size: BODY,
      font,
      color: INK,
    });
    return top - 40;
  });

  const leftW = CONTENT_W * 0.55;
  const rightW = CONTENT_W - leftW;
  const shipper = cleanLines(src.shipperLines).join('\n');
  const consignee = cleanLines(src.consigneeLines).join('\n');
  const notify = cleanLines(src.notifyLines).join('\n');

  {
    flow.ensure(52);
    flow.consume(
      boxedParty(flow.page, fonts, MARGIN, flow.y, CONTENT_W, 'Consignor', shipper, { minH: 44 }),
    );
  }
  {
    flow.ensure(48);
    const top = flow.y;
    const h = boxedParty(flow.page, fonts, MARGIN, top, leftW, 'Consignee (or order)', consignee, {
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
    const legalLines = wrapLines(font, TAKEN_15, 5.2, rightW - 8);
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
  const move = t(src.loadType) || 'FCL';

  {
    const w = [CONTENT_W * 0.5, CONTENT_W * 0.5];
    const h = metaH(fonts, [receipt, loading], w);
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, h, 'Place of Acceptance', receipt);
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
  {
    const w = [CONTENT_W * 0.4, CONTENT_W * 0.3, CONTENT_W * 0.3];
    const h = metaH(fonts, [vessel.combined, move, ''], w);
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, h, 'Vessel', vessel.combined);
    drawMetaCell(
      flow.page,
      fonts,
      MARGIN + w[0]!,
      flow.y,
      w[1]!,
      h,
      'Modes /means of transport',
      move,
    );
    drawMetaCell(
      flow.page,
      fonts,
      MARGIN + w[0]! + w[1]!,
      flow.y,
      w[2]!,
      h,
      'Route/ Place of transhipmnet (if any)',
      '',
    );
    flow.consume(h);
  }

  const ctr = t(src.containerNo)
    ? `${t(src.containerNo)} - SEAL NO : ${t(src.sealNo)} ${t(src.containerType)}`
    : '';

  drawTable(
    flow,
    {
      x: MARGIN,
      widths: [0.18, 0.14, 0.14, 0.26, 0.14, 0.14].map((s) => CONTENT_W * s),
      headerFill: PANEL_GREY,
      headerInk: INK,
      border: RULE,
      size: BODY,
      hdrSize: HDR,
      lineH: LINE_H,
      hdrLineH: 7,
      padX: 2,
      padY: 2,
      align: ['l', 'l', 'l', 'l', 'r', 'r'] as Align[],
    },
    [
      'Container No. (s)',
      'Marks and Numbers',
      'Number of Packages',
      'Kind of Packages',
      'Gross Weight',
      'Measurement',
    ],
    [
      {
        cells: [
          ctr,
          t(src.marks) || 'NIL MARKS',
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
  drawParagraph(flow, ACCEPT_15, {
    font,
    size: 5.2,
    x: MARGIN,
    width: CONTENT_W,
    lineH: 6.4,
    color: INK,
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
        ['Number of Original BL/MTD (s)', t(src.numberOfBls)],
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
    flow.ensure(48);
    const page = flow.page;
    const top = flow.y;
    const oH = boxedParty(
      page,
      fonts,
      MARGIN,
      top,
      w[0]!,
      'Other Particulars (if any)',
      'DESTINATION',
      { minH: 40 },
    );
    page.drawRectangle({
      x: MARGIN + w[0]!,
      y: top - oH,
      width: w[1]!,
      height: oH,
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
    page.drawText('Authorised Signatory', {
      x: MARGIN + w[0]! + 4,
      y: top - oH + 10,
      size: HDR,
      font,
      color: MUTED,
    });
    flow.consume(oH);
  }

  // Terms reverse summary page (pin has full DEFINITIONS reverse)
  flow.breakPage();
  drawParagraph(flow, 'DEFINITIONS (TERMS CONTINUED)', {
    font: bold,
    size: 10,
    x: MARGIN,
    width: CONTENT_W,
    lineH: 12,
    color: NAVY,
    gap: 4,
  });
  drawParagraph(
    flow,
    "Carrier, Merchant, Goods, Container, Package, Hague Rules / Hague-Visby / COGSA / COGWA and related definitions apply as set out on the reverse of the Multimodal Transport Document. Clauses covering Carrier's Tariff, Warranty, Negotiability, Merchant's Responsibility, Containers, Temperature control, Lien, General Average and Arbitration continue on the reverse hereof.",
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

/**
 * HBL Draft Report Format 13 / 14 / 15 — Multimodal Transport Document faces.
 * Distinct from FG_HBL_FORMAT_14 (Jasper 14). Growing cells; skips measured stamps.
 */
export async function generateHblDraftFormat1315FamilyPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  const variant = resolveHblDraft1315FamilyVariant(code);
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
  if (variant === '13') return draw13(ctx);
  if (variant === '14') return draw14(ctx);
  return draw15(ctx);
}

export {
  HBL_DRAFT_FORMAT_13_CODE,
  HBL_DRAFT_FORMAT_14_CODE,
  HBL_DRAFT_FORMAT_15_CODE,
  isHblDraftFormat13Code,
  isHblDraftFormat14Code,
  isHblDraftFormat15Code,
};
