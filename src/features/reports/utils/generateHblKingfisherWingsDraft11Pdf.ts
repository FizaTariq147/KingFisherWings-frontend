import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import kfLogoUrl from '@/assets/logo.png';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import {
  KF_HOUSE_INK as INK,
  KF_HOUSE_NAVY as NAVY,
  KF_HOUSE_ORANGE as ORANGE,
  KF_HOUSE_RULE as RULE,
  KF_HOUSE_WHITE as WHITE,
} from '../constants/kingfisherHouseReportColors';
import { cleanLines, measure, resolveOrgBlock, wrapLines } from './catalogDynamicFaceKit';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';
import {
  hblRealMarksOnly,
  hblSplitContainerNumbers,
} from '../templates/official/hblShared/hblBoundText';

/** Kingfisher Wings house Draft 1.1 Bill of Lading — listed under HBL Kingfisher Wings. */
export const HBL_KINGFISHER_WINGS_DRAFT_11_CODE = 'HBL_KINGFISHER_WINGS_DRAFT_1_1';

export function isHblKingfisherWingsDraft11Code(code: string | null | undefined): boolean {
  return /^HBL_KINGFISHER_WINGS_DRAFT_1_1$/i.test(String(code || '').trim());
}

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const M = 10;
const TH = 0.7;
const BLACK = rgb(0.05, 0.05, 0.05);

type Fonts = { font: PDFFont; bold: PDFFont; italic: PDFFont; boldItalic: PDFFont };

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

type BoxSides = { top?: boolean; right?: boolean; bottom?: boolean; left?: boolean };

function strokeBox(
  page: PDFPage,
  x: number,
  top: number,
  w: number,
  h: number,
  sides: BoxSides = {},
): void {
  const y0 = top - h;
  const draw = (x1: number, y1: number, x2: number, y2: number) => {
    page.drawLine({
      start: { x: x1, y: y1 },
      end: { x: x2, y: y2 },
      thickness: TH,
      color: BLACK,
    });
  };
  if (sides.top !== false) draw(x, top, x + w, top);
  if (sides.bottom !== false) draw(x, y0, x + w, y0);
  if (sides.left !== false) draw(x, y0, x, top);
  if (sides.right !== false) draw(x + w, y0, x + w, top);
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

function putWrapped(
  page: PDFPage,
  fonts: Fonts,
  x: number,
  top: number,
  w: number,
  text: string,
  size: number,
  maxLines: number,
  opts: { bold?: boolean; italic?: boolean; color?: ReturnType<typeof rgb>; pad?: number } = {},
): void {
  if (!text) return;
  const font = opts.bold && opts.italic
    ? fonts.boldItalic
    : opts.bold
      ? fonts.bold
      : opts.italic
        ? fonts.italic
        : fonts.font;
  const pad = opts.pad ?? 3;
  const lines = wrapLines(font, text, size, Math.max(16, w - pad * 2)).slice(0, maxLines);
  let y = top - size - 1.4;
  for (const line of lines) {
    page.drawText(line, {
      x: x + pad,
      y,
      size,
      font,
      color: opts.color ?? INK,
    });
    y -= size + 1.5;
  }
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

function label(
  page: PDFPage,
  fonts: Fonts,
  x: number,
  top: number,
  text: string,
  opts: { orange?: boolean; size?: number } = {},
): void {
  page.drawText(text, {
    x: x + 3,
    y: top - 11,
    size: opts.size ?? 7.2,
    font: fonts.boldItalic,
    color: opts.orange ? ORANGE : BLACK,
  });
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
    maxHeight: 52,
    allowProductFallback: true,
  });
  if (org?.image) return { image: org.image, width: org.width, height: org.height };
  const bytes =
    (await loadBytesFromUrlOrDisk(typeof kfLogoUrl === 'string' ? kfLogoUrl : '', 'src/assets/logo.png')) ||
    (await loadBytesFromUrlOrDisk('', 'public/kingfisher-logo.png'));
  if (!bytes) return { image: null, width: 0, height: 0 };
  try {
    const image = await pdf.embedPng(bytes);
    const scale = Math.min(1, 52 / image.height, 128 / image.width);
    return { image, width: image.width * scale, height: image.height * scale };
  } catch {
    try {
      const image = await pdf.embedJpg(bytes);
      const scale = Math.min(1, 52 / image.height, 128 / image.width);
      return { image, width: image.width * scale, height: image.height * scale };
    } catch {
      return { image: null, width: 0, height: 0 };
    }
  }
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

/**
 * Kingfisher Wings Draft 1.1 house HBL — A4 face matching
 * `KingFisher Wings Logistics (SMC-PRIVATE) LIMITED Draft 1.1.pdf`.
 * Job fields stamp live; missing values stay blank. No terms page.
 */
export async function generateHblKingfisherWingsDraft11Pdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isHblKingfisherWingsDraft11Code(code)) return null;

  const org = await resolveOrgBlock(data, options);
  const pdf = await PDFDocument.create();
  const fonts: Fonts = {
    font: await pdf.embedFont(StandardFonts.Helvetica),
    bold: await pdf.embedFont(StandardFonts.HelveticaBold),
    italic: await pdf.embedFont(StandardFonts.HelveticaOblique),
    boldItalic: await pdf.embedFont(StandardFonts.HelveticaBoldOblique),
  };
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

  const contentW = PAGE_W - M * 2;
  const leftW = 258;
  const rightX = M + leftW;
  const rightW = contentW - leftW;
  let y = PAGE_H - 16;

  page.drawLine({
    start: { x: M, y },
    end: { x: M + contentW, y },
    thickness: TH,
    color: BLACK,
  });

  const shipperH = 62;
  const consigneeH = 62;
  const notifyH = 78;
  const partyStack = shipperH + consigneeH + notifyH;

  strokeBox(page, M, y, leftW, shipperH, { top: false, left: false });
  label(page, fonts, M, y, 'Shipper/Exporter (Complete Name & Address)', { size: 8 });
  putWrapped(page, fonts, M, y - 14, leftW, shipper, 7.4, 4);

  strokeBox(page, M, y - shipperH, leftW, consigneeH, { left: false });
  label(page, fonts, M, y - shipperH, 'Consignee (Complete Name & Address)', { size: 8 });
  putWrapped(page, fonts, M, y - shipperH - 14, leftW, consignee, 7.4, 4);

  strokeBox(page, M, y - shipperH - consigneeH, leftW, notifyH, { left: false });
  putWrapped(
    page,
    fonts,
    M,
    y - shipperH - consigneeH - 1,
    leftW,
    'Notify Party (Complete Name & Address) (It is agreed that no responsibility shall be attached to the Carrier or its Agents, for failure to notify)',
    6.4,
    2,
    { bold: true, italic: true, color: ORANGE },
  );
  putWrapped(page, fonts, M, y - shipperH - consigneeH - 22, leftW, notify, 7.4, 4);

  const logoBlockH = shipperH + consigneeH;
  const blW = 176;
  const blH = 32;
  const blX = rightX + rightW - blW;
  strokeBox(page, rightX, y, rightW, logoBlockH, { top: false, right: false });
  strokeBox(page, blX, y, blW, blH);
  page.drawText('Bill of Lading Number', {
    x: blX + 6,
    y: y - 11,
    size: 7.2,
    font: fonts.italic,
    color: BLACK,
  });
  if (blNo) {
    let size = 11;
    while (size > 7.5 && measure(fonts.bold, blNo, size) > blW - 12) size -= 0.4;
    page.drawText(blNo, {
      x: blX + 6,
      y: y - 26,
      size,
      font: fonts.bold,
      color: INK,
    });
  }

  page.drawText('DRAFT', {
    x: rightX + 40,
    y: y - 22,
    size: 16,
    font: fonts.bold,
    color: BLACK,
  });
  if (logo?.image) {
    page.drawImage(logo.image, {
      x: rightX + 8,
      y: y - logoBlockH + 10,
      width: logo.width,
      height: logo.height,
    });
  }
  const nameX = rightX + (logo?.image ? logo.width + 16 : 8);
  const nameW = rightW - (nameX - rightX) - 6;
  if (org.company) {
    putWrapped(page, fonts, nameX - 3, y - blH - 18, nameW + 3, org.company.toUpperCase(), 8.2, 3, {
      bold: true,
      color: NAVY,
    });
  }
  if (org.address) {
    putWrapped(page, fonts, nameX - 3, y - blH - 52, nameW + 3, org.address, 6.2, 2, {
      color: ORANGE,
      bold: true,
    });
  }

  const deliveryH = partyStack - logoBlockH;
  strokeBox(page, rightX, y - logoBlockH, rightW, deliveryH, { right: false });
  label(page, fonts, rightX, y - logoBlockH, 'For Delivery of Goods, please apply to:');
  putWrapped(page, fonts, rightX, y - logoBlockH - 14, rightW, deliveryApply, 7.4, 5);

  y -= partyStack;

  const routeH = 28;
  const routeRows: Array<readonly [string, string, string, string]> = [
    ['Place of Receipt', receipt, 'Pre-carriage By', preCarriage],
    ['Vessel & Voyage Number', vessel, 'Port of Loading', loading],
    ['Port of Discharge', discharge, 'Final Destination (If Applicable)', delivery],
  ];
  const half = leftW / 2;
  routeRows.forEach((row, i) => {
    const top = y - i * routeH;
    strokeBox(page, M, top, half, routeH, { left: false });
    strokeBox(page, M + half, top, half, routeH);
    label(page, fonts, M, top, row[0], { size: 6.6 });
    label(page, fonts, M + half, top, row[2], { size: 6.6 });
    putWrapped(page, fonts, M, top - 12, half, row[1], 7, 2);
    putWrapped(page, fonts, M + half, top - 12, half, row[3], 7, 2);
  });

  const demurrageH = routeH * 3;
  strokeBox(page, rightX, y, rightW, demurrageH, { right: false });
  page.drawText("Subject further to the conditions of the vessel's Bill of Lading covering this Shipment.", {
    x: rightX + 4,
    y: y - 10,
    size: 5.4,
    font: fonts.italic,
    color: BLACK,
  });
  const tableTop = y - 13;
  const tableH = demurrageH - 15;
  const c0 = rightW * 0.46;
  const c1 = rightW * 0.27;
  const c2 = rightW - c0 - c1;
  const headerH = 11;
  strokeBox(page, rightX + 3, tableTop, rightW - 6, tableH);
  const headers = [
    { x: rightX + 3, w: c0, text: 'PERIOD' },
    { x: rightX + 3 + c0, w: c1, text: "20' GP" },
    { x: rightX + 3 + c0 + c1, w: c2 - 6, text: "40'GP / HC" },
  ];
  headers.forEach((h) => {
    drawCentered(page, fonts.bold, h.text, h.x, h.w, tableTop - 8.2, 5.6, BLACK);
  });
  const rowH = (tableH - headerH) / DEMURRAGE_ROWS.length;
  DEMURRAGE_ROWS.forEach((row, i) => {
    const top = tableTop - headerH - i * rowH;
    page.drawLine({
      start: { x: rightX + 3, y: top },
      end: { x: rightX + rightW - 3, y: top },
      thickness: 0.4,
      color: RULE,
    });
    page.drawText(row[0], {
      x: rightX + 6,
      y: top - rowH + 3,
      size: 5.5,
      font: fonts.font,
      color: INK,
    });
    drawCentered(page, fonts.font, row[1], rightX + 3 + c0, c1, top - rowH + 3, 5.5, INK);
    drawCentered(page, fonts.font, row[2], rightX + 3 + c0 + c1, c2 - 6, top - rowH + 3, 5.5, INK);
  });
  page.drawLine({
    start: { x: rightX + 3 + c0, y: tableTop },
    end: { x: rightX + 3 + c0, y: tableTop - tableH },
    thickness: 0.4,
    color: RULE,
  });
  page.drawLine({
    start: { x: rightX + 3 + c0 + c1, y: tableTop },
    end: { x: rightX + 3 + c0 + c1, y: tableTop - tableH },
    thickness: 0.4,
    color: RULE,
  });

  y -= demurrageH;

  const bannerH = 26;
  fillRect(page, M, y, contentW, bannerH, NAVY);
  drawCentered(
    page,
    fonts.bold,
    'PARTICULARS DECLARED BY THE SHIPPER BUT NOT ACKNOWLEDGED BY THE CARRIER',
    M,
    contentW,
    y - 12,
    7.2,
    WHITE,
  );
  drawCentered(
    page,
    fonts.font,
    '( Weight/s, Measurement/s, Quantity/s, Condition/s, Content/s, Value of Good/s are unknown to the Carrier )',
    M,
    contentW,
    y - 22,
    5.6,
    WHITE,
  );
  y -= bannerH;

  const footBottom = 16;
  const freightH = 132;
  const footH = 86;
  const cargoH = Math.max(180, y - freightH - footH - footBottom);
  const colM = contentW * 0.24;
  const colQ = contentW * 0.14;
  const colD = contentW * 0.42;
  const colG = contentW - colM - colQ - colD;
  strokeBox(page, M, y, contentW, cargoH, { left: false, right: false });
  const cargoHead = 22;
  const cargoHeads = [
    { x: M, w: colM, text: 'Container Nos. & Seal Nos.\nMarks & Numbers' },
    { x: M + colM, w: colQ, text: 'Quantity &\nPackages' },
    { x: M + colM + colQ, w: colD, text: 'Description of Goods' },
    { x: M + colM + colQ + colD, w: colG, text: 'Gross Weight (KGs)' },
  ];
  cargoHeads.forEach((h) => {
    putWrapped(page, fonts, h.x, y - 1, h.w, h.text, 7, 2, {
      bold: true,
      italic: true,
      color: ORANGE,
    });
  });
  page.drawLine({
    start: { x: M, y: y - cargoHead },
    end: { x: M + contentW, y: y - cargoHead },
    thickness: TH,
    color: BLACK,
  });
  [colM, colM + colQ, colM + colQ + colD].forEach((off) => {
    page.drawLine({
      start: { x: M + off, y: y - cargoH },
      end: { x: M + off, y },
      thickness: TH,
      color: BLACK,
    });
  });
  putWrapped(page, fonts, M, y - cargoHead - 2, colM, containerBlock, 7.2, 14);
  putWrapped(page, fonts, M + colM, y - cargoHead - 2, colQ, pieces, 7.4, 6, { bold: true });
  const descX = M + colM + colQ;
  putWrapped(page, fonts, descX, y - cargoHead - 2, colD, commodity, 7.4, 6);
  if (loadType) {
    drawCentered(page, fonts.bold, loadType, descX, colD, y - cargoH + 52, 8, INK);
  }
  const destNote = [
    'All Terminal Charges/Demurrage',
    'Etc at the port of discharge',
    "Destination as per Line's Tariff &",
    'At the Account of Consignee',
  ];
  destNote.forEach((line, i) => {
    drawCentered(page, fonts.boldItalic, line, descX, colD, y - cargoH + 40 - i * 8, 6, INK);
  });
  if (freight) {
    drawCentered(page, fonts.bold, `"${freight}"`, descX, colD, y - cargoH + 8, 8, ORANGE);
  }
  putWrapped(page, fonts, M + colM + colQ + colD, y - cargoHead - 2, colG, gross, 7.4, 4, {
    bold: true,
  });

  y -= cargoH;

  const leftFreightW = contentW * 0.68;
  const rightFreightW = contentW - leftFreightW;
  strokeBox(page, M, y, leftFreightW, freightH, { left: false });
  label(page, fonts, M, y, 'Freight & Charges Payable at / By:', { size: 6.6 });
  label(page, fonts, M + leftFreightW * 0.4, y, 'Type of', { size: 6.6 });
  label(page, fonts, M + leftFreightW * 0.62, y, 'Originals To Be Released At:', { size: 6.6 });

  const subTop = y - 14;
  const subH = 14;
  const fCols = [
    { x: M, w: leftFreightW * 0.28, title: 'Tariff Item' },
    { x: M + leftFreightW * 0.28, w: leftFreightW * 0.16, title: 'Freighted' },
    { x: M + leftFreightW * 0.44, w: leftFreightW * 0.16, title: 'Rate' },
    { x: M + leftFreightW * 0.6, w: leftFreightW * 0.2, title: 'Prepaid' },
    { x: M + leftFreightW * 0.8, w: leftFreightW * 0.2, title: 'Collect' },
  ];
  fCols.forEach((c, i) => {
    strokeBox(page, c.x, subTop, c.w, subH, { left: i === 0 ? false : true });
    drawCentered(page, fonts.boldItalic, c.title, c.x, c.w, subTop - 10, 6.4, BLACK);
    if (i > 0) {
      page.drawLine({
        start: { x: c.x, y: y - freightH },
        end: { x: c.x, y: subTop - subH },
        thickness: 0.5,
        color: BLACK,
      });
    }
  });
  if (freight) {
    putWrapped(page, fonts, M, subTop - subH - 6, leftFreightW * 0.28, freight, 8, 3, {
      bold: true,
      color: ORANGE,
    });
  }
  if (loadType) {
    putWrapped(page, fonts, M + leftFreightW * 0.4, subTop - subH - 4, leftFreightW * 0.22, loadType, 6.4, 3, {
      bold: true,
    });
  }
  if (originals) {
    putWrapped(page, fonts, M + leftFreightW * 0.62, subTop - subH - 6, leftFreightW * 0.36, originals, 8, 2, {
      bold: true,
    });
  }

  strokeBox(page, M + leftFreightW, y, rightFreightW, freightH, { right: false });
  const witnessCount = originals || '';
  putWrapped(
    page,
    fonts,
    M + leftFreightW,
    y - 3,
    rightFreightW,
    `In witness whereof ${witnessCount} Original Bills of Lading has been signed, one of which being accomplished other(s) to be void.`.replace(
      /\s+/g,
      ' ',
    ),
    6,
    4,
  );
  const chips: Array<readonly [string, string]> = [
    ['Date Laden On-Board', sob],
    ['Bill of Lading Dated', issueDate],
    ['Signed By:', signedBy],
  ];
  chips.forEach((chip, i) => {
    const top = y - 48 - i * 26;
    page.drawLine({
      start: { x: M + leftFreightW, y: top },
      end: { x: M + leftFreightW + rightFreightW, y: top },
      thickness: 0.5,
      color: BLACK,
    });
    page.drawText(chip[0], {
      x: M + leftFreightW + 4,
      y: top - 11,
      size: 6.4,
      font: fonts.boldItalic,
      color: i === 2 ? ORANGE : BLACK,
    });
    if (chip[1]) {
      const fitted = wrapLines(fonts.font, chip[1], 6.6, rightFreightW - 8)[0] || chip[1];
      page.drawText(fitted, {
        x: M + leftFreightW + 4,
        y: top - 22,
        size: 6.6,
        font: fonts.font,
        color: INK,
      });
    }
  });

  y -= freightH;

  strokeBox(page, M, y, contentW, footH, { left: false, right: false, bottom: false });
  putWrapped(
    page,
    fonts,
    M,
    y - 3,
    contentW * 0.42,
    'RECEIVED by the Carrier, Goods as specified above in apparent good order and condition unless otherwise stated, to be transported to such place as agreed, authorized or permitted herein and subject to all terms and conditions appearing on the face and reverse of this Bill of Lading, to which the Merchant agrees by accepting and/or surrendering this Bill of Lading, notwithstanding to any local privileges & customs.',
    5.6,
    11,
  );
  const stampW = 46;
  const stampX = M + contentW * 0.44;
  strokeBox(page, stampX, y - 18, stampW, 52);
  strokeBox(page, stampX + stampW, y - 18, stampW, 52);
  const issuer = org.company ? org.company.toUpperCase() : '';
  if (issuer) {
    drawCentered(page, fonts.bold, issuer, M + contentW * 0.62, contentW * 0.38, y - 40, 7.2, ORANGE);
  }
  drawCentered(
    page,
    fonts.bold,
    'AS AGENTS FOR THE CARRIER',
    M + contentW * 0.62,
    contentW * 0.38,
    y - 52,
    6.4,
    ORANGE,
  );

  const bytes = await pdf.save();
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}
