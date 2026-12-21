import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import kfLogoUrl from '@/assets/logo.png';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import {
  KF_HOUSE_INK,
  KF_HOUSE_LIGHT,
  KF_HOUSE_NAVY,
  KF_HOUSE_ORANGE,
  KF_HOUSE_PEACH,
  KF_HOUSE_RED,
  KF_HOUSE_RULE,
  KF_HOUSE_WHITE,
} from '../constants/kingfisherHouseReportColors';
import { cleanLines, measure, resolveOrgBlock, wrapLines } from './catalogDynamicFaceKit';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

/** Kingfisher Wings house Air Waybill — HAWB / AWB catalogue. */
export const HAWB_KINGFISHER_WINGS_CODE = 'HAWB_KINGFISHER_WINGS';

export function isHawbKingfisherWingsCode(code: string | null | undefined): boolean {
  return /^HAWB_KINGFISHER_WINGS$/i.test(String(code || '').trim());
}

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const M = 11;
const TH = 0.6;
const GREY_COL = rgb(0.78, 0.8, 0.83);
const GREY_BAR = rgb(0.62, 0.64, 0.67);
const TAB_FILL = rgb(0.86, 0.92, 0.98);
const LEGAL =
  'It is agreed that the goods described herein are accepted in apparent good order and condition (except as noted) for carriage SUBJECT TO THE CONDITIONS OF CONTRACT ON THE REVERSE HEREOF. ALL GOODS MAY BE CARRIED BY ANY OTHER MEANS INCLUDING ROAD OR ANY OTHER CARRIER UNLESS SPECIFIC CONTRARY INSTRUCTIONS ARE GIVEN HEREON BY THE SHIPPER, AND SHIPPER AGREES THAT THE SHIPMENT MAY BE CARRIED VIA INTERMEDIATE STOPPING PLACES WHICH THE CARRIER DEEMS APPROPRIATE. THE SHIPPER ATTENTION IS DRAWN TO THE NOTICE CONCERNING CARRIERS LIMITATION OF LIABILITY. Shipper may increase such limitation of liability by declaring a higher value for carriage and paying a supplemental charge if required.';
const INSURANCE_NOTE =
  'INSURANCE - If Carrier offers insurance, and such insurance is requested in accordance with the conditions thereof, indicate amount to be insured in figures in box marked "Amount of Insurance".';
const SHIPPER_CERT =
  'Shipper certifies that the particulars on the face hereof are correct and that insofar as any part of the consignment contains dangerous goods, such part is properly described by name and is in proper condition for carriage by air according to the applicable Dangerous Goods Regulations.';

type Fonts = { font: PDFFont; bold: PDFFont };

function t(v: string | undefined | null): string {
  return safePdfText(String(v || ''), '').trim();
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
    borderColor: KF_HOUSE_RULE,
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

function navyBand(
  page: PDFPage,
  fonts: Fonts,
  x: number,
  top: number,
  w: number,
  text: string,
  h = 11,
): void {
  fillRect(page, x, top, w, h, KF_HOUSE_NAVY);
  const size = 5.6;
  const fitted = wrapLines(fonts.bold, text, size, Math.max(10, w - 6))[0] || text;
  page.drawText(fitted, {
    x: x + 3,
    y: top - h + 3.1,
    size,
    font: fonts.bold,
    color: KF_HOUSE_WHITE,
  });
}

function lightBand(
  page: PDFPage,
  fonts: Fonts,
  x: number,
  top: number,
  w: number,
  text: string,
  h = 11,
): void {
  fillRect(page, x, top, w, h, KF_HOUSE_LIGHT);
  const size = 5.2;
  const fitted = wrapLines(fonts.bold, text, size, Math.max(10, w - 6))[0] || text;
  page.drawText(fitted, {
    x: x + 3,
    y: top - h + 3.2,
    size,
    font: fonts.bold,
    color: KF_HOUSE_NAVY,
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
  if (!text) return;
  const font = opts.bold ? fonts.bold : fonts.font;
  const pad = opts.pad ?? 3;
  const lines = wrapLines(font, text, size, Math.max(10, w - pad * 2)).slice(0, maxLines);
  let y = top - size - 1.1;
  for (const line of lines) {
    page.drawText(line, {
      x: x + pad,
      y,
      size,
      font,
      color: opts.color ?? KF_HOUSE_INK,
    });
    y -= size + 1.25;
  }
}

function fitSize(font: PDFFont, text: string, maxW: number, start: number, min: number): number {
  let size = start;
  while (size > min && measure(font, text, size) > maxW) size -= 0.25;
  return size;
}

/** IATA charges tab: light-blue trapezoid hanging from a rule, label centred. */
function drawChargeTab(
  page: PDFPage,
  fonts: Fonts,
  cx: number,
  top: number,
  text: string,
  tabW: number,
  tabH = 9.5,
): void {
  const inset = Math.min(7.5, tabW * 0.14);
  const x0 = cx - tabW / 2;
  const path = `M 0 0 L ${tabW} 0 L ${tabW - inset} ${tabH} L ${inset} ${tabH} Z`;
  page.drawSvgPath(path, {
    x: x0,
    y: top,
    color: TAB_FILL,
    borderColor: KF_HOUSE_RULE,
    borderWidth: 0.55,
  });
  const size = fitSize(fonts.bold, text, tabW - inset * 2 - 4, 5.3, 4.2);
  const tw = measure(fonts.bold, text, size);
  page.drawText(text, {
    x: cx - tw / 2,
    y: top - tabH + 2.4,
    size,
    font: fonts.bold,
    color: KF_HOUSE_NAVY,
  });
}

function drawCellLabel(
  page: PDFPage,
  fonts: Fonts,
  x: number,
  baseline: number,
  w: number,
  text: string,
): void {
  if (!text) return;
  const size = fitSize(fonts.font, text, w - 6, 5.1, 3.8);
  const fitted = wrapLines(fonts.font, text, size, w - 6)[0] || text;
  page.drawText(fitted, {
    x: x + 3,
    y: baseline,
    size,
    font: fonts.font,
    color: KF_HOUSE_NAVY,
  });
}

function drawHeaderBars(page: PDFPage): void {
  fillRect(page, 0, PAGE_H, PAGE_W, 11, KF_HOUSE_NAVY);
  page.drawRectangle({
    x: PAGE_W - 78,
    y: PAGE_H - 11,
    width: 78,
    height: 11,
    color: KF_HOUSE_ORANGE,
    borderWidth: 0,
  });
  fillRect(page, 0, 11, PAGE_W, 11, KF_HOUSE_NAVY);
  page.drawRectangle({
    x: PAGE_W - 78,
    y: 0,
    width: 78,
    height: 11,
    color: KF_HOUSE_ORANGE,
    borderWidth: 0,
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
    maxHeight: 24,
    allowProductFallback: true,
  });
  if (org?.image) return { image: org.image, width: org.width, height: org.height };
  const bytes =
    (await loadBytesFromUrlOrDisk(typeof kfLogoUrl === 'string' ? kfLogoUrl : '', 'src/assets/logo.png')) ||
    (await loadBytesFromUrlOrDisk('', 'public/kingfisher-logo.png'));
  if (!bytes) return { image: null, width: 0, height: 0 };
  try {
    const image = await pdf.embedPng(bytes);
    const scale = Math.min(1, 24 / image.height, 58 / image.width);
    return { image, width: image.width * scale, height: image.height * scale };
  } catch {
    return { image: null, width: 0, height: 0 };
  }
}

/**
 * Kingfisher Wings house AWB — A4 face matching KF_Document (1).pdf.
 * Job fields stamp live; missing values stay blank. No terms page.
 */
export async function generateHawbKingfisherWingsPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isHawbKingfisherWingsCode(code)) return null;

  const org = await resolveOrgBlock(data, options);
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const fonts: Fonts = { font, bold };
  const page = pdf.addPage([PAGE_W, PAGE_H]);
  const logo = await embedKfLogo(pdf, org.logoUrl || options.logoUrl || data.logoUrl);

  const shipper = cleanLines(data.shipperLines).join('\n');
  const consignee = cleanLines(data.consigneeLines).join('\n');
  const shipperAccountNo = t(data.shipperAccountNo);
  const consigneeAccountNo = t(data.consigneeAccountNo);
  const awbNo = t(data.hawbNo || data.hblNo);
  const issuedBy = t(org.company);
  const agent = cleanLines([org.company, org.address, org.phone]).join('\n');
  const accounting = t(data.accounting || (data.jobNumber ? `JOB NO.: ${data.jobNumber}` : ''));
  const departure = t(data.portOfLoading || data.pol || data.placeOfReceipt);
  const destination = t(data.portOfDischarge || data.pod || data.placeOfDelivery);
  const firstCarrier = t(data.carrier || data.vesselFlight);
  const flight = t(data.vesselFlight || data.carrier);
  const flightDate = t(data.etd || data.executedOn || data.invoiceDate);
  const requestedFlight = [flight, flightDate].filter(Boolean).join(' / ');
  const reference = t(data.referenceNo || data.bookingNo || data.mawbNo || data.jobNumber);
  const pieces = t(data.pieces);
  const gross = t(data.grossWeight);
  const chargeable = t(data.measurement);
  const commodity = t(data.commodity);
  const handling = t(data.handling || data.remarks);
  const insurance = t(data.insurance);
  const declaredCarriage = t(data.declaredCarriage);
  const declaredCustoms = t(data.declaredCustoms);
  const currency = t(data.currencyCode);
  const freight = t(data.freightTermsNote || data.incoterm).toUpperCase();
  const prepaid = /PREPAID|PP/i.test(freight);
  const collect = /COLLECT|CC/i.test(freight);
  const wtVal = prepaid ? 'PP' : collect ? 'CC' : '';
  const executedOn = t(data.executedOn || data.invoiceDate);
  const executedAt = t(data.executedAt || departure);
  const total = t(data.total);
  const otherCharges = t(data.otherCharges);

  drawHeaderBars(page);

  const contentW = PAGE_W - M * 2;
  const leftW = contentW * 0.5;
  const rightX = M + leftW;
  const rightW = contentW - leftW;
  let y = PAGE_H - 16;

  const shipperH = 72;
  const partyNameW = leftW * 0.62;
  const partyAcctW = leftW - partyNameW;
  const drawAccountField = (top: number, value: string) => {
    const boxX = M + partyNameW + 4;
    const boxW = partyAcctW - 8;
    const boxH = 16;
    strokeBox(page, boxX, top - 13, boxW, boxH);
    putWrapped(page, fonts, boxX, top - 14, boxW, value, 6.4, 1);
  };
  strokeBox(page, M, y, leftW, shipperH);
  navyBand(page, fonts, M, y, partyNameW, "Shipper's Name and Address");
  lightBand(page, fonts, M + partyNameW, y, partyAcctW, "Shipper's Account Number");
  putWrapped(page, fonts, M, y - 12, partyNameW, shipper, 6.8, 6);
  drawAccountField(y, shipperAccountNo);

  strokeBox(page, rightX, y, rightW, shipperH);
  fillRect(page, rightX, y, rightW, 12, KF_HOUSE_PEACH);
  page.drawText('Not Negotiable', {
    x: rightX + 4,
    y: y - 9,
    size: 6.4,
    font: fonts.bold,
    color: KF_HOUSE_INK,
  });
  if (awbNo) {
    const size = fitSize(bold, awbNo, rightW * 0.48, 8.5, 6.5);
    const tw = measure(bold, awbNo, size);
    page.drawText(awbNo, {
      x: rightX + rightW - tw - 5,
      y: y - 9.2,
      size,
      font: bold,
      color: KF_HOUSE_RED,
    });
  }
  page.drawText('Air Waybill', {
    x: rightX + 4,
    y: y - 26,
    size: 14,
    font: fonts.bold,
    color: KF_HOUSE_NAVY,
  });
  page.drawText('Issued By', {
    x: rightX + 4,
    y: y - 38,
    size: 6,
    font: fonts.bold,
    color: KF_HOUSE_NAVY,
  });
  const issuedMaxW = rightW - (logo?.image ? logo.width + 16 : 52);
  if (issuedBy) {
    const size = fitSize(bold, issuedBy, issuedMaxW, 6.6, 5.2);
    page.drawText(issuedBy, {
      x: rightX + 48,
      y: y - 38,
      size,
      font: bold,
      color: KF_HOUSE_INK,
    });
  }
  if (logo?.image) {
    page.drawImage(logo.image, {
      x: rightX + rightW - logo.width - 5,
      y: y - 58,
      width: logo.width,
      height: logo.height,
    });
  }
  page.drawLine({
    start: { x: rightX, y: y - shipperH + 12 },
    end: { x: rightX + rightW, y: y - shipperH + 12 },
    thickness: TH,
    color: KF_HOUSE_RULE,
  });
  page.drawText('Copies 1,2 and 3 of this Air Waybill are originals and have the same validity', {
    x: rightX + 4,
    y: y - shipperH + 4,
    size: 4.8,
    font: fonts.font,
    color: KF_HOUSE_INK,
  });
  y -= shipperH;

  const consH = 88;
  strokeBox(page, M, y, leftW, consH);
  navyBand(page, fonts, M, y, partyNameW, "Consignee's Name and Address");
  lightBand(page, fonts, M + partyNameW, y, partyAcctW, "Consignee's Account Number");
  putWrapped(page, fonts, M, y - 12, partyNameW, consignee, 6.8, 8);
  drawAccountField(y, consigneeAccountNo);

  strokeBox(page, rightX, y, rightW, consH);
  putWrapped(page, fonts, rightX, y - 2, rightW, LEGAL, 4.45, 15);
  y -= consH;

  const agentH = 44;
  strokeBox(page, M, y, leftW, agentH);
  navyBand(page, fonts, M, y, leftW, "Issuing Carrier's Agent Name and City");
  putWrapped(page, fonts, M, y - 12, leftW, agent, 6.4, 4);
  strokeBox(page, rightX, y, rightW, agentH);
  navyBand(page, fonts, rightX, y, rightW, 'Accounting Information');
  putWrapped(page, fonts, rightX, y - 12, rightW, accounting, 6.4, 2);
  page.drawText('MODE OF PAYMENT:', {
    x: rightX + 4,
    y: y - agentH + 7,
    size: 6.2,
    font: fonts.bold,
    color: KF_HOUSE_NAVY,
  });
  if (freight) {
    page.drawText(freight, {
      x: rightX + 92,
      y: y - agentH + 7,
      size: 6.2,
      font: fonts.bold,
      color: KF_HOUSE_INK,
    });
  }
  y -= agentH;

  const iataH = 24;
  strokeBox(page, M, y, leftW * 0.5, iataH);
  strokeBox(page, M + leftW * 0.5, y, leftW * 0.5, iataH);
  navyBand(page, fonts, M, y, leftW * 0.5, "Agent's IATA Code");
  navyBand(page, fonts, M + leftW * 0.5, y, leftW * 0.5, 'Account No');
  y -= iataH;

  const routeHeadH = 22;
  strokeBox(page, M, y, leftW, routeHeadH);
  navyBand(page, fonts, M, y, leftW, 'Airport of departure (Addr. of first Carrier) and requested Routing');
  putWrapped(page, fonts, M, y - 11, leftW, departure, 6.6, 1);
  strokeBox(page, rightX, y, rightW * 0.42, routeHeadH);
  strokeBox(page, rightX + rightW * 0.42, y, rightW * 0.58, routeHeadH);
  lightBand(page, fonts, rightX, y, rightW * 0.42, 'Reference Number');
  fillRect(page, rightX + rightW * 0.42, y, rightW * 0.58, 11, KF_HOUSE_ORANGE);
  page.drawText('Optional Shipping Information', {
    x: rightX + rightW * 0.42 + 3,
    y: y - 8,
    size: 5.2,
    font: fonts.bold,
    color: KF_HOUSE_INK,
  });
  putWrapped(page, fonts, rightX, y - 11, rightW * 0.42, reference, 6.4, 1);
  y -= routeHeadH;

  const chipH = 24;
  const leftChips = [
    { w: leftW * 0.12, label: 'To', value: destination },
    { w: leftW * 0.24, label: 'By First Carrier', value: firstCarrier },
    { w: leftW * 0.32, label: 'Routing and Destination', value: destination },
    { w: leftW * 0.08, label: 'to', value: '' },
    { w: leftW * 0.08, label: 'by', value: '' },
    { w: leftW * 0.08, label: 'to', value: '' },
    { w: leftW * 0.08, label: 'by', value: '' },
  ];
  let chipX = M;
  leftChips.forEach((c) => {
    strokeBox(page, chipX, y, c.w, chipH);
    page.drawText(c.label, {
      x: chipX + 2,
      y: y - 8,
      size: 4.6,
      font: fonts.bold,
      color: KF_HOUSE_NAVY,
    });
    putWrapped(page, fonts, chipX, y - 9, c.w, c.value, 5.8, 2);
    chipX += c.w;
  });
  const rightChips = [
    { w: rightW * 0.14, label: 'Currency', value: currency },
    { w: rightW * 0.1, label: 'CHGS Code', value: '' },
    { w: rightW * 0.14, label: 'WT/VAL', value: wtVal },
    { w: rightW * 0.12, label: 'Other', value: '' },
    { w: rightW * 0.25, label: 'Declared Value for Carriage', value: declaredCarriage },
    { w: rightW * 0.25, label: 'Declared Value for Customs', value: declaredCustoms },
  ];
  chipX = rightX;
  rightChips.forEach((c) => {
    strokeBox(page, chipX, y, c.w, chipH);
    page.drawText(c.label, {
      x: chipX + 2,
      y: y - 8,
      size: 4.4,
      font: fonts.bold,
      color: KF_HOUSE_NAVY,
    });
    putWrapped(page, fonts, chipX, y - 9, c.w, c.value, 5.8, 2);
    chipX += c.w;
  });
  y -= chipH;

  const airH = 26;
  strokeBox(page, M, y, leftW * 0.55, airH);
  strokeBox(page, M + leftW * 0.55, y, leftW * 0.45, airH);
  navyBand(page, fonts, M, y, leftW * 0.55, 'Airport of Destination');
  lightBand(page, fonts, M + leftW * 0.55, y, leftW * 0.45, 'Requested Flight / Date');
  putWrapped(page, fonts, M, y - 12, leftW * 0.55, destination, 6.4, 1);
  putWrapped(page, fonts, M + leftW * 0.55, y - 12, leftW * 0.45, requestedFlight, 6.4, 1);
  strokeBox(page, rightX, y, rightW * 0.38, airH);
  strokeBox(page, rightX + rightW * 0.38, y, rightW * 0.62, airH);
  lightBand(page, fonts, rightX, y, rightW * 0.38, 'Amount of Insurance');
  putWrapped(page, fonts, rightX, y - 12, rightW * 0.38, insurance, 6.2, 1);
  putWrapped(page, fonts, rightX + rightW * 0.38, y - 1, rightW * 0.62, INSURANCE_NOTE, 4.4, 4);
  y -= airH;

  const handleH = 32;
  strokeBox(page, M, y, contentW, handleH);
  navyBand(page, fonts, M, y, contentW, 'Handling Information');
  putWrapped(page, fonts, M, y - 12, contentW - 40, handling, 6.4, 2);
  strokeBox(page, M + contentW - 34, y - 13, 30, 16);
  page.drawText('SCI', {
    x: M + contentW - 26,
    y: y - 23,
    size: 7,
    font: fonts.bold,
    color: KF_HOUSE_NAVY,
  });
  y -= handleH;

  const footBottom = 14;
  const headerH = 12;
  const weightH = 15;
  const pairH = 22;
  const greyH = 11;
  const destH = 22;
  const chargesH = headerH + weightH + pairH * 6 + greyH + destH;
  const cargoH = Math.max(120, y - footBottom - chargesH);
  const cols: Array<{ w: number; title: string; grey?: boolean }> = [
    { w: contentW * 0.07, title: 'No. of Pieces RCP' },
    { w: contentW * 0.09, title: 'Gross Weight' },
    { w: contentW * 0.045, title: 'Kg lb' },
    { w: contentW * 0.018, title: '', grey: true },
    { w: contentW * 0.11, title: 'Rate Class Commodity Item No.' },
    { w: contentW * 0.018, title: '', grey: true },
    { w: contentW * 0.1, title: 'Chargeable Weight' },
    { w: contentW * 0.018, title: '', grey: true },
    { w: contentW * 0.09, title: 'Rate / Charge' },
    { w: contentW * 0.018, title: '', grey: true },
    { w: contentW * 0.1, title: 'Total' },
    { w: contentW * 0.018, title: '', grey: true },
    { w: contentW * 0.305, title: 'Nature and Quantity of Goods (incl. Dimensions or Volume)' },
  ];
  strokeBox(page, M, y, contentW, cargoH);
  let cx = M;
  cols.forEach((c) => {
    if (c.grey) {
      fillRect(page, cx, y, c.w, cargoH, GREY_COL);
    } else {
      fillRect(page, cx, y, c.w, 20, KF_HOUSE_LIGHT);
      putWrapped(page, fonts, cx, y - 1, c.w, c.title, 5, 3, { bold: true, color: KF_HOUSE_NAVY, pad: 2 });
    }
    page.drawLine({
      start: { x: cx, y: y - cargoH },
      end: { x: cx, y },
      thickness: TH,
      color: KF_HOUSE_RULE,
    });
    cx += c.w;
  });
  const values = [pieces, gross, gross ? 'K' : '', '', '', '', chargeable, '', '', '', total, '', commodity];
  cx = M;
  cols.forEach((c, i) => {
    if (!c.grey) putWrapped(page, fonts, cx, y - 22, c.w, values[i] || '', 6.8, 12, { bold: i === 0 || i === 1, pad: 2 });
    cx += c.w;
  });
  y -= cargoH;

  const chargesTop = footBottom + chargesH;
  const footH = y - footBottom;
  const leftFoot = contentW * 0.48;
  const halfW = leftFoot / 2;
  const rightFootX = M + leftFoot;
  const rightFootW = contentW - leftFoot;
  strokeBox(page, M, chargesTop, leftFoot, chargesH);
  strokeBox(page, rightFootX, y, rightFootW, footH);

  const rowH = pairH;
  const midX = M + halfW;

  const drawHLine = (top: number) => {
    page.drawLine({
      start: { x: M, y: top },
      end: { x: M + leftFoot, y: top },
      thickness: 0.5,
      color: KF_HOUSE_RULE,
    });
  };
  const drawSplit = (top: number, h: number) => {
    page.drawLine({
      start: { x: midX, y: top },
      end: { x: midX, y: top - h },
      thickness: 0.5,
      color: KF_HOUSE_RULE,
    });
  };
  const stampAmt = (x: number, w: number, top: number, value: string) => {
    if (!value) return;
    const size = 6.4;
    const tw = measure(fonts.bold, value, size);
    page.drawText(value, {
      x: x + w - tw - 4,
      y: top - 12,
      size,
      font: fonts.bold,
      color: KF_HOUSE_INK,
    });
  };

  // Header tabs: Prepaid | Weight Charge | Collect
  drawChargeTab(page, fonts, M + leftFoot * 0.18, y, 'Prepaid', leftFoot * 0.3, 10);
  drawChargeTab(page, fonts, M + leftFoot * 0.5, y, 'Weight Charge', leftFoot * 0.34, 10);
  drawChargeTab(page, fonts, M + leftFoot * 0.82, y, 'Collect', leftFoot * 0.3, 10);
  let rowTop = y - headerH;
  drawHLine(rowTop);

  // Weight Charge (Prepaid) | Weight Charge (Collect) — labels sit under the header tabs
  drawSplit(rowTop, weightH);
  drawCellLabel(page, fonts, M, rowTop - 10, halfW, 'Weight Charge (Prepaid)');
  drawCellLabel(page, fonts, midX, rowTop - 10, halfW, 'Weight Charge (Collect)');
  stampAmt(M, halfW, rowTop, prepaid ? total : '');
  stampAmt(midX, halfW, rowTop, collect ? total : '');
  rowTop -= weightH;
  drawHLine(rowTop);

  const tabbedPairs: Array<{ tab: string; left: string; right: string }> = [
    { tab: 'Valuation Charge', left: 'Valuation Charge', right: 'Valuation Charge' },
    { tab: 'Tax', left: 'Tax', right: 'Tax' },
    { tab: 'Total Other Charges Due Agent', left: 'Total Other Charges Due Agent', right: 'Total Other Charges Due Agent' },
    { tab: 'Total Other Charges Due Carrier', left: 'Total Other Charges Due Carrier', right: 'Total Other Charges Due Carrier' },
  ];
  tabbedPairs.forEach((row) => {
    drawSplit(rowTop, rowH);
    const tabW = Math.min(leftFoot * 0.72, Math.max(52, measure(fonts.bold, row.tab, 5.3) + 22));
    drawChargeTab(page, fonts, M + leftFoot / 2, rowTop, row.tab, tabW, 9.2);
    drawCellLabel(page, fonts, M, rowTop - rowH + 3.2, halfW, row.left);
    drawCellLabel(page, fonts, midX, rowTop - rowH + 3.2, halfW, row.right);
    rowTop -= rowH;
    drawHLine(rowTop);
  });

  fillRect(page, M, rowTop, leftFoot, greyH, GREY_BAR);
  rowTop -= greyH;
  drawHLine(rowTop);

  // Total Prepaid | Total Collect
  drawSplit(rowTop, rowH);
  drawChargeTab(page, fonts, M + halfW / 2, rowTop, 'Total Prepaid', halfW * 0.78, 9.2);
  drawChargeTab(page, fonts, midX + halfW / 2, rowTop, 'Total Collect', halfW * 0.78, 9.2);
  drawCellLabel(page, fonts, M, rowTop - rowH + 3.2, halfW, 'Total Prepaid');
  drawCellLabel(page, fonts, midX, rowTop - rowH + 3.2, halfW, 'Total Collect');
  stampAmt(M, halfW, rowTop, prepaid ? total : '');
  stampAmt(midX, halfW, rowTop, collect ? total : '');
  rowTop -= rowH;
  drawHLine(rowTop);

  // Currency Conversion Rates | CC charges in Dest. Currency
  drawSplit(rowTop, rowH);
  drawChargeTab(page, fonts, M + halfW / 2, rowTop, 'Currency Conversion Rates', halfW * 0.9, 9.2);
  drawChargeTab(page, fonts, midX + halfW / 2, rowTop, 'CC Charges in Dest. Currency', halfW * 0.92, 9.2);
  drawCellLabel(page, fonts, M, rowTop - rowH + 3.2, halfW, 'Currency Conversion Rates');
  drawCellLabel(page, fonts, midX, rowTop - rowH + 3.2, halfW, 'CC Charges in Dest. Currency');
  rowTop -= rowH;
  drawHLine(rowTop);

  // For Carriers Use only at Destination | Charges at Destination
  drawSplit(rowTop, destH);
  page.drawText('For Carriers Use only', {
    x: M + 8,
    y: rowTop - 10,
    size: 5.2,
    font: fonts.bold,
    color: KF_HOUSE_NAVY,
  });
  page.drawText('at Destination', {
    x: M + 16,
    y: rowTop - 17.5,
    size: 5.2,
    font: fonts.bold,
    color: KF_HOUSE_NAVY,
  });
  drawChargeTab(page, fonts, midX + halfW / 2, rowTop, 'Charges at Destination', halfW * 0.88, 9.2);
  drawCellLabel(page, fonts, midX, footBottom + 3.2, halfW, 'Charges at Destination');

  lightBand(page, fonts, rightFootX, y, rightFootW, 'Other Charges');
  putWrapped(page, fonts, rightFootX, y - 12, rightFootW, otherCharges, 6.2, 3);
  fillRect(page, rightFootX, y - 42, rightFootW, 30, KF_HOUSE_PEACH);
  putWrapped(page, fonts, rightFootX, y - 42, rightFootW, SHIPPER_CERT, 4.8, 5);
  page.drawText('Signature of Shipper or his Agent', {
    x: rightFootX + 4,
    y: y - 84,
    size: 5.8,
    font: fonts.font,
    color: KF_HOUSE_NAVY,
  });
  page.drawLine({
    start: { x: rightFootX + 4, y: y - 96 },
    end: { x: rightFootX + rightFootW - 4, y: y - 96 },
    thickness: 0.5,
    color: KF_HOUSE_RULE,
  });
  fillRect(page, rightFootX, y - 104, rightFootW, 22, KF_HOUSE_PEACH);
  page.drawText(`Executed on (date)   ${executedOn}`, {
    x: rightFootX + 4,
    y: y - 117,
    size: 5.8,
    font: fonts.font,
    color: KF_HOUSE_INK,
  });
  page.drawText(`At (place)   ${executedAt}`, {
    x: rightFootX + 128,
    y: y - 117,
    size: 5.8,
    font: fonts.font,
    color: KF_HOUSE_INK,
  });
  const collectBoxW = rightFootW * 0.46;
  if (issuedBy) {
    page.drawText(issuedBy, {
      x: rightFootX + collectBoxW + 6,
      y: footBottom + destH + 14,
      size: 6,
      font: fonts.bold,
      color: KF_HOUSE_NAVY,
    });
  }
  page.drawText('Signature of Issuing Carrier or its Agent', {
    x: rightFootX + collectBoxW + 6,
    y: footBottom + 6,
    size: 5.2,
    font: fonts.font,
    color: KF_HOUSE_NAVY,
  });
  strokeBox(page, rightFootX, footBottom + destH, collectBoxW, destH);
  drawChargeTab(
    page,
    fonts,
    rightFootX + collectBoxW / 2,
    footBottom + destH,
    'Total Collect Charges',
    collectBoxW * 0.86,
    9.2,
  );
  drawCellLabel(page, fonts, rightFootX, footBottom + 3.2, collectBoxW, 'Total Collect Charges');
  if (collect && total) {
    page.drawText(total, {
      x: rightFootX + 4,
      y: footBottom + 12,
      size: 7,
      font: fonts.bold,
      color: KF_HOUSE_INK,
    });
  }

  const bytes = await pdf.save();
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}
