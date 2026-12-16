import { PDFDocument, StandardFonts, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import type { EmbeddedPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import {
  HBL_DRAFT_FORMAT_151_CODE,
  isHblDraftFormat151Code,
} from '../templates/official/hblDraftFormat151/hblDraftFormat151.types';
import {
  HBL_DRAFT_FORMAT_171_CODE,
  isHblDraftFormat171Code,
} from '../templates/official/hblDraftFormat171/hblDraftFormat171.types';
import {
  HBL_DRAFT_FORMAT_172_CODE,
  isHblDraftFormat172Code,
} from '../templates/official/hblDraftFormat172/hblDraftFormat172.types';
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

export type HblDraft151FamilyVariant = '151' | '171' | '172';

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

const RECEIVED_151 =
  'Received From the shipper by the carrier in apparent Good order and condition (unless otherwise indicated herein) the total number of containers or packages or units indicated in the relevant boxes for carriage subject to all terms and condition provided for on the face and reverse of this bill of lading from the place of receipt or port of loading whichever is applicable to the port of discharge or place of delivery whichever is applicable or so near there to as they may safely get the goods specified. One original bill of lading duly endorsed must be surrendered by merchant to the carrier at the port of discharge or at some other location acceptable to the carrier before arranging the delivery of goods. In accepting this bill of lading the merchant expressly accepts and agrees to all its terms and conditions whether printed, stamped or written, or otherwise incorporated, notwithstanding the non-signing of the Bill of lading by the merchant. IN WITNESS of the contract herein contained the number of Original Bill Of Lading stated at the relevant box has been issued. One of which being accomplished, the other(s) to be void.';

const LEGAL_151 =
  'Received in good order and condition, unless otherwise noted herein, at the place of receipt for transport and delivery as mentioned above the particulars as stated above by shipper and the weight, quantity, condition, contents and value of goods are unknown to the carrier. Quality, quantity and nature of the cargo stuffed inside the container by the shipper is unknown to the carrier. One of these Combined Transport Bill of Lading must be surrendered duly endorsed in exchange for the goods. IN WITNESS whereof the original Combined Transport Bill of Lading all of this tenor and date have been signed in the number stated below one of which being accomplished and the other(s) to be void. The contract evidenced by or contained in this bill of lading is governed by the law of UAE and any claim dispute arising hereunder or in connection herewith shall be determined by the courts in UAE and no other courts. Cargo insurance not provided by the carriers. Destination THC, Container Detention charges and all other applicable ancillaries are payable at destination by consignee.';

const RECEIVED_172 =
  'RECEIVED by the Carrier the Goods as specified above in apparent good order and condition unless otherwise stated, to be transported to such place as agreed, authorised or permitted herein and subject to all the terms and conditions appearing on the front and reverse of this Bill of Lading to which the Merchant agrees by accepting the Bill of Lading, any local privileges and customs notwithstanding. The particulars given above as stated by the shipper and the weight, measure, quantity, condition, contents and value of the Goods are unknown to the Carrier.\n\nIn WITNESS whereof one (1) original Bill of Lading has been signed if not otherwise stated above, the same being accomplished the other(s), if any, to be void. If required by the Carrier one (1) original Bill of Lading must be surrendered duly endorsed in exchange for the Goods or delivery order.';

const NOTE_172 =
  "NOTE\nThe Merchant's attention is called to the fact that according to Clauses 10, 11 and 12 of this bill of Lading, the liability of the Carrier is, in most cases, limited in respect of loss of or damage to the goods and delay.\n\nLAW AND JURISDICTION CLAUSE\nThe Contract evidenced by or contained in this Bill of Lading shall be governed by the law of U.A.E. and any claim or dispute arising hereunder or in connection herewith shall (without prejudice to the Carrier's right to commence proceedings in any other jurisdiction) be subject to the jurisdiction of the Courts of U.A.E.";

export function resolveHblDraft151FamilyVariant(
  code: string,
): HblDraft151FamilyVariant | null {
  if (isHblDraftFormat151Code(code)) return '151';
  if (isHblDraftFormat171Code(code)) return '171';
  if (isHblDraftFormat172Code(code)) return '172';
  return null;
}

export function isHblDraft151FamilyCode(code: string): boolean {
  return resolveHblDraft151FamilyVariant(code) !== null;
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
    hblNo: data.hblNo || data.hawbNo || 'HBL-SAMPLE-151',
    referenceNo: data.referenceNo || 'BK-SAMPLE-151',
    jobNumber: data.jobNumber || 'JOB-SAMPLE-151',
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
  const ctr = t(src.containerNo);
  const type = t(src.containerType);
  if (ctr) lines.push(type ? `${ctr} - ${type}` : ctr);
  else if (type) lines.push(type);
  const seal = t(src.sealNo);
  if (seal) lines.push(`Actual Seal : ${seal}`);
  return lines.join('\n');
}

function marksContainerCell(src: InvoiceFormatPdfData): string {
  return [t(src.marks) || 'NIL MARKS', containerCell(src)].filter(Boolean).join('\n');
}

function typeOrPkgs(src: InvoiceFormatPdfData): string {
  const pcs = t(src.pieces);
  return pcs ? `${pcs} PACKAGES` : '';
}

function deliveryAgent(org: OrgBlock): string {
  return cleanLines([
    org.company,
    ...org.address.split(/\r?\n/).slice(0, 2),
    org.phone ? `TEL: ${org.phone}` : '',
    org.email ? `EMAIL: ${org.email}` : '',
  ]).join('\n');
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

async function draw151(ctx: DrawCtx): Promise<Blob> {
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
    const title = 'BILL OF LADING';
    page.drawText(title, {
      x: PAGE_W - MARGIN - measure(bold, title, 12),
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
    const sub =
      'FOR COMBINED TRANSPORT SHIPMENT OR PORT TO PORT SHIPMENT NOT NEGOTIABLE UNLESS CONSIGNED "TO ORDER"';
    wrapLines(font, sub, 6, CONTENT_W * 0.72).forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN,
        y: top - 28 - i * 7.5,
        size: 6,
        font,
        color: MUTED,
      });
    });
    return top - 48;
  });

  const leftW = CONTENT_W * 0.55;
  const rightW = CONTENT_W - leftW;
  const shipper = cleanLines(src.shipperLines).join('\n');
  const consignee = cleanLines(src.consigneeLines).join('\n');
  const notify = cleanLines(src.notifyLines).join('\n');
  const bl = t(src.hblNo || src.hawbNo);

  {
    flow.ensure(56);
    const page = flow.page;
    const top = flow.y;
    const h = boxedParty(page, fonts, MARGIN, top, leftW, 'Consignor / Shipper', shipper, {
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
    page.drawText('B/L No:', {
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
    flow.ensure(48);
    const h = boxedParty(
      flow.page,
      fonts,
      MARGIN,
      flow.y,
      leftW,
      "Consignee (If * To order* so indicate)",
      consignee,
      { minH: 44 },
    );
    flow.page.drawRectangle({
      x: MARGIN + leftW,
      y: flow.y - h,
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
    const nH = boxedParty(page, fonts, MARGIN, top, leftW, 'Notify Party / Address', notify, {
      minH: 56,
    });
    const legalLines = wrapLines(font, RECEIVED_151, 5.2, rightW - 8);
    const legalH = 8 + legalLines.length * 6.2 + 4;
    const h = Math.max(nH, Math.min(legalH, 140));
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
  const loading = t(src.portOfLoading || src.pol);
  const discharge = t(src.portOfDischarge || src.pod);
  const delivery = t(src.placeOfDelivery || src.pod);

  {
    const w = [CONTENT_W * 0.5, CONTENT_W * 0.5];
    const h = metaH(fonts, [vessel.combined, `${receipt}\n${loading}`], w);
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, h, 'Vessel / Voyage', vessel.combined);
    drawMetaCell(
      flow.page,
      fonts,
      MARGIN + w[0]!,
      flow.y,
      w[1]!,
      h,
      'Place of Receipt / Port of Loading',
      [receipt, loading !== receipt ? `Port of Loading: ${loading}` : ''].filter(Boolean).join('\n'),
    );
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

  drawParagraph(
    flow,
    "PARTICULARS OF GOODS AS DECLARED BY SHIPPER, CARRIER NOT RESPONSIBLE, SHIPPER'S LOAD,STOW,COUNT,SEAL, SAID TO CONTAIN WEIGH",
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
      widths: [0.2, 0.14, 0.38, 0.15, 0.13].map((s) => CONTENT_W * s),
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
      'Marks & Numbers',
      'Number of packages',
      'Description of goods (said to contain)',
      'Gross Weight',
      'Measurement M3',
    ],
    [
      {
        cells: [
          marksContainerCell(src),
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
  drawParagraph(flow, LEGAL_151, {
    font,
    size: 5.2,
    x: MARGIN,
    width: CONTENT_W,
    lineH: 6.4,
    color: INK,
    gap: 4,
  });

  const payable = t(src.freightPayableAt) || loading;
  const freight = normalizeFreight(src.freightTermsNote || src.incoterm || '').replace(
    /^FREIGHT\s+/i,
    '',
  );
  const issue = [t(src.executedAt), t(src.invoiceDate || src.executedOn)].filter(Boolean).join(' / ');
  {
    const w = [CONTENT_W * 0.35, CONTENT_W * 0.3, CONTENT_W * 0.35];
    const vals = [payable, t(src.numberOfBls), issue];
    const h = metaH(fonts, vals, w);
    flow.ensure(h);
    let x = MARGIN;
    (
      [
        ['Freight Details Payable at', payable],
        ['Number of Original Bl(s)', t(src.numberOfBls)],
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
    flow.ensure(52);
    const page = flow.page;
    const top = flow.y;
    const aH = boxedParty(page, fonts, MARGIN, top, w[0]!, 'Delivery Agent', agent, { minH: 44 });
    page.drawRectangle({
      x: MARGIN + w[0]!,
      y: top - aH,
      width: w[1]!,
      height: aH,
      borderColor: RULE,
      borderWidth: 0.65,
    });
    page.drawText('Signed On behalf of Carrier', {
      x: MARGIN + w[0]! + 4,
      y: top - LABEL - 1,
      size: LABEL,
      font: bold,
      color: MUTED,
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

  // Page-2 annex (pin has dedicated container table) — force new page when tight
  if (flow.y < FLOOR + 220) {
    flow.ensure(FLOOR + 400);
  }

  drawParagraph(flow, 'BILL OF LADING', {
    font: bold,
    size: 11,
    x: MARGIN,
    width: CONTENT_W,
    lineH: 14,
    color: NAVY,
    gap: 2,
  });
  drawParagraph(flow, `Bill of Lading No. : ${bl}`, {
    font: bold,
    size: BODY,
    x: MARGIN,
    width: CONTENT_W,
    lineH: LINE_H,
    gap: 4,
  });

  {
    const w = [CONTENT_W * 0.28, CONTENT_W * 0.28, CONTENT_W * 0.22, CONTENT_W * 0.22];
    const vals = [loading, discharge, payable, freight || 'PREPAID'];
    const h = metaH(fonts, vals, w);
    flow.ensure(h);
    let x = MARGIN;
    (
      [
        ['Port of Loading', loading],
        ['Port of Discharge', discharge],
        ['Freight Payable at', payable],
        ['Freight Status', vals[3]!],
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
      widths: [0.18, 0.12, 0.12, 0.18, 0.14, 0.14, 0.12].map((s) => CONTENT_W * s),
      headerFill: PANEL_GREY,
      headerInk: INK,
      border: RULE,
      size: BODY,
      hdrSize: HDR,
      lineH: LINE_H,
      hdrLineH: 7,
      padX: 2,
      padY: 2,
      align: ['l', 'l', 'l', 'l', 'r', 'r', 'r'] as Align[],
    },
    ['CONTAINER', 'TYPE', 'SEAL NO.', 'PACKAGES', 'NET WT(KGS)', 'GR WT(KGS)', 'CBM'],
    [
      {
        cells: [
          t(src.containerNo),
          t(src.containerType),
          t(src.sealNo),
          typeOrPkgs(src),
          withUnit(src.netWeight || '', ''),
          withUnit(src.grossWeight || '', ''),
          withUnit(src.measurement || '', ''),
        ],
      },
      {
        cells: [
          'TOTAL',
          '',
          '',
          typeOrPkgs(src),
          '',
          withUnit(src.grossWeight || '', ''),
          withUnit(src.measurement || '', ''),
        ],
        bold: true,
      },
    ],
    fonts,
  );

  stampFooter(flow, fonts, printedBy, printedDate);
  const bytes = await pdf.save();
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}

async function draw171(ctx: DrawCtx): Promise<Blob> {
  const { pdf, fonts, logo, src, org, printedBy, printedDate } = ctx;
  const { font, bold } = fonts;
  const flow = new PdfFlow({
    pdf,
    pageSize: [PAGE_W, PAGE_H],
    inset: INSET,
    floor: FLOOR,
    continuationHeader: (page) =>
      drawContinuationHeader(
        page,
        org,
        fonts,
        'MULTIMODAL TRANSPORT DOCUMENT OR PORT TO PORT SHIPMENT',
        { pageW: PAGE_W, pageH: PAGE_H, margin: MARGIN, inset: INSET },
      ),
  });

  flow.begin((page) => {
    const top = PAGE_H - INSET - 4;
    const title = 'MULTIMODAL TRANSPORT DOCUMENT OR PORT TO PORT SHIPMENT';
    wrapLines(bold, title, 9, CONTENT_W * 0.72).forEach((line, i) => {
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
      const lw = Math.min(logo.width, 100);
      const lh = Math.min(logo.height, 42);
      page.drawImage(logo.image, {
        x: PAGE_W - MARGIN - lw,
        y: top - 24 - lh,
        width: lw,
        height: lh,
      });
    }
    page.drawText("NOT NEGOTIABLE UNLESS CONSIGNEE 'TO ORDER'", {
      x: MARGIN,
      y: top - 36,
      size: 6,
      font,
      color: MUTED,
    });
    return top - 52;
  });

  const shipper = cleanLines(src.shipperLines).join('\n');
  const consignee = cleanLines(src.consigneeLines).join('\n');
  const notify = cleanLines(src.notifyLines).join('\n');

  {
    flow.ensure(48);
    flow.consume(
      boxedParty(flow.page, fonts, MARGIN, flow.y, CONTENT_W, 'Consignor', shipper, { minH: 44 }),
    );
  }
  {
    flow.ensure(44);
    flow.consume(
      boxedParty(flow.page, fonts, MARGIN, flow.y, CONTENT_W, 'Consignee', consignee, {
        minH: 40,
      }),
    );
  }
  {
    flow.ensure(44);
    flow.consume(
      boxedParty(flow.page, fonts, MARGIN, flow.y, CONTENT_W, 'Notify Party', notify, {
        minH: 40,
      }),
    );
  }

  const vessel = vesselLine(src);
  const receipt = t(src.placeOfReceipt || src.pol);
  const loading = t(src.portOfLoading || src.pol);
  const discharge = t(src.portOfDischarge || src.pod);
  const delivery = t(src.placeOfDelivery || src.pod);
  const bl = t(src.hblNo || src.hawbNo);
  const loadType = t(src.loadType) || 'FCL';

  {
    const w = [CONTENT_W * 0.35, CONTENT_W * 0.35, CONTENT_W * 0.3];
    const h = metaH(fonts, [receipt, loading, bl], w);
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, h, 'Place of Receipt', receipt);
    drawMetaCell(flow.page, fonts, MARGIN + w[0]!, flow.y, w[1]!, h, 'Port of Loading', loading);
    drawMetaCell(flow.page, fonts, MARGIN + w[0]! + w[1]!, flow.y, w[2]!, h, 'MTD NO', bl);
    flow.consume(h);
  }
  {
    const w = [CONTENT_W * 0.28, CONTENT_W * 0.28, CONTENT_W * 0.28, CONTENT_W * 0.16];
    const h = metaH(fonts, [vessel.combined, discharge, delivery, loadType], w);
    flow.ensure(h);
    let x = MARGIN;
    (
      [
        ['Vessel Name / Voy', vessel.combined],
        ['Port of Discharge', discharge],
        ['Final place of delivery', delivery],
        ['Type of Move', loadType],
      ] as Array<[string, string]>
    ).forEach(([lab, val], i) => {
      drawMetaCell(flow.page, fonts, x, flow.y, w[i]!, h, lab, val);
      x += w[i]!;
    });
    flow.consume(h);
  }

  drawParagraph(flow, 'SAID TO CONTAIN / SAID TO WEIGHT/MEASURE', {
    font: bold,
    size: HDR,
    x: MARGIN,
    width: CONTENT_W,
    lineH: 7,
    color: MUTED,
    gap: 2,
  });

  const cargoBody = [
    cargoDescription(src),
    t(src.netWeight) ? `Net Weight: ${withUnit(src.netWeight, 'KGS')}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  drawTable(
    flow,
    {
      x: MARGIN,
      widths: [0.22, 0.16, 0.34, 0.15, 0.13].map((s) => CONTENT_W * s),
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
      'Marks and Numbers / Container Nos',
      'Number and kind of Packages',
      'Description of Goods',
      'Gross Weight',
      'Measurement',
    ],
    [
      {
        cells: [
          marksContainerCell(src),
          typeOrPkgs(src),
          cargoBody,
          withUnit(src.grossWeight || '', 'KGS'),
          withUnit(src.measurement || '', 'CBM'),
        ],
      },
    ],
    fonts,
  );

  flow.consume(4);
  drawParagraph(flow, '***CONTAINER INFO***', {
    font: bold,
    size: BODY,
    x: MARGIN,
    width: CONTENT_W,
    lineH: LINE_H,
    gap: 2,
  });
  drawTable(
    flow,
    {
      x: MARGIN,
      widths: [0.22, 0.14, 0.16, 0.18, 0.16, 0.14].map((s) => CONTENT_W * s),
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
    ['Container', 'Type', 'Seal', 'Packages', 'Gross Wt', 'CBM'],
    [
      {
        cells: [
          t(src.containerNo),
          t(src.containerType),
          t(src.sealNo),
          typeOrPkgs(src),
          withUnit(src.grossWeight || '', 'KGS'),
          withUnit(src.measurement || '', 'CBM'),
        ],
      },
    ],
    fonts,
  );

  const payable = t(src.freightPayableAt) || loading;
  const freight = normalizeFreight(src.freightTermsNote || src.incoterm || '').replace(
    /^FREIGHT\s+/i,
    '',
  );
  const sob = t(src.shippedOnBoardDate || src.onBoardDate);
  const issue = [t(src.executedAt), t(src.invoiceDate || src.executedOn)].filter(Boolean).join(' ');

  flow.consume(4);
  {
    const w = [CONTENT_W * 0.25, CONTENT_W * 0.35, CONTENT_W * 0.2, CONTENT_W * 0.2];
    const vals = ['1', sob, payable, t(src.numberOfBls)];
    const h = metaH(fonts, vals, w);
    flow.ensure(h);
    let x = MARGIN;
    (
      [
        ['No of Container', '1'],
        ['Shipped on board date', sob],
        ['Freight Payable at', payable],
        ['No of originals', t(src.numberOfBls)],
      ] as Array<[string, string]>
    ).forEach(([lab, val], i) => {
      drawMetaCell(flow.page, fonts, x, flow.y, w[i]!, h, lab, val);
      x += w[i]!;
    });
    flow.consume(h);
  }

  drawParagraph(
    flow,
    'Above Particulars as declared by Consignee/Consignor Without Responsibility of warranty as to correctness by Carrier',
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

  {
    const agent = deliveryAgent(org);
    const w = [CONTENT_W * 0.55, CONTENT_W * 0.45];
    flow.ensure(52);
    const page = flow.page;
    const top = flow.y;
    const aH = boxedParty(page, fonts, MARGIN, top, w[0]!, 'Delivery Agent', agent, { minH: 44 });
    page.drawRectangle({
      x: MARGIN + w[0]!,
      y: top - aH,
      width: w[1]!,
      height: aH,
      borderColor: RULE,
      borderWidth: 0.65,
    });
    page.drawText(`For : ${org.company}`, {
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

  {
    const w = [CONTENT_W * 0.25, CONTENT_W * 0.25, CONTENT_W * 0.5];
    const h = metaH(fonts, [freight || 'PREPAID', payable, issue], w);
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, h, 'Freight', freight || 'PREPAID');
    drawMetaCell(
      flow.page,
      fonts,
      MARGIN + w[0]!,
      flow.y,
      w[1]!,
      h,
      'Freight Payable At',
      payable,
    );
    drawMetaCell(
      flow.page,
      fonts,
      MARGIN + w[0]! + w[1]!,
      flow.y,
      w[2]!,
      h,
      'Place and Date',
      issue,
    );
    flow.consume(h);
  }

  drawParagraph(flow, 'Weight and Measurement of container not to be included', {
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

async function draw172(ctx: DrawCtx): Promise<Blob> {
  const { pdf, fonts, logo, src, org, printedBy, printedDate } = ctx;
  const { font, bold } = fonts;
  const flow = new PdfFlow({
    pdf,
    pageSize: [PAGE_W, PAGE_H],
    inset: INSET,
    floor: FLOOR,
    continuationHeader: (page) =>
      drawContinuationHeader(page, org, fonts, 'COMBINED TRANSPORT BILL OF LADING', {
        pageW: PAGE_W,
        pageH: PAGE_H,
        margin: MARGIN,
        inset: INSET,
      }),
  });

  flow.begin((page) => {
    const top = PAGE_H - INSET - 4;
    const title = 'COMBINED TRANSPORT BILL OF LADING';
    page.drawText(title, {
      x: MARGIN,
      y: top - 12,
      size: 11,
      font: bold,
      color: NAVY,
    });
    if (logo?.image) {
      const lw = Math.min(logo.width, 90);
      const lh = Math.min(logo.height, 38);
      page.drawImage(logo.image, {
        x: PAGE_W - MARGIN - lw,
        y: top - 16 - lh,
        width: lw,
        height: lh,
      });
    }
    return top - 44;
  });

  const leftW = CONTENT_W * 0.58;
  const rightW = CONTENT_W - leftW;
  const shipper = cleanLines(src.shipperLines).join('\n');
  const consignee = cleanLines(src.consigneeLines).join('\n');
  const notify = cleanLines(src.notifyLines).join('\n');
  const bl = t(src.hblNo || src.hawbNo);
  const ref = t(src.referenceNo || src.jobNumber);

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
    page.drawText('Bill of Lading Number', {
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
    page.drawText("Shipper's Reference", {
      x: MARGIN + leftW + 4,
      y: top - LABEL - 4 - META - LINE_H - 6,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    wrapLines(font, ref, BODY, rightW - 10).forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN + leftW + 4,
        y: top - LABEL - 4 - META - LINE_H - 6 - LABEL - 2 - BODY - i * LINE_H,
        size: BODY,
        font,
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
        "Consignee (if 'To Order' so indicate)",
        consignee,
        { minH: 44 },
      ),
    );
  }

  {
    flow.ensure(56);
    const page = flow.page;
    const top = flow.y;
    const agent = deliveryAgent(org);
    const nH = boxedParty(
      page,
      fonts,
      MARGIN,
      top,
      leftW,
      'Notify Party (No claim shall attach for failure to notify)',
      notify,
      { minH: 48 },
    );
    const aH = boxedParty(page, fonts, MARGIN + leftW, top, rightW, 'For Delivery Apply to :', agent, {
      minH: nH,
    });
    flow.consume(Math.max(nH, aH));
  }

  const vessel = vesselLine(src);
  const receipt = t(src.placeOfReceipt || src.pol);
  const loading = t(src.portOfLoading || src.pol);
  const discharge = t(src.portOfDischarge || src.pod);
  const delivery = t(src.placeOfDelivery || src.pod);
  const payable = t(src.freightPayableAt) || loading;

  {
    const w = [CONTENT_W * 0.35, CONTENT_W * 0.35, CONTENT_W * 0.3];
    const h = metaH(fonts, [receipt, loading, payable], w);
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
      'Freight Payable at',
      payable,
    );
    flow.consume(h);
  }
  {
    const w = [CONTENT_W * 0.28, CONTENT_W * 0.28, CONTENT_W * 0.28, CONTENT_W * 0.16];
    const h = metaH(fonts, [vessel.combined, discharge, delivery, t(src.numberOfBls)], w);
    flow.ensure(h);
    let x = MARGIN;
    (
      [
        ['Vessel & Voy No.', vessel.combined],
        ['Port of Discharge', discharge],
        ['Place of Delivery', delivery],
        ['No.of Original Bills of Lading', t(src.numberOfBls)],
      ] as Array<[string, string]>
    ).forEach(([lab, val], i) => {
      drawMetaCell(flow.page, fonts, x, flow.y, w[i]!, h, lab, val);
      x += w[i]!;
    });
    flow.consume(h);
  }

  const marksBlock = [
    t(src.marks) || 'NIL MARKS',
    t(src.containerNo) ? `CONTAINER NO :\n${containerCell(src)}` : '',
    t(src.grossWeight) ? `GR WT: ${withUnit(src.grossWeight, 'KGS')}` : '',
    t(src.pieces) ? `PKGS: ${typeOrPkgs(src)}` : '',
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
      'MARKS & Nos / CONTAINER Nos',
      'Number and kind of package / description of goods',
      'Gross Weight',
      'Measurement',
    ],
    [
      {
        cells: [
          marksBlock,
          `SAID TO CONTAIN\n${cargoDescription(src)}`,
          withUnit(src.grossWeight || '', 'KGS'),
          withUnit(src.measurement || '', 'CBM'),
        ],
      },
    ],
    fonts,
  );

  const freight = normalizeFreight(src.freightTermsNote || src.incoterm || '').replace(
    /^FREIGHT\s+/i,
    '',
  );
  flow.consume(4);
  drawParagraph(
    flow,
    `DRAFT          ${freight || 'PREPAID'}          SHIPPERS / STOW / LOAD / COUNT`,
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
    const leftLegal = NOTE_172;
    const rightLegal = `Excess Value Declaration : Refer to clause 11 (4) & (5) on reverse side\n\n${RECEIVED_172}`;
    const lw = CONTENT_W * 0.48;
    const rw = CONTENT_W - lw;
    const leftLines = wrapLines(font, leftLegal, 5.2, lw - 8);
    const rightLines = wrapLines(font, rightLegal, 5.2, rw - 8);
    const h = Math.max(leftLines.length, rightLines.length) * 6.2 + 12;
    flow.ensure(Math.min(h, 160));
    const page = flow.page;
    const top = flow.y;
    const boxH = Math.min(h, Math.max(flow.y - FLOOR - 80, 80));
    page.drawRectangle({
      x: MARGIN,
      y: top - boxH,
      width: lw,
      height: boxH,
      borderColor: RULE,
      borderWidth: 0.55,
    });
    page.drawRectangle({
      x: MARGIN + lw,
      y: top - boxH,
      width: rw,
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
    rightLines.slice(0, Math.floor((boxH - 8) / 6.2)).forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN + lw + 4,
        y: top - 8 - 5.2 - i * 6.2,
        size: 5.2,
        font,
        color: INK,
      });
    });
    flow.consume(boxH);
  }

  const sob = t(src.shippedOnBoardDate || src.onBoardDate);
  const issue = t(src.invoiceDate || src.executedOn);
  {
    const w = [CONTENT_W * 0.35, CONTENT_W * 0.3, CONTENT_W * 0.35];
    const h = metaH(fonts, [sob, issue, org.company], w);
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, h, 'SHIPPED ON BOARD by', sob);
    drawMetaCell(
      flow.page,
      fonts,
      MARGIN + w[0]!,
      flow.y,
      w[1]!,
      h,
      'Place and date of',
      issue,
    );
    drawMetaCell(
      flow.page,
      fonts,
      MARGIN + w[0]! + w[1]!,
      flow.y,
      w[2]!,
      h,
      'Signed on behalf of the Carrier',
      `By ${org.company}`,
    );
    flow.consume(h);
  }

  stampFooter(flow, fonts, printedBy, printedDate);
  const bytes = await pdf.save();
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}

/**
 * HBL Draft Jasper 151 / 171 / 172 — dedicated growing-cell faces that skip
 * measured fixed slots. Parties, routing, cargo and legal wrap fully.
 */
export async function generateHblDraftFormat151FamilyPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  const variant = resolveHblDraft151FamilyVariant(code);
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
  if (variant === '151') return draw151(ctx);
  if (variant === '171') return draw171(ctx);
  return draw172(ctx);
}

export {
  HBL_DRAFT_FORMAT_151_CODE,
  HBL_DRAFT_FORMAT_171_CODE,
  HBL_DRAFT_FORMAT_172_CODE,
  isHblDraftFormat151Code,
  isHblDraftFormat171Code,
  isHblDraftFormat172Code,
};
