import { PDFDocument, StandardFonts, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { getHblFormatUiLayout } from '../data/hblFormatUiLayouts';
import type { InvoiceFormatUiDemo } from '../types/invoiceFormatUiLayout.types';
import {
  FG_HBL_FORMAT_14_CODE,
  isFgHblFormat14Code,
} from '../templates/official/fgHblFormat14/fgHblFormat14.types';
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
  scrubFresa,
  wrapLines,
  type Align,
  type Fonts,
  type TableRow,
} from './catalogDynamicFaceKit';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';
import {
  hblRealMarksOnly,
  hblSplitContainerNumbers,
} from '../templates/official/hblShared/hblBoundText';

export { FG_HBL_FORMAT_14_CODE, isFgHblFormat14Code };

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN = 18;
/** No outer page inset border — pin has section boxes only (same as Jasper 1). */
const INSET = 0;
const CONTENT_W = PAGE_W - MARGIN * 2;
const FOOTER_Y = MARGIN + 4;
const FOOTER_H = 16;
const FLOOR = FOOTER_Y + FOOTER_H + 8;
const BODY = 7.5;
const META = 7;
const HDR = 6;
const LINE_H = 9.5;
const LABEL = 6.5;

const TAKE_IN_CHARGE =
  'Taken in charge in apparently good condition herein at the place of receipt for transport and delivery as mentioned above unless otherwise stated. The MTO in accordance with the provision contained in the MTD undertakes to perform or to procure the performance of the multimodal transport from the place at which the goods are taken in charge, to the place designated for delivery & assume responsibility for such transport.\n\nOne of the MTD(S) must be surrendered, duly endorsed, in exchange for the goods in witness whereof the original MTD all of this tenor & date have been signed in the number indicated below, one of which being accomplished the other(s) to be void.';

function withDemo(
  data: InvoiceFormatPdfData,
  demo: InvoiceFormatUiDemo | undefined,
): InvoiceFormatPdfData {
  if (data.entityBound || !demo) return data;
  const demoLines = (lines?: string[]) => cleanLines(lines).filter((l) => !/fresa/i.test(l));
  const field = (key: string) =>
    scrubFresa(demo.fieldGrid?.find((f) => f.k.toLowerCase() === key.toLowerCase())?.v || '');
  const hasCargo = Boolean(data.tableRows?.length || data.commodity || data.containerNo);
  return {
    ...data,
    shipperLines: data.shipperLines?.length ? data.shipperLines : demoLines(demo.partyLeft?.lines),
    consigneeLines: data.consigneeLines?.length
      ? data.consigneeLines
      : demoLines(demo.partyMid?.lines),
    notifyLines: data.notifyLines?.length ? data.notifyLines : demoLines(demo.partyNotify?.lines),
    hblNo: data.hblNo || data.hawbNo || field('Bill of Lading No.') || field('HBL No.') || 'PLMAAJEA00081',
    referenceNo: data.referenceNo || field('Booking Ref.') || 'B/EXP/19/0254',
    jobNumber: data.jobNumber || field('Job No.') || 'CEXP190150',
    vesselFlight: data.vesselFlight || field('Vessel / Voyage') || 'CMA CGM / 9887',
    voyageNo: data.voyageNo || field('Voyage Number') || '9887',
    carrier: data.carrier || field('Ocean Vessel') || 'CMA CGM',
    placeOfReceipt: data.placeOfReceipt || field('Place of Receipt') || 'CHENNAI (EX MADRAS), INDIA',
    pol: data.pol || data.portOfLoading || field('Port of Loading') || 'CHENNAI (EX MADRAS), INDIA',
    portOfLoading: data.portOfLoading || data.pol || field('Port of Loading'),
    pod:
      data.pod ||
      data.portOfDischarge ||
      field('Port of Discharge') ||
      'JEBEL ALI, UNITED ARAB EMIRATES',
    portOfDischarge: data.portOfDischarge || data.pod || field('Port of Discharge'),
    placeOfDelivery:
      data.placeOfDelivery || field('Place of Delivery') || 'JEBEL ALI, UNITED ARAB EMIRATES',
    preCarriage: data.preCarriage || field('Pre-carriage by') || '',
    numberOfBls: data.numberOfBls || field('No. of Bills of Lading') || '1(ONE)',
    freightTermsNote: data.freightTermsNote || field('Freight') || 'PREPAID',
    pieces: data.pieces || '150',
    grossWeight: data.grossWeight || field('Gross Weight') || '18,000.000 KGS',
    measurement: data.measurement || field('Measurement') || '24.000 CBM',
    containerNo: data.containerNo || (hasCargo ? data.containerNo : 'MAEU9876543'),
    containerType: data.containerType || "20' STANDARD",
    sealNo: data.sealNo || 'SL001234',
    commodity: data.commodity || 'STC: GENERAL CARGO',
    marks: data.marks || 'N/M',
    invoiceDate: data.invoiceDate || scrubFresa(demo.invoiceDate) || '28-JAN-19',
    executedAt: data.executedAt || 'CHENNAI',
    loadType: data.loadType || 'FCL',
    tableHeaders: hasCargo ? data.tableHeaders : demo.hblCargoHeaders,
    tableRows: hasCargo ? data.tableRows : demo.hblCargoRows,
  };
}

function t(v: string | undefined): string {
  return safePdfText(v || '', '').trim();
}

function normalizeFreight(raw: string): string {
  const freightRaw = t(raw);
  if (!freightRaw) return '';
  if (/freight/i.test(freightRaw)) return freightRaw.toUpperCase();
  return `FREIGHT ${freightRaw.toUpperCase()}`;
}

function withUnit(value: string, unit: string): string {
  const v = t(value);
  if (!v) return '';
  return new RegExp(unit, 'i').test(v) ? v : `${v} ${unit}`;
}

function splitVessel(src: InvoiceFormatPdfData): { vessel: string; voy: string } {
  const voy = t(src.voyageNo);
  const v = t(src.vesselFlight || src.carrier);
  if (voy) return { vessel: v.replace(/\s*\/\s*[^/]+$/, '').trim() || v, voy };
  const m = v.match(/^(.*?)\s*\/\s*([^/]+)$/);
  return m ? { vessel: m[1]!.trim(), voy: m[2]!.trim() } : { vessel: v, voy: '' };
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
    borderWidth: 0.6,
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

function metaRowHeight(fonts: Fonts, cells: string[], widths: number[]): number {
  const { font } = fonts;
  const lines = Math.max(
    1,
    ...cells.map((v, i) => wrapLines(font, v, BODY, widths[i]! - 6).length),
  );
  return LABEL + 4 + lines * LINE_H + 4;
}

function containerBlock(src: InvoiceFormatPdfData): string {
  const lines: string[] = [];
  const nos = hblSplitContainerNumbers(src.containerNo || '');
  const type = t(src.containerType);
  if (nos.length) {
    nos.forEach((num, i) => {
      lines.push(i === 0 && type ? `${num} - ${type}` : num);
    });
  } else if (src.tableRows?.length && src.tableHeaders?.length) {
    const headers = src.tableHeaders.map((h) => String(h || ''));
    const iCtr = headers.findIndex((h) => /container/i.test(h));
    const iType = headers.findIndex((h) => /type|size/i.test(h));
    if (iCtr >= 0) {
      for (const row of src.tableRows) {
        const c = t(row[iCtr]);
        if (!c) continue;
        const ty = iType >= 0 ? t(row[iType]) : '';
        lines.push(ty ? `${c} - ${ty}` : c);
      }
    }
  }
  const seal = t(src.sealNo);
  if (seal) lines.push(`Seal: ${seal}`);
  const pcs = t(src.pieces);
  if (pcs) {
    lines.push(/PACKAGES|CTN|PKGS/i.test(pcs) ? pcs : `${pcs} PACKAGES`);
  }
  const gw = t(src.grossWeight);
  if (gw) lines.push(withUnit(gw, 'KGS'));
  return lines.join('\n');
}

function marksBlock(src: InvoiceFormatPdfData): string {
  // Never invent N/M — empty marks stay empty when bound/missing.
  // Suppress marks that only echo container identities already in the container column.
  return hblRealMarksOnly(src.marks, hblSplitContainerNumbers(src.containerNo || ''));
}

function cargoDescription(src: InvoiceFormatPdfData): string {
  const parts: string[] = [];
  parts.push('SAID TO CONTAIN / WEIGHT & MEASURE');
  const commodity = t(src.commodity);
  if (commodity) parts.push(commodity);
  if (src.tableRows?.length && src.tableHeaders?.length) {
    const headers = src.tableHeaders.map((h) => String(h || ''));
    const iDesc = headers.findIndex((h) => /desc|goods|commodity|nature/i.test(h));
    if (iDesc >= 0) {
      for (const row of src.tableRows) {
        const d = t(row[iDesc]);
        if (d && !parts.includes(d)) parts.push(d);
      }
    }
  }
  const freight = normalizeFreight(src.freightTermsNote || src.incoterm || '');
  if (freight) parts.push(freight);
  return parts.filter(Boolean).join('\n');
}

/**
 * FG_HBL_FORMAT_14 / HBL Draft Jasper 14 — Multimodal Transport Document.
 * Dedicated growing-cell face: parties, routing, cargo and freight wrap fully;
 * rows grow and paginate. Never truncates or overlaps fixed slots.
 */
export async function generateFgHblFormat14Pdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isFgHblFormat14Code(code)) return null;

  const layout = getHblFormatUiLayout(FG_HBL_FORMAT_14_CODE);
  const src = withDemo(data, layout?.demo);
  const org = await resolveOrgBlock(data, options);
  const printedBy = t(data.printedBy);
  const printedDate = formatPrintedDate(data);

  const rawBl = t(src.hblNo || src.hawbNo);
  const mtdNo =
    rawBl && !/^JB/i.test(rawBl) && !/\bJOB\b/i.test(rawBl) ? rawBl : '';
  const shipmentRef = t(src.referenceNo || src.jobNumber);
  const shipper = cleanLines(src.shipperLines).join('\n');
  const consignee = cleanLines(src.consigneeLines).join('\n');
  const notifyRaw = cleanLines(src.notifyLines).join('\n');
  const notify =
    notifyRaw &&
    consignee &&
    notifyRaw.replace(/\s+/g, ' ').toLowerCase() === consignee.replace(/\s+/g, ' ').toLowerCase()
      ? 'SAME AS CONSIGNEE'
      : notifyRaw;

  const vessel = splitVessel(src);
  const receipt = t(src.placeOfReceipt || src.pol);
  const loading = t(src.portOfLoading || src.pol);
  const discharge = t(src.portOfDischarge || src.pod);
  const delivery = t(src.placeOfDelivery || src.pod);
  const preCarriage = t(src.preCarriage);
  const freight = normalizeFreight(src.freightTermsNote || src.incoterm || '');
  // Bound jobs: never invent load type / originals / issue place.
  const loadType = t(src.loadType);
  const originals = t(src.numberOfBls);
  const issuePlace = t(src.executedAt) || (src.entityBound ? '' : receipt);
  const issueDate = t(src.executedOn || src.invoiceDate) || (src.entityBound ? '' : printedDate);
  const payableAt = discharge || delivery;

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const fonts: Fonts = { font, bold };
  const logo = await embedOrganizationPdfLogo(pdf, org.logoUrl, {
    maxHeight: 40,
    allowProductFallback: true,
  });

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
    const top = PAGE_H - MARGIN - 6;
    const title = 'MULTIMODAL TRANSPORT DOCUMENT';
    const titleSize = 11;
    page.drawText(title, {
      x: (PAGE_W - measure(bold, title, titleSize)) / 2,
      y: top - titleSize,
      size: titleSize,
      font: bold,
      color: NAVY,
    });
    // CREATED chip (top-right)
    const chip = 'CREATED';
    const chipW = measure(bold, chip, 7) + 10;
    page.drawRectangle({
      x: PAGE_W - MARGIN - chipW,
      y: top - 14,
      width: chipW,
      height: 12,
      color: FILL_GREY,
      borderColor: RULE,
      borderWidth: 0.5,
    });
    page.drawText(chip, {
      x: PAGE_W - MARGIN - chipW + 5,
      y: top - 11,
      size: 7,
      font: bold,
      color: INK,
    });
    return top - titleSize - 10;
  });

  // MTD Number + Shipment Reference (right meta strip above parties)
  {
    const rightW = CONTENT_W * 0.38;
    const leftW = CONTENT_W - rightW;
    const mtdLines = wrapLines(bold, mtdNo, META, rightW - 8);
    const refLines = wrapLines(font, shipmentRef, META, rightW - 8);
    const metaH = LABEL + 4 + Math.max(mtdLines.length + refLines.length + 2, 2) * LINE_H + 4;
    const shipperH = (() => {
      const lines = wrapLines(font, shipper, BODY, leftW - 6);
      return LABEL + 4 + Math.max(lines.length, 1) * LINE_H + 6;
    })();
    const logoH = logo?.image ? Math.min(logo.height, 36) : 0;
    const orgBody = cleanLines([
      org.company,
      ...org.address.split(/\r?\n/).slice(0, 3),
      org.phone ? `Phone : ${org.phone}` : '',
      org.email ? `Email : ${org.email}` : '',
      org.web ? `Web : ${org.web}` : '',
    ]).join('\n');
    const orgLines = wrapLines(font, orgBody, 6.2, rightW - 8);
    const rightInner = LABEL + 4 + (logoH ? logoH + 4 : 0) + orgLines.length * 7.5 + 8;
    const bandH = Math.max(shipperH, metaH + rightInner * 0.35, rightInner, 72);
    flow.ensure(bandH);
    const page = flow.page;
    const top = flow.y;

    // Consignor
    boxedParty(page, fonts, MARGIN, top, leftW, 'Consignor', shipper, { minH: bandH });

    // Right: MTD / Ref + org
    page.drawRectangle({
      x: MARGIN + leftW,
      y: top - bandH,
      width: rightW,
      height: bandH,
      borderColor: RULE,
      borderWidth: 0.7,
    });
    let cy = top - 2;
    page.drawText('MTD Number', {
      x: MARGIN + leftW + 4,
      y: cy - LABEL,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    cy -= LABEL + 2;
    mtdLines.forEach((line) => {
      page.drawText(line, {
        x: MARGIN + leftW + 4,
        y: cy - META,
        size: META,
        font: bold,
        color: INK,
      });
      cy -= LINE_H;
    });
    page.drawText('Shipment Reference No', {
      x: MARGIN + leftW + 4,
      y: cy - LABEL,
      size: LABEL,
      font: bold,
      color: MUTED,
    });
    cy -= LABEL + 2;
    refLines.forEach((line) => {
      page.drawText(line, {
        x: MARGIN + leftW + 4,
        y: cy - META,
        size: META,
        font,
        color: INK,
      });
      cy -= LINE_H;
    });
    cy -= 4;
    if (logo?.image) {
      const logoW = Math.min(logo.width, 90);
      page.drawImage(logo.image, {
        x: MARGIN + leftW + rightW - logoW - 6,
        y: cy - logoH,
        width: logoW,
        height: logoH,
      });
      cy -= logoH + 2;
    }
    orgLines.forEach((line) => {
      page.drawText(line, {
        x: MARGIN + leftW + 4,
        y: cy - 6.2,
        size: 6.2,
        font,
        color: INK,
      });
      cy -= 7.5;
    });
    flow.consume(bandH);
  }

  // Consignee (full left width of party column) + empty right continuation
  {
    const rightW = CONTENT_W * 0.38;
    const leftW = CONTENT_W - rightW;
    flow.ensure(48);
    const page = flow.page;
    const top = flow.y;
    const consH = boxedParty(page, fonts, MARGIN, top, leftW, 'Consignee', consignee, {
      minH: 44,
    });
    page.drawRectangle({
      x: MARGIN + leftW,
      y: top - consH,
      width: rightW,
      height: consH,
      borderColor: RULE,
      borderWidth: 0.7,
    });
    flow.consume(consH);
  }

  // Notify | Taken-in-charge legal
  {
    const rightW = CONTENT_W * 0.48;
    const leftW = CONTENT_W - rightW;
    const notifyLines = wrapLines(font, notify, BODY, leftW - 6);
    const legalLines = wrapLines(font, TAKE_IN_CHARGE, 5.5, rightW - 8);
    const notifyH = LABEL + 4 + Math.max(notifyLines.length, 1) * LINE_H + 6;
    const legalH = 10 + legalLines.length * 6.5 + 6;
    const h = Math.max(notifyH, legalH, 70);
    flow.ensure(h);
    const page = flow.page;
    const top = flow.y;
    boxedParty(page, fonts, MARGIN, top, leftW, 'Notify', notify, { minH: h });
    page.drawRectangle({
      x: MARGIN + leftW,
      y: top - h,
      width: rightW,
      height: h,
      borderColor: RULE,
      borderWidth: 0.7,
    });
    legalLines.forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN + leftW + 4,
        y: top - 8 - 5.5 - i * 6.5,
        size: 5.5,
        font,
        color: INK,
      });
    });
    flow.consume(h);
  }

  // Routing grids
  const agentLines = cleanLines([
    org.company,
    org.phone ? `TEL: ${org.phone}` : '',
    org.email ? `EMAIL: ${org.email}` : '',
  ]).join('\n');

  const row1Labels = ['Pre-Carriage by', 'Place of Receipt', 'Delivery Agent'];
  const row1Values = [preCarriage, receipt, agentLines];
  const w3 = [CONTENT_W * 0.28, CONTENT_W * 0.32, CONTENT_W * 0.4];
  {
    const h = metaRowHeight(fonts, row1Values, w3);
    flow.ensure(h);
    let x = MARGIN;
    row1Labels.forEach((lab, i) => {
      drawMetaCell(flow.page, fonts, x, flow.y, w3[i]!, h, lab, row1Values[i]!);
      x += w3[i]!;
    });
    flow.consume(h);
  }

  const row2Labels = ['Ocean Vessel', 'Voy No.', 'Port of Loading'];
  const row2Values = [vessel.vessel, vessel.voy, loading];
  const w3b = [CONTENT_W * 0.4, CONTENT_W * 0.2, CONTENT_W * 0.4];
  {
    const h = metaRowHeight(fonts, row2Values, w3b);
    flow.ensure(h);
    let x = MARGIN;
    row2Labels.forEach((lab, i) => {
      drawMetaCell(flow.page, fonts, x, flow.y, w3b[i]!, h, lab, row2Values[i]!);
      x += w3b[i]!;
    });
    flow.consume(h);
  }

  const row3Labels = ['Port of Discharge', 'Place of Delivery', 'Route / Place of Transshipment'];
  const row3Values = [discharge, delivery, ''];
  {
    const h = metaRowHeight(fonts, row3Values, w3);
    flow.ensure(h);
    let x = MARGIN;
    row3Labels.forEach((lab, i) => {
      drawMetaCell(flow.page, fonts, x, flow.y, w3[i]!, h, lab, row3Values[i]!);
      x += w3[i]!;
    });
    flow.consume(h);
  }

  // Cargo particulars
  const cargoHeaders = [
    'Container No.(s)',
    'Marks & Numbers',
    'Number of packages, kinds of packages, general description of goods (said to contain)',
    'Gross Weight',
    'Measurement M3',
  ];
  const shares = [0.2, 0.16, 0.4, 0.12, 0.12];
  const widths = shares.map((s) => CONTENT_W * s);
  const cargoRows: TableRow[] = [
    {
      cells: [
        containerBlock(src),
        marksBlock(src),
        cargoDescription(src),
        withUnit(src.grossWeight || '', 'KGS'),
        withUnit(src.measurement || '', 'CBM'),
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
      padX: 3,
      padY: 3,
      align: ['l', 'l', 'l', 'r', 'r'] as Align[],
    },
    cargoHeaders,
    cargoRows,
    fonts,
  );

  flow.consume(4);
  drawParagraph(flow, `${loadType}                    ${freight || ''}`.trim(), {
    font: bold,
    size: BODY,
    x: MARGIN + 40,
    width: CONTENT_W - 80,
    lineH: LINE_H,
    gap: 2,
  });
  drawParagraph(flow, 'Particulars above furnished by Shipper / Consignor', {
    font,
    size: HDR,
    x: MARGIN,
    width: CONTENT_W,
    lineH: 8,
    color: MUTED,
    gap: 4,
  });

  // Freight row
  const freightCells: Array<[string, string]> = [
    ['Freight & Charges Amount', freight],
    ['Freight Payable at', payableAt],
    ['Number of Original MTD(s)', originals],
    ['Place and Date of issue', [issuePlace, issueDate].filter(Boolean).join(' ')],
  ];
  {
    const cellW = CONTENT_W / 4;
    const vals = freightCells.map(([, v]) => v);
    const h = metaRowHeight(
      fonts,
      vals,
      [cellW, cellW, cellW, cellW],
    );
    flow.ensure(h);
    freightCells.forEach(([lab, val], i) => {
      drawMetaCell(flow.page, fonts, MARGIN + i * cellW, flow.y, cellW, h, lab, val);
    });
    flow.consume(h);
  }

  // Other Particulars | Signatory
  {
    const leftW = CONTENT_W * 0.58;
    const rightW = CONTENT_W - leftW;
    const other = t(src.remarks);
    const otherLines = wrapLines(font, other, BODY, leftW - 6);
    const forOrg = org.company ? `FOR ${org.company.toUpperCase()}` : '';
    const sigLines = wrapLines(bold, forOrg, BODY, rightW - 8);
    const h = Math.max(
      LABEL + 4 + Math.max(otherLines.length, 1) * LINE_H + 20,
      LABEL + 4 + sigLines.length * LINE_H + 36,
      56,
    );
    flow.ensure(h);
    const page = flow.page;
    const top = flow.y;
    boxedParty(page, fonts, MARGIN, top, leftW, 'Other Particulars (if any)', other, {
      minH: h,
    });
    page.drawRectangle({
      x: MARGIN + leftW,
      y: top - h,
      width: rightW,
      height: h,
      borderColor: RULE,
      borderWidth: 0.7,
    });
    sigLines.forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN + leftW + 4,
        y: top - 14 - i * LINE_H,
        size: BODY,
        font: bold,
        color: INK,
      });
    });
    page.drawText('Authorised Signatory', {
      x: MARGIN + leftW + 4,
      y: top - h + 10,
      size: HDR,
      font,
      color: MUTED,
    });
    flow.consume(h);
  }

  drawParagraph(
    flow,
    'Weight and measurement of container not to be included\n(TERMS CONTINUED ON BACK HEREOF)',
    {
      font,
      size: 5.5,
      x: MARGIN,
      width: CONTENT_W * 0.55,
      lineH: 7,
      color: MUTED,
      gap: 2,
    },
  );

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

  const bytes = await pdf.save();
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}
