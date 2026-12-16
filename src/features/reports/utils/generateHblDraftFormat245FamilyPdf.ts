import { PDFDocument, StandardFonts, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import type { EmbeddedPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import {
  HBL_DRAFT_FORMAT_2_CODE,
  isHblDraftFormat2Code,
} from '../templates/official/hblDraftFormat2/hblDraftFormat2.types';
import {
  HBL_DRAFT_FORMAT_4_CODE,
  isHblDraftFormat4Code,
} from '../templates/official/hblDraftFormat4/hblDraftFormat4.types';
import {
  HBL_DRAFT_FORMAT_5_CODE,
  isHblDraftFormat5Code,
} from '../templates/official/hblDraftFormat5/hblDraftFormat5.types';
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

export type HblDraft245FamilyVariant = '2' | '4' | '5';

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

const TAKEN_IN_CHARGE =
  'Taken in charge in apparently good condition hereinat the place of receipt for transport and delivery as mentioned above, unless otherwise stated. The MTO in accordance with the provisions contained in the MTD undertakes to perform or to procure the performance of the multimodal transport from the place at which the goods are taken in charge, to the place designated for delivery and assumes responsibility for such transport.\n\nOne of the MTD(s) must be surrendered, duly endorsed in exchange for the goods. In witness where of the original MTD all of this tenure and date have been signed in the number indicated below one of which being accomplished the other(s) to be void.';

export function resolveHblDraft245FamilyVariant(
  code: string,
): HblDraft245FamilyVariant | null {
  if (isHblDraftFormat2Code(code)) return '2';
  if (isHblDraftFormat4Code(code)) return '4';
  if (isHblDraftFormat5Code(code)) return '5';
  return null;
}

export function isHblDraft245FamilyCode(code: string): boolean {
  return resolveHblDraft245FamilyVariant(code) !== null;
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
      : ['Sample Consignor LLC', 'Chennai Road 12', 'Chennai, India'],
    consigneeLines: data.consigneeLines?.length
      ? data.consigneeLines
      : ['Sample Consignee LLC', 'Jebel Ali Free Zone', 'Dubai, UAE'],
    notifyLines: data.notifyLines?.length
      ? data.notifyLines
      : ['Sample Notify LLC', 'Jebel Ali, UAE'],
    hblNo: data.hblNo || data.hawbNo || 'HBL-SAMPLE-MTD',
    referenceNo: data.referenceNo || 'BK-SAMPLE-MTD',
    jobNumber: data.jobNumber || 'JOB-SAMPLE-MTD',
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

function marksWithSeals(src: InvoiceFormatPdfData, withSeals: boolean): string {
  const lines: string[] = [];
  const ctr = t(src.containerNo);
  const type = t(src.containerType);
  if (ctr) lines.push(type ? `${ctr} - ${type}` : ctr);
  if (withSeals) {
    const seal = t(src.sealNo);
    if (seal) {
      lines.push(`Actual Seal : ${seal}`);
      lines.push(`Custom Seal : ${seal}`);
      lines.push(`Manifest Seal : ${seal}`);
      lines.push(`Line Seal : ${seal}`);
    }
  }
  lines.push(t(src.marks) || 'NIL MARKS');
  return lines.join('\n');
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
  variant: HblDraft245FamilyVariant;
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

async function drawMtd(ctx: DrawCtx): Promise<Blob> {
  const { pdf, fonts, logo, src, org, printedBy, printedDate, variant } = ctx;
  const { font, bold } = fonts;
  const is5 = variant === '5';
  const is4 = variant === '4';
  const title = is5 ? 'MULTI-MODAL TRANSPORT DOCUMENT' : 'MULTIMODAL TRANSPORT DOCUMENT';

  const flow = new PdfFlow({
    pdf,
    pageSize: [PAGE_W, PAGE_H],
    inset: INSET,
    floor: FLOOR,
    continuationHeader: (page) =>
      drawContinuationHeader(page, org, fonts, title, {
        pageW: PAGE_W,
        pageH: PAGE_H,
        margin: MARGIN,
        inset: INSET,
      }),
  });

  flow.begin((page) => {
    const top = PAGE_H - INSET - 4;
    page.drawText(title, {
      x: (PAGE_W - measure(bold, title, is5 ? 11 : 12)) / 2,
      y: top - 12,
      size: is5 ? 11 : 12,
      font: bold,
      color: NAVY,
    });
    return top - 28;
  });

  const leftW = CONTENT_W * 0.55;
  const rightW = CONTENT_W - leftW;
  const shipper = cleanLines(src.shipperLines).join('\n');
  const consignee = cleanLines(src.consigneeLines).join('\n');
  const notify = cleanLines(src.notifyLines).join('\n');
  const mtdNo = t(src.hblNo || src.hawbNo);
  const shipmentRef = t(src.referenceNo || src.jobNumber);
  const vessel = vesselParts(src);

  // Consignor + MTD Number / Shipment Reference (+ Format 4/5 registration / issuer)
  {
    flow.ensure(60);
    const page = flow.page;
    const top = flow.y;
    const h = boxedParty(page, fonts, MARGIN, top, leftW, 'Consignor', shipper, { minH: 52 });
    page.drawRectangle({
      x: MARGIN + leftW,
      y: top - h,
      width: rightW,
      height: h,
      borderColor: RULE,
      borderWidth: 0.65,
    });
    let ry = top - LABEL - 1;
    if (is4 || is5) {
      const regLabel = is4 ? 'Registered No.' : 'Registration No.';
      page.drawText(regLabel, {
        x: MARGIN + leftW + 4,
        y: ry,
        size: LABEL,
        font: bold,
        color: MUTED,
      });
      ry -= BODY + 2;
      if (is4) {
        wrapLines(
          font,
          cleanLines([org.company, ...org.address.split(/\r?\n/).slice(0, 2)]).join('\n'),
          BODY,
          rightW - 10,
        )
          .slice(0, 3)
          .forEach((line, i) => {
            page.drawText(line, {
              x: MARGIN + leftW + 4,
              y: ry - i * LINE_H,
              size: BODY,
              font,
              color: INK,
            });
          });
        ry -= Math.min(3, wrapLines(font, org.company, BODY, rightW - 10).length + 2) * LINE_H;
      } else {
        ry -= 2;
      }
    }
    if (!is5) {
      page.drawText('DRAFT', {
        x: MARGIN + leftW + rightW - measure(bold, 'DRAFT', 9) - 6,
        y: top - 14,
        size: 9,
        font: bold,
        color: INK,
      });
    }
    if ((variant === '2' || is5) && logo?.image) {
      const lw = Math.min(logo.width, 70);
      const lh = Math.min(logo.height, 32);
      page.drawImage(logo.image, {
        x: MARGIN + leftW + rightW - lw - 4,
        y: top - h + 4,
        width: lw,
        height: lh,
      });
    }
    page.drawText('MTD Number', {
      x: MARGIN + leftW + 4,
      y: ry,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    ry -= META + 2;
    wrapLines(bold, mtdNo, META, rightW - 10).forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN + leftW + 4,
        y: ry - i * LINE_H,
        size: META,
        font: bold,
        color: INK,
      });
    });
    ry -= LINE_H + 4;
    const refLabel = is5 ? 'Shipment Ref.' : 'Shipment Reference No';
    page.drawText(refLabel, {
      x: MARGIN + leftW + 4,
      y: ry,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    ry -= BODY + 2;
    wrapLines(font, shipmentRef, BODY, rightW - 10).forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN + leftW + 4,
        y: ry - i * LINE_H,
        size: BODY,
        font,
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
    const nH = boxedParty(page, fonts, MARGIN, top, leftW, 'Notify Address', notify, {
      minH: 56,
    });
    const legalLines = wrapLines(font, TAKEN_IN_CHARGE, is5 ? 5 : 5.2, rightW - 8);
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
        size: is5 ? 5 : 5.2,
        font,
        color: INK,
      });
    });
    flow.consume(h);
  }

  const receipt = t(src.placeOfReceipt || src.pol);
  const loading = t(src.portOfLoading || src.pol);
  const discharge = t(src.portOfDischarge || src.pod);
  const delivery = t(src.placeOfDelivery || src.pod);
  const preCarriage = t(src.preCarriage);
  const agent = deliveryAgent(org);
  const move = t(src.loadType) || 'FCL';

  {
    const w = [CONTENT_W * 0.28, CONTENT_W * 0.32, CONTENT_W * 0.4];
    const h = metaH(fonts, [preCarriage, receipt, agent], w);
    flow.ensure(Math.max(h, 48));
    const hh = Math.max(h, 48);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, hh, 'Pre-Carriage by', preCarriage);
    drawMetaCell(flow.page, fonts, MARGIN + w[0]!, flow.y, w[1]!, hh, 'Place of Receipt', receipt);
    boxedParty(flow.page, fonts, MARGIN + w[0]! + w[1]!, flow.y, w[2]!, 'Delivery Agent', agent, {
      minH: hh,
    });
    flow.consume(hh);
  }
  if (is5) {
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
  } else {
    const w = [CONTENT_W * 0.5, CONTENT_W * 0.5];
    const h = metaH(fonts, [vessel.combined, loading], w);
    flow.ensure(h);
    drawMetaCell(flow.page, fonts, MARGIN, flow.y, w[0]!, h, 'Ocean Vessel', vessel.combined);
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
        ['Mode / Means of Transport', move],
        ['Route / Place of Transshipment', ''],
      ] as Array<[string, string]>
    ).forEach(([lab, val], i) => {
      drawMetaCell(flow.page, fonts, x, flow.y, w[i]!, h, lab, val);
      x += w[i]!;
    });
    flow.consume(h);
  }

  if (!is5) {
    drawParagraph(flow, 'According to the declaration of the consignor', {
      font: bold,
      size: HDR,
      x: MARGIN,
      width: CONTENT_W,
      lineH: 7,
      color: MUTED,
      gap: 2,
    });
  }

  if (is5) {
    drawTable(
      flow,
      {
        x: MARGIN,
        widths: [0.18, 0.16, 0.38, 0.14, 0.14].map((s) => CONTENT_W * s),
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
        'Container Nos.(s)',
        'Marks and Numbers',
        'Number of packages, kinds of packages, general description of goods (said to contain)',
        'Gross Weight Kgs.',
        'Measurement M3',
      ],
      [
        {
          cells: [
            marksWithSeals(src, false).split('\n')[0] || t(src.containerNo),
            t(src.marks) || 'NIL MARKS',
            `${pkgs(src)}\n${cargoDesc(src)}`,
            withUnit(src.grossWeight || '', 'KGS'),
            withUnit(src.measurement || '', 'CBM'),
          ],
        },
      ],
      fonts,
    );
  } else {
    drawTable(
      flow,
      {
        x: MARGIN,
        widths: [0.22, 0.14, 0.36, 0.15, 0.13].map((s) => CONTENT_W * s),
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
        'No of Pkgs',
        'Description of Goods',
        'Gross Weight(Kg)',
        'Volume',
      ],
      [
        {
          cells: [
            marksWithSeals(src, variant === '2'),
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
    const pcsLabel = variant === '2' ? 'NO. OF PCS' : 'NO. OF PKGS';
    drawTable(
      flow,
      {
        x: MARGIN,
        widths: [0.16, 0.1, 0.14, 0.14, 0.12, 0.12, 0.12, 0.1].map((s) => CONTENT_W * s),
        headerFill: PANEL_GREY,
        headerInk: INK,
        border: RULE,
        size: BODY,
        hdrSize: HDR,
        lineH: LINE_H,
        hdrLineH: 7,
        padX: 2,
        padY: 2,
        align: ['l', 'l', 'l', 'l', 'r', 'l', 'r', 'r'] as Align[],
      },
      [
        'CONTAINER NO.',
        'TYPE',
        'MANIFEST SEAL',
        'CUSTOM SEAL',
        pcsLabel,
        'PACK TYPE',
        'GROSS WEIGHT',
        'VOLUME',
      ],
      [
        {
          cells: [
            t(src.containerNo),
            t(src.containerType),
            t(src.sealNo),
            t(src.sealNo),
            t(src.pieces) || '',
            'PACKAGES',
            withUnit(src.grossWeight || '', ''),
            withUnit(src.measurement || '', ''),
          ],
        },
      ],
      fonts,
    );
  }

  const sob = t(src.shippedOnBoardDate || src.onBoardDate);
  const sobLine = is5
    ? `SHIPPED ON BOARD:${sob.replace(/\s+/g, '')}`
    : `SHIPPED ON BOARD : ${sob}`;
  flow.consume(4);
  drawParagraph(flow, sobLine, {
    font: bold,
    size: BODY,
    x: MARGIN,
    width: CONTENT_W,
    lineH: LINE_H,
    gap: 2,
  });
  if (is5) {
    drawParagraph(flow, 'Particulars above furnished by shipper/consignor', {
      font,
      size: HDR,
      x: MARGIN,
      width: CONTENT_W * 0.7,
      lineH: 7,
      color: MUTED,
      gap: 2,
    });
    drawParagraph(flow, 'DRAFT', {
      font: bold,
      size: 9,
      x: MARGIN + CONTENT_W * 0.75,
      width: CONTENT_W * 0.25,
      lineH: 10,
      gap: 2,
    });
  }
  if (is4) {
    drawParagraph(flow, "SHIPPER'S LOAD STOW & COUNT", {
      font: bold,
      size: HDR,
      x: MARGIN,
      width: CONTENT_W,
      lineH: 7,
      color: MUTED,
      gap: 2,
    });
  }

  const payable = t(src.freightPayableAt) || loading;
  const freightAmt = normalizeFreight(src.freightTermsNote || src.incoterm || '');
  const originals = t(src.numberOfBls) || '1(ONE)';
  const issue = is5
    ? [t(src.executedAt), t(src.invoiceDate || src.executedOn)].filter(Boolean).join(' ')
    : t(src.invoiceDate || src.executedOn);
  const originalsLabel = is5
    ? 'Number of original bills of lading'
    : 'Number of Original MTD(s)';
  const payableLabel = is5 ? 'Freight payable at:' : 'Freight Payable at';
  const issueLabel = is5 ? 'Place and Date of Issue' : 'Place and Date of issue';

  {
    const w = [CONTENT_W * 0.25, CONTENT_W * 0.25, CONTENT_W * 0.25, CONTENT_W * 0.25];
    const vals = [freightAmt, payable, originals, issue];
    const h = metaH(fonts, vals, w);
    flow.ensure(h);
    let x = MARGIN;
    (
      [
        ['Freight & Charges Amount', freightAmt],
        [payableLabel, payable],
        [originalsLabel, originals],
        [issueLabel, issue],
      ] as Array<[string, string]>
    ).forEach(([lab, val], i) => {
      drawMetaCell(flow.page, fonts, x, flow.y, w[i]!, h, lab, val);
      x += w[i]!;
    });
    flow.consume(h);
  }

  {
    const other = is4
      ? "ALL DESTINATION CHARGES ON CONSIGNEE ACCOUNT"
      : t(src.remarks) || '';
    const w = [CONTENT_W * 0.55, CONTENT_W * 0.45];
    flow.ensure(48);
    const page = flow.page;
    const top = flow.y;
    const oH = boxedParty(page, fonts, MARGIN, top, w[0]!, 'Other Particulars (if any)', other, {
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
    const forLabel = is5 ? `For ${org.company}` : `FOR ${org.company.toUpperCase()}`;
    page.drawText(forLabel.slice(0, 40), {
      x: MARGIN + w[0]! + 4,
      y: top - 16,
      size: BODY,
      font: bold,
      color: INK,
    });
    page.drawText('Authorised Signatory', {
      x: MARGIN + w[0]! + 4,
      y: top - oH + (is5 ? 10 : 18),
      size: HDR,
      font,
      color: MUTED,
    });
    if (!is5) {
      page.drawText('AS AGENTS FOR THE CARRIER', {
        x: MARGIN + w[0]! + 4,
        y: top - oH + 8,
        size: HDR,
        font: bold,
        color: MUTED,
      });
    }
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
 * HBL Draft Report Format 2 / 4 / 5 — Multimodal Transport Document faces
 * with growing cells. Skips measured fixed-slot stamps.
 */
export async function generateHblDraftFormat245FamilyPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  const variant = resolveHblDraft245FamilyVariant(code);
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

  return drawMtd({
    pdf,
    fonts,
    logo,
    src,
    org,
    printedBy,
    printedDate,
    variant,
  });
}

export {
  HBL_DRAFT_FORMAT_2_CODE,
  HBL_DRAFT_FORMAT_4_CODE,
  HBL_DRAFT_FORMAT_5_CODE,
  isHblDraftFormat2Code,
  isHblDraftFormat4Code,
  isHblDraftFormat5Code,
};
