import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import kfLogoUrl from '@/assets/logo.png';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import {
  KF_HOUSE_INK as INK,
  KF_HOUSE_LIGHT as LIGHT,
  KF_HOUSE_MUTED as MUTED,
  KF_HOUSE_NAVY as NAVY,
  KF_HOUSE_ORANGE as ORANGE,
  KF_HOUSE_PEACH as PEACH,
  KF_HOUSE_RED as RED,
  KF_HOUSE_RULE as RULE,
  KF_HOUSE_WHITE as WHITE,
} from '../constants/kingfisherHouseReportColors';
import {
  cleanLines,
  measure,
  resolveOrgBlock,
  wrapLines,
} from './catalogDynamicFaceKit';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';
import {
  hblRealMarksOnly,
  hblSplitContainerNumbers,
} from '../templates/official/hblShared/hblBoundText';

/** Kingfisher Wings house Bill of Lading — HBL catalogue. */
export const HBL_KINGFISHER_WINGS_CODE = 'HBL_KINGFISHER_WINGS';

export function isHblKingfisherWingsCode(code: string | null | undefined): boolean {
  return /^HBL_KINGFISHER_WINGS$/i.test(String(code || '').trim());
}

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const M = 14;
const TH = 0.7;

type Fonts = { font: PDFFont; bold: PDFFont };

const DEMURRAGE_ROWS: ReadonlyArray<readonly [string, string, string]> = [
  ['FIRST 5 DAYS FREE', '', ''],
  ['6 TO 9 PER DAY', '150', '300'],
  ['10 TO 15 PER DAY', '300', '600'],
  ['16 TO 20 PER DAY', '500', '1000'],
  ['THEREAFTER', '800', '1600'],
];

function t(v: string | undefined | null): string {
  return safePdfText(String(v || ''), '').trim();
}

function normalizeFreight(raw: string): string {
  const freightRaw = t(raw);
  if (!freightRaw) return '';
  if (/prepaid/i.test(freightRaw)) return 'FREIGHT PREPAID';
  if (/collect/i.test(freightRaw)) return 'FREIGHT COLLECT';
  return freightRaw.toUpperCase();
}

function strokeBox(
  page: PDFPage,
  x: number,
  top: number,
  w: number,
  h: number,
  fill?: ReturnType<typeof rgb>,
): void {
  page.drawRectangle({
    x,
    y: top - h,
    width: w,
    height: h,
    borderColor: RULE,
    borderWidth: TH,
    color: fill,
  });
}

function fillRect(
  page: PDFPage,
  x: number,
  top: number,
  w: number,
  h: number,
  fill: ReturnType<typeof rgb>,
): void {
  page.drawRectangle({
    x,
    y: top - h,
    width: w,
    height: h,
    color: fill,
    borderWidth: 0,
  });
}

function drawCentered(
  page: PDFPage,
  font: PDFFont,
  text: string,
  x: number,
  w: number,
  y: number,
  size: number,
  color: ReturnType<typeof rgb>,
): void {
  if (!text) return;
  const tw = measure(font, text, size);
  page.drawText(text, {
    x: x + Math.max(2, (w - tw) / 2),
    y,
    size,
    font,
    color,
  });
}

function putWrapped(
  page: PDFPage,
  fonts: Fonts,
  x: number,
  top: number,
  w: number,
  text: string,
  size: number,
  maxLines: number,
  opts: { bold?: boolean; color?: ReturnType<typeof rgb>; pad?: number } = {},
): void {
  const font = opts.bold ? fonts.bold : fonts.font;
  const pad = opts.pad ?? 3;
  const lines = wrapLines(font, text, size, Math.max(16, w - pad * 2)).slice(0, maxLines);
  let y = top - size - 1.5;
  for (const line of lines) {
    page.drawText(line, {
      x: x + pad,
      y,
      size,
      font,
      color: opts.color ?? INK,
    });
    y -= size + 1.6;
  }
}

function navyLabel(
  page: PDFPage,
  fonts: Fonts,
  x: number,
  top: number,
  w: number,
  text: string,
  bandH = 12,
): number {
  const lines = wrapLines(fonts.bold, text, 6.2, Math.max(20, w - 8)).slice(0, 2);
  const useH = Math.max(bandH, lines.length * 8 + 4);
  fillRect(page, x, top, w, useH, NAVY);
  lines.forEach((line, i) => {
    page.drawText(line, {
      x: x + 4,
      y: top - 9 - i * 7.4,
      size: 6.2,
      font: fonts.bold,
      color: WHITE,
    });
  });
  return top - useH;
}

function peachLabel(
  page: PDFPage,
  fonts: Fonts,
  x: number,
  top: number,
  w: number,
  text: string,
  bandH = 12,
): number {
  fillRect(page, x, top, w, bandH, PEACH);
  const size = 6.2;
  const tw = measure(fonts.bold, text, size);
  page.drawText(text, {
    x: x + Math.max(3, (w - tw) / 2),
    y: top - bandH + 3.2,
    size,
    font: fonts.bold,
    color: INK,
  });
  return top - bandH;
}

function drawHeaderBars(page: PDFPage): void {
  fillRect(page, 0, PAGE_H, PAGE_W, 11, NAVY);
  page.drawRectangle({
    x: PAGE_W - 78,
    y: PAGE_H - 11,
    width: 78,
    height: 11,
    color: ORANGE,
    borderWidth: 0,
  });
  fillRect(page, 0, 11, PAGE_W, 11, NAVY);
  page.drawRectangle({
    x: PAGE_W - 78,
    y: 0,
    width: 78,
    height: 11,
    color: ORANGE,
    borderWidth: 0,
  });
}

function resolveContainers(data: InvoiceFormatPdfData): Array<{ number: string; seal: string }> {
  const type = t(data.containerType);
  const sealGlobal = t(data.sealNo);
  const numbers = hblSplitContainerNumbers(t(data.containerNo));
  if (numbers.length) {
    return numbers.map((number, i) => ({
      number: type && numbers.length === 1 ? `${number} / ${type}` : number,
      seal: i === 0 ? sealGlobal : '',
    }));
  }
  return (data.containerRows || [])
    .map((row) => hblSplitContainerNumbers(t(row.marks))[0] || '')
    .filter(Boolean)
    .map((number, i) => ({ number, seal: i === 0 ? sealGlobal : '' }));
}

async function loadBytesFromUrlOrDisk(url: string, diskRel: string): Promise<ArrayBuffer | null> {
  try {
    const res = await fetch(url);
    if (res.ok) return await res.arrayBuffer();
  } catch {
    // Vitest/Node path fallback
  }
  try {
    const { readFile } = await import('node:fs/promises');
    const { join } = await import('node:path');
    const buf = await readFile(join(process.cwd(), diskRel));
    return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  } catch {
    return null;
  }
}

async function embedKfLogo(
  pdf: PDFDocument,
  preferredUrl: string | undefined,
): Promise<{ image: Awaited<ReturnType<PDFDocument['embedPng']>> | null; width: number; height: number }> {
  const org = await embedOrganizationPdfLogo(pdf, preferredUrl, {
    maxHeight: 46,
    allowProductFallback: true,
  });
  if (org?.image) return { image: org.image, width: org.width, height: org.height };
  const bytes =
    (await loadBytesFromUrlOrDisk(typeof kfLogoUrl === 'string' ? kfLogoUrl : '', 'src/assets/logo.png')) ||
    (await loadBytesFromUrlOrDisk('', 'public/kingfisher-logo.png'));
  if (!bytes) return { image: null, width: 0, height: 0 };
  try {
    const image = await pdf.embedPng(bytes);
    const scale = Math.min(1, 46 / image.height, 118 / image.width);
    return { image, width: image.width * scale, height: image.height * scale };
  } catch {
    try {
      const image = await pdf.embedJpg(bytes);
      const scale = Math.min(1, 46 / image.height, 118 / image.width);
      return { image, width: image.width * scale, height: image.height * scale };
    } catch {
      return { image: null, width: 0, height: 0 };
    }
  }
}

/**
 * Kingfisher Wings house HBL — A4 face matching KF_Document.pdf.
 * HBL number is a bold red heading under Bill of Lading Number.
 * Face only — no terms page.
 */
export async function generateHblKingfisherWingsPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string; appendCustomerTerms?: boolean } = {},
): Promise<Blob | null> {
  if (!isHblKingfisherWingsCode(code)) return null;

  const org = await resolveOrgBlock(data, options);
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const fonts: Fonts = { font, bold };
  const page = pdf.addPage([PAGE_W, PAGE_H]);
  const logo = await embedKfLogo(pdf, org.logoUrl || options.logoUrl || data.logoUrl);

  const shipper = cleanLines(data.shipperLines).join('\n');
  const consignee = cleanLines(data.consigneeLines).join('\n');
  const notify = cleanLines(data.notifyLines).join('\n');
  const deliveryApply = notify || consignee;
  const blNo = t(data.hblNo || data.hawbNo);
  const vesselRaw = t(data.vesselFlight || data.carrier);
  const voyage = t(data.voyageNo);
  const vessel =
    voyage && vesselRaw && !vesselRaw.toUpperCase().includes(voyage.toUpperCase())
      ? `${vesselRaw} / ${voyage}`
      : vesselRaw;
  const receipt = t(data.placeOfReceipt);
  const preCarriage = t(data.preCarriage);
  const loading = t(data.portOfLoading || data.pol);
  const discharge = t(data.portOfDischarge || data.pod);
  const delivery = t(data.placeOfDelivery || data.pod);
  const freight = normalizeFreight(data.freightTermsNote || data.incoterm || '');
  const pieces = t(data.pieces);
  const gross = t(data.grossWeight);
  const commodity = t(data.commodity || data.handling);
  const loadType = t(data.loadType);
  const originals = t(data.numberOfBls);
  const sob = t(data.shippedOnBoardDate || data.onBoardDate);
  const issueDate = t(data.executedOn || data.invoiceDate);
  const signedBy = t(org.company);
  const containers = resolveContainers(data);
  const marks = hblRealMarksOnly(
    data.marks,
    containers.map((c) => c.number.replace(/\s*\/\s*.+$/, '').trim()),
  );
  const containerBlock = [
    ...containers.map((c) => [c.number, c.seal ? `SEAL ${c.seal}` : ''].filter(Boolean).join('  ')),
    marks,
  ]
    .filter(Boolean)
    .join('\n');

  drawHeaderBars(page);

  const contentW = PAGE_W - M * 2;
  const leftW = 292;
  const rightX = M + leftW;
  const rightW = contentW - leftW;
  let y = PAGE_H - 18;

  const shipperH = 70;
  const consigneeH = 70;
  const notifyH = 64;
  const partyStack = shipperH + consigneeH + notifyH;

  strokeBox(page, M, y, leftW, shipperH);
  navyLabel(page, fonts, M, y, leftW, 'Shipper/Exporter (Complete Name & Address)');
  putWrapped(page, fonts, M, y - 13, leftW, shipper, 7.2, 5);

  strokeBox(page, M, y - shipperH, leftW, consigneeH);
  navyLabel(page, fonts, M, y - shipperH, leftW, 'Consignee (Complete Name & Address)');
  putWrapped(page, fonts, M, y - shipperH - 13, leftW, consignee, 7.2, 5);

  strokeBox(page, M, y - shipperH - consigneeH, leftW, notifyH);
  const notifyLabelBottom = navyLabel(
    page,
    fonts,
    M,
    y - shipperH - consigneeH,
    leftW,
    'Notify Party (Complete Name & Address) (it is agreed that no responsibility attaches)',
    18,
  );
  putWrapped(page, fonts, M, notifyLabelBottom - 1, leftW, notify, 7.2, 4);

  // Right: BL number + logo + delivery agent
  const blH = 46;
  strokeBox(page, rightX, y, rightW, blH);
  fillRect(page, rightX, y, rightW, 13, PEACH);
  page.drawText('Bill of Lading Number', {
    x: rightX + 6,
    y: y - 10,
    size: 7,
    font: fonts.bold,
    color: INK,
  });
  if (blNo) {
    let size = 13;
    while (size > 8 && measure(bold, blNo, size) > rightW - 12) size -= 0.4;
    page.drawText(blNo, {
      x: rightX + 6,
      y: y - 34,
      size,
      font: bold,
      color: RED,
    });
  }

  const logoH = 78;
  strokeBox(page, rightX, y - blH, rightW, logoH);
  if (logo?.image) {
    const lh = Math.min(logo.height, 42);
    const lw = Math.min(logo.width, 118);
    page.drawImage(logo.image, {
      x: rightX + 8,
      y: y - blH - logoH + (logoH - lh) / 2,
      width: lw,
      height: lh,
    });
    const nameX = rightX + 8 + lw + 8;
    const nameW = rightW - (nameX - rightX) - 6;
    if (org.company) {
      putWrapped(page, fonts, nameX - 3, y - blH - 18, nameW + 3, org.company.toUpperCase(), 8, 3, {
        bold: true,
        color: NAVY,
      });
    }
    if (org.address) {
      putWrapped(page, fonts, nameX - 3, y - blH - 48, nameW + 3, org.address, 6, 2, {
        color: ORANGE,
        bold: true,
      });
    }
  } else if (org.company) {
    putWrapped(page, fonts, rightX, y - blH - 22, rightW, org.company.toUpperCase(), 9, 3, {
      bold: true,
      color: NAVY,
    });
  }

  const deliveryH = partyStack - blH - logoH;
  strokeBox(page, rightX, y - blH - logoH, rightW, deliveryH);
  navyLabel(page, fonts, rightX, y - blH - logoH, rightW, 'For Delivery of Goods, please apply to:');
  putWrapped(page, fonts, rightX, y - blH - logoH - 13, rightW, deliveryApply, 7.2, 5);

  y -= partyStack;

  // Routing (left) + demurrage (right)
  const routeH = 28;
  const routeRows: Array<readonly [string, string, string, string]> = [
    ['Place of Receipt', receipt, 'Pre-carriage By', preCarriage],
    ['Vessel & Voyage Number', vessel, 'Port of Loading', loading],
    ['Port of Discharge', discharge, 'Final Destination (If Applicable)', delivery],
  ];
  const half = leftW / 2;
  routeRows.forEach((row, i) => {
    const top = y - i * routeH;
    strokeBox(page, M, top, half, routeH);
    strokeBox(page, M + half, top, half, routeH);
    navyLabel(page, fonts, M, top, half, row[0], 11);
    navyLabel(page, fonts, M + half, top, half, row[2], 11);
    putWrapped(page, fonts, M, top - 12, half, row[1], 7, 2);
    putWrapped(page, fonts, M + half, top - 12, half, row[3], 7, 2);
  });

  const demurrageH = routeH * 3;
  strokeBox(page, rightX, y, rightW, demurrageH);
  page.drawText("Subject further to the conditions of the vessel's Bill of Lading covering this Shipment.", {
    x: rightX + 4,
    y: y - 9,
    size: 5.2,
    font: fonts.font,
    color: MUTED,
  });
  const tableTop = y - 12;
  const tableH = demurrageH - 14;
  const c0 = rightW * 0.46;
  const c1 = rightW * 0.27;
  const c2 = rightW - c0 - c1;
  const headerH = 11;
  fillRect(page, rightX + 2, tableTop, rightW - 4, headerH, LIGHT);
  const headers = [
    { x: rightX + 2, w: c0, text: 'PERIOD' },
    { x: rightX + 2 + c0, w: c1, text: "20' GP" },
    { x: rightX + 2 + c0 + c1, w: c2 - 4, text: "40'GP / HC" },
  ];
  headers.forEach((h) => {
    drawCentered(page, bold, h.text, h.x, h.w, tableTop - 8.2, 5.6, INK);
  });
  const rowH = (tableH - headerH) / DEMURRAGE_ROWS.length;
  DEMURRAGE_ROWS.forEach((row, i) => {
    const top = tableTop - headerH - i * rowH;
    page.drawLine({
      start: { x: rightX + 2, y: top },
      end: { x: rightX + rightW - 2, y: top },
      thickness: 0.4,
      color: RULE,
    });
    page.drawText(row[0], {
      x: rightX + 5,
      y: top - rowH + 3,
      size: 5.5,
      font: fonts.font,
      color: INK,
    });
    drawCentered(page, font, row[1], rightX + 2 + c0, c1, top - rowH + 3, 5.5, INK);
    drawCentered(page, font, row[2], rightX + 2 + c0 + c1, c2 - 4, top - rowH + 3, 5.5, INK);
  });
  page.drawLine({
    start: { x: rightX + 2 + c0, y: tableTop },
    end: { x: rightX + 2 + c0, y: tableTop - tableH },
    thickness: 0.4,
    color: RULE,
  });
  page.drawLine({
    start: { x: rightX + 2 + c0 + c1, y: tableTop },
    end: { x: rightX + 2 + c0 + c1, y: tableTop - tableH },
    thickness: 0.4,
    color: RULE,
  });

  y -= demurrageH + 4;

  // Particulars banner
  const bannerH = 26;
  fillRect(page, M, y, contentW, bannerH, NAVY);
  page.drawRectangle({
    x: M,
    y: y - bannerH,
    width: 5,
    height: bannerH,
    color: ORANGE,
    borderWidth: 0,
  });
  drawCentered(
    page,
    bold,
    'PARTICULARS DECLARED BY THE SHIPPER BUT NOT ACKNOWLEDGED BY THE CARRIER',
    M,
    contentW,
    y - 12,
    7.2,
    WHITE,
  );
  drawCentered(
    page,
    font,
    "( Weight/s, Measurement/s, Quantity/s, Condition/s, Content/s, Value of Good/s are unknown to the Carrier )",
    M,
    contentW,
    y - 22,
    5.6,
    WHITE,
  );
  y -= bannerH;

  // Match the top inset so a little white space sits above the footer bar.
  const footBottom = 18;
  const freightH = 128;
  const footH = 78;
  const cargoH = Math.max(198, y - 4 - freightH - footH - footBottom);
  const colM = contentW * 0.24;
  const colQ = contentW * 0.14;
  const colD = contentW * 0.42;
  const colG = contentW - colM - colQ - colD;
  strokeBox(page, M, y, contentW, cargoH);
  const cargoHead = 16;
  peachLabel(page, fonts, M, y, colM, 'Container Nos. & Seal Nos. Marks & Numbers', cargoHead);
  peachLabel(page, fonts, M + colM, y, colQ, 'Quantity & Packages', cargoHead);
  peachLabel(page, fonts, M + colM + colQ, y, colD, 'Description of Goods', cargoHead);
  peachLabel(page, fonts, M + colM + colQ + colD, y, colG, 'Gross Weight (KGs)', cargoHead);
  [colM, colM + colQ, colM + colQ + colD].forEach((off) => {
    page.drawLine({
      start: { x: M + off, y: y - cargoH },
      end: { x: M + off, y },
      thickness: TH,
      color: RULE,
    });
  });
  putWrapped(page, fonts, M, y - cargoHead - 2, colM, containerBlock, 7, 12);
  putWrapped(page, fonts, M + colM, y - cargoHead - 2, colQ, pieces, 7.2, 6, { bold: true });
  const descX = M + colM + colQ;
  putWrapped(page, fonts, descX, y - cargoHead - 2, colD, commodity, 7.2, 4);
  const commodityLines = commodity
    ? wrapLines(fonts.font, commodity, 7.2, Math.max(16, colD - 6)).slice(0, 4).length
    : 0;
  drawCentered(
    page,
    bold,
    'SHIPPER LOAD STOWED WEIGHT & COUNT',
    descX,
    colD,
    y - cargoHead - 16 - commodityLines * 9,
    6.4,
    NAVY,
  );
  if (loadType) {
    drawCentered(page, bold, loadType, descX, colD, y - cargoH + 52, 8, INK);
  }
  const destNote = [
    'All Terminal Charges/Demurrage',
    'Etc at the port of discharge',
    "Destination as per Line's Tariff &",
    'At the Account of Consignee',
  ];
  destNote.forEach((line, i) => {
    drawCentered(page, bold, line, descX, colD, y - cargoH + 40 - i * 8, 6, INK);
  });
  if (freight) {
    drawCentered(page, bold, `"${freight}"`, descX, colD, y - cargoH + 8, 8, INK);
  }
  putWrapped(page, fonts, M + colM + colQ + colD, y - cargoHead - 2, colG, gross, 7.2, 4, {
    bold: true,
  });

  y -= cargoH + 4;

  // Freight + witness
  const leftFreightW = contentW * 0.62;
  const rightFreightW = contentW - leftFreightW;
  strokeBox(page, M, y, leftFreightW, freightH);
  navyLabel(page, fonts, M, y, leftFreightW * 0.4, 'Freight & Charges Payable at / By:', 12);
  navyLabel(page, fonts, M + leftFreightW * 0.4, y, leftFreightW * 0.16, 'Type of', 12);
  navyLabel(page, fonts, M + leftFreightW * 0.56, y, leftFreightW * 0.44, 'Originals To Be Released At:', 12);

  const subTop = y - 12;
  const subH = 12;
  const fCols = [
    { x: M, w: leftFreightW * 0.28, title: 'Tariff Item' },
    { x: M + leftFreightW * 0.28, w: leftFreightW * 0.16, title: 'Freighted' },
    { x: M + leftFreightW * 0.44, w: leftFreightW * 0.16, title: 'Rate' },
    { x: M + leftFreightW * 0.6, w: leftFreightW * 0.2, title: 'Prepaid' },
    { x: M + leftFreightW * 0.8, w: leftFreightW * 0.2, title: 'Collect' },
  ];
  fCols.forEach((c) => peachLabel(page, fonts, c.x, subTop, c.w, c.title, subH));
  if (freight) {
    putWrapped(page, fonts, M, subTop - subH - 4, leftFreightW * 0.28, freight, 8, 3, {
      bold: true,
      color: NAVY,
    });
  }
  fCols.forEach((c) => {
    page.drawLine({
      start: { x: c.x, y: y - freightH },
      end: { x: c.x, y: y },
      thickness: 0.4,
      color: RULE,
    });
  });

  strokeBox(page, M + leftFreightW, y, rightFreightW, freightH);
  putWrapped(
    page,
    fonts,
    M + leftFreightW,
    y - 4,
    rightFreightW,
    'In witness whereof 03 Original Bills of Lading has been signed, one of which being accomplished other(s) to be void.',
    6,
    4,
  );
  const chipH = 24;
  const chips: Array<readonly [string, string]> = [
    ['Date Laden On-Board', sob],
    ['Bill of Lading Dated', issueDate],
    ['Signed By:', signedBy],
  ];
  chips.forEach((chip, i) => {
    const top = y - 44 - i * chipH;
    fillRect(page, M + leftFreightW, top, rightFreightW, 10, LIGHT);
    page.drawText(chip[0], {
      x: M + leftFreightW + 4,
      y: top - 8,
      size: 6.2,
      font: fonts.bold,
      color: NAVY,
    });
    if (chip[1]) {
      const fitted = wrapLines(fonts.font, chip[1], 6.6, rightFreightW - 8)[0] || chip[1];
      page.drawText(fitted, {
        x: M + leftFreightW + 4,
        y: top - 20,
        size: 6.6,
        font: fonts.font,
        color: INK,
      });
    }
  });
  if (originals) {
    putWrapped(
      page,
      fonts,
      M + leftFreightW * 0.6,
      subTop - subH - 4,
      leftFreightW * 0.2,
      originals,
      8,
      2,
      { bold: true },
    );
  }

  y -= freightH;

  strokeBox(page, M, y, contentW, footH);
  putWrapped(
    page,
    fonts,
    M,
    y - 4,
    contentW * 0.48,
    'RECEIVED by the Carrier, Goods as specified above in apparent good order and condition unless otherwise stated, to be transported to such place as agreed, authorized or permitted herein and subject to all terms and conditions appearing on the face and reverse of this Bill of Lading, to which the Merchant agrees by accepting and/or surrendering this Bill of Lading, notwithstanding to any local privileges & customs.',
    5.6,
    10,
  );
  const issuer = org.company ? org.company.toUpperCase() : '';
  if (issuer) {
    drawCentered(page, bold, issuer, M + contentW * 0.5, contentW * 0.5, y - 40, 8, NAVY);
  }
  drawCentered(
    page,
    bold,
    'AS AGENTS FOR THE CARRIER',
    M + contentW * 0.5,
    contentW * 0.5,
    y - 52,
    7,
    NAVY,
  );

  const bytes = await pdf.save();
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}
