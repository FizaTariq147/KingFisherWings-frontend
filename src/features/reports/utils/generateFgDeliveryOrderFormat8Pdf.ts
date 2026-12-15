import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { resolveCommercialPdfLogoUrl } from '../constants/reportBranding.constants';
import { getDeliveryOrderFormatUiLayout } from '../data/deliveryOrderFormatUiLayouts';
import { resolveReportOrgChrome } from './resolveReportOrgChrome';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const FG_DELIVERY_ORDER_FORMAT_8_CODE = 'FG_DELIVERY_ORDER_FORMAT_8';
export const FG_DELIVERY_ORDER_FORMAT8_RPM_REF_777_CODE =
  'FG_DELIVERY_ORDER_FORMAT8_RPM_REF_777';

const PAGE_W = 595;
const PAGE_H = 842;
const BORDER = 18;
const MARGIN_X = 28;
const NAVY = rgb(15 / 255, 77 / 255, 150 / 255);
const PANEL = rgb(235 / 255, 240 / 255, 244 / 255);
const INK = rgb(0.08, 0.08, 0.08);
const MUTED = rgb(0.28, 0.28, 0.28);
const RULE = rgb(0.15, 0.15, 0.15);
const ELLIPSIS = '...';
const BODY = 7;
const META = 7.5;
const HDR = 6;
const LINE_H = 9;
const PAD_X = 2;
const PAD_Y = 3;
const MAX_LINES = 12;
const LOGO_MAX_H = 40;
const LOGO_MAX_W = 95;
const TITLE_SIZE = 12;

const CARGO_HEADERS = [
  'Marks & Numbers',
  'No. of Pkgs',
  'Units',
  'Descripiton of Goods',
] as const;
const CARGO_SHARES = [0.22, 0.14, 0.16, 0.48] as const;

export function isFgDeliveryOrderFormat8Code(code: string): boolean {
  const needle = code.trim().toUpperCase();
  if (!needle) return false;
  if (needle === FG_DELIVERY_ORDER_FORMAT_8_CODE) return true;
  if (needle === FG_DELIVERY_ORDER_FORMAT8_RPM_REF_777_CODE) return true;
  // Do not steal REPORT_FORMAT_8 / SEA Format-8 / Air Format-8
  if (needle.includes('REPORT_FORMAT_8') || needle.includes('SEA_FORMAT')) return false;
  if (needle.includes('DELIVERY_ORDER') && needle.includes('FORMAT_8')) return true;
  if (needle.includes('DELIVERY_ORDER') && needle.includes('FORMAT8')) return true;
  return needle.includes('DELIVERY_ORDER') && needle.includes('777');
}

function measure(font: PDFFont, text: string, size: number): number {
  if (!text) return 0;
  return font.widthOfTextAtSize(text, size);
}

function truncateToWidth(font: PDFFont, text: string, size: number, maxWidth: number): string {
  if (!text || maxWidth <= 0) return '';
  if (measure(font, text, size) <= maxWidth) return text;
  let out = text;
  while (out.length > 0 && measure(font, `${out}${ELLIPSIS}`, size) > maxWidth) {
    out = out.slice(0, -1);
  }
  return out ? `${out}${ELLIPSIS}` : '';
}

function wrapText(
  font: PDFFont,
  text: string,
  size: number,
  maxWidth: number,
  maxLines = MAX_LINES,
): string[] {
  const raw = safePdfText(text, '').replace(/\r\n/g, '\n').trim();
  if (!raw || maxWidth <= 0 || maxLines <= 0) return [];
  const lines: string[] = [];
  const pushWrapped = (cleaned: string) => {
    if (!cleaned) return;
    if (measure(font, cleaned, size) <= maxWidth) {
      if (lines.length < maxLines) lines.push(cleaned);
      return;
    }
    const words = cleaned.split(/\s+/);
    let current = '';
    for (const word of words) {
      if (lines.length >= maxLines) break;
      const next = current ? `${current} ${word}` : word;
      if (measure(font, next, size) <= maxWidth) {
        current = next;
        continue;
      }
      if (current) {
        lines.push(current);
        current = '';
        if (lines.length >= maxLines) break;
      }
      if (measure(font, word, size) <= maxWidth) {
        current = word;
      } else {
        let rest = word;
        while (rest && lines.length < maxLines) {
          let take = rest.length;
          while (take > 1 && measure(font, rest.slice(0, take), size) > maxWidth) take -= 1;
          const piece = rest.slice(0, take);
          if (!piece) break;
          lines.push(piece);
          rest = rest.slice(take);
        }
        current = '';
      }
    }
    if (current && lines.length < maxLines) lines.push(current);
  };
  for (const para of raw.split('\n')) {
    if (lines.length >= maxLines) break;
    pushWrapped(para.replace(/\s+/g, ' ').trim());
  }
  return lines;
}

function pickField(
  data: InvoiceFormatPdfData,
  demoGrid: Array<{ k: string; v: string }> | undefined,
  keys: RegExp[],
  live?: string,
): string {
  const liveVal = safePdfText(live || '', '').trim();
  if (liveVal) return liveVal;
  if (data.entityBound) return '';
  for (const row of demoGrid || []) {
    if (keys.some((re) => re.test(row.k))) {
      const v = safePdfText(row.v || '', '').trim();
      if (v) return v;
    }
  }
  return '';
}

function partyBlock(
  lines: string[] | undefined,
  fallback: string,
  entityBound: boolean | undefined,
): string {
  const joined = (lines || []).map((l) => safePdfText(l, '').trim()).filter(Boolean).join('\n');
  if (joined) return joined;
  return entityBound ? '' : fallback;
}

function drawTableGrid(
  page: PDFPage,
  x: number,
  top: number,
  width: number,
  heights: number[],
  colWidths: number[],
) {
  const totalH = heights.reduce((a, b) => a + b, 0);
  const bottom = top - totalH;
  page.drawRectangle({
    x,
    y: bottom,
    width,
    height: totalH,
    borderColor: RULE,
    borderWidth: 0.7,
  });
  let cy = top;
  for (let r = 0; r < heights.length - 1; r++) {
    cy -= heights[r]!;
    page.drawLine({
      start: { x, y: cy },
      end: { x: x + width, y: cy },
      thickness: 0.45,
      color: RULE,
    });
  }
  let cx = x;
  for (let c = 0; c < colWidths.length - 1; c++) {
    cx += colWidths[c]!;
    page.drawLine({
      start: { x: cx, y: top },
      end: { x: cx, y: bottom },
      thickness: 0.45,
      color: RULE,
    });
  }
}

/**
 * FG Delivery Order Format-8 (rpm_ref_777) — DELIVERY ORDER / GATE PASS face:
 * intro + DO meta, vessel/ports/BL grid, Marks|Pkgs|Units|Description cargo with
 * growing wrap + Container/Type/Seal, legal disclaimer, As Agents Only.
 * Layout unchanged.
 */
export async function generateFgDeliveryOrderFormat8Pdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isFgDeliveryOrderFormat8Code(code)) return null;

  const layout =
    getDeliveryOrderFormatUiLayout(FG_DELIVERY_ORDER_FORMAT_8_CODE) ||
    getDeliveryOrderFormatUiLayout(code);
  const demo = layout?.demo;
  const demoGrid = demo?.fieldGrid as Array<{ k: string; v: string }> | undefined;

  let companyName = safePdfText(data.companyName || '', '');
  let companyAddress = safePdfText(data.companyAddress || '', '');
  let companyPhone = safePdfText(data.companyPhone || '', '');
  let companyEmail = safePdfText(data.companyEmail || '', '');
  let companyWeb = safePdfText(data.companyWeb || '', '');
  let logoUrl = options.logoUrl || data.logoUrl || '';

  try {
    const org = await resolveReportOrgChrome();
    if (!companyName) companyName = safePdfText(org.company || '', '');
    if (!companyAddress) companyAddress = safePdfText(org.address || '', '');
    if (!companyPhone) companyPhone = safePdfText(org.phone || '', '');
    if (!companyEmail) companyEmail = safePdfText(org.email || '', '');
    if (!companyWeb) companyWeb = safePdfText(org.web || '', '');
    if (!logoUrl) logoUrl = org.logoUrl || '';
  } catch {
    /* catalog preview */
  }
  if (!logoUrl) logoUrl = resolveCommercialPdfLogoUrl() || '';

  const doNo =
    pickField(data, demoGrid, [/DO No|D\/O No/i], data.invoiceNo) || '';
  const doDate =
    pickField(data, demoGrid, [/DO Date/i], data.invoiceDate) || '';
  const gpValidity = pickField(data, demoGrid, [/GP Validity|Validity/i], '') || '';
  const deliverTo = partyBlock(
    data.consigneeLines?.length
      ? data.consigneeLines
      : data.billToName
        ? [data.billToName, data.billToAddress || ''].filter(Boolean)
        : undefined,
    '',
    data.entityBound,
  );
  const vessel =
    pickField(data, demoGrid, [/Vessel|Carrier/i], data.vesselFlight || data.carrier) ||
    (!data.entityBound ? 'CMA CGM' : '');
  const voyage =
    pickField(data, demoGrid, [/Voyage/i], '') || (!data.entityBound ? '9887' : '');
  const eta =
    pickField(data, demoGrid, [/^ETA|ET\b/i], data.eta) ||
    (!data.entityBound ? '07-FEB-19' : '');
  const origin =
    pickField(data, demoGrid, [/Place of Origin|Origin/i], data.placeOfReceipt || data.pol) ||
    (!data.entityBound ? 'CHENNAI (EX MADRAS),' : '');
  const pol =
    pickField(data, demoGrid, [/Port of Loading|POL/i], data.pol || data.portOfLoading) ||
    (!data.entityBound ? 'CHENNAI (EX MADRAS),' : '');
  const pod =
    pickField(data, demoGrid, [/Port of Discharge|POD/i], data.pod || data.portOfDischarge) ||
    (!data.entityBound ? 'JEBEL ALI,' : '');
  const blNo =
    pickField(data, demoGrid, [/B\/L No|MBL|MAWB/i], data.mawbNo) ||
    (!data.entityBound ? 'MBLCOPY87667888' : '');
  const hblNo =
    pickField(data, demoGrid, [/HB\/L|HBL|HAWB/i], data.hblNo || data.hawbNo) ||
    (!data.entityBound ? 'PLMAAJEA00081' : '');
  const weight =
    pickField(data, demoGrid, [/Weight/i], data.grossWeight) ||
    (!data.entityBound ? '18,000.0' : '');
  const volume =
    pickField(data, demoGrid, [/Volume/i], data.measurement) ||
    (!data.entityBound ? '24.000' : '');
  const carrier =
    pickField(data, demoGrid, [/^Carrier$/i], data.carrier) ||
    (!data.entityBound ? 'CMA CGM' : '');

  const marks = safePdfText(data.marks || '', data.entityBound ? '' : 'NIL MARKS');
  const pkgs = safePdfText(data.pieces || '', data.entityBound ? '' : '125 PACKAGES');
  const units = safePdfText(
    data.containerType || '',
    data.entityBound ? '' : "1 x 20' DC",
  );
  const commodity = safePdfText(
    data.commodity || '',
    data.entityBound
      ? ''
      : "STC: VALVE MATERIALS FOR MACHINERY PARTS FREIGHT PREPAID ALL DESTINATION CHARGES ARE CONSIGNEE'S ACCOUNT",
  );
  const containerNo = safePdfText(
    data.containerNo || '',
    data.entityBound ? '' : 'ABCU9877666',
  );
  const containerType = safePdfText(
    data.containerType || '',
    data.entityBound ? '' : "20' DC",
  );
  const sealNo = safePdfText(data.sealNo || '', data.entityBound ? '' : 'SL345566');

  const printedBy = safePdfText(data.printedBy || '', '');
  const printedDate = safePdfText(
    data.printedDate ||
      new Date().toLocaleString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }),
    '',
  );

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const logo = await embedOrganizationPdfLogo(pdf, logoUrl, {
    maxHeight: LOGO_MAX_H,
    allowProductFallback: true,
  });

  const contentW = PAGE_W - MARGIN_X * 2;
  const cargoW = CARGO_SHARES.map((s) => contentW * s);
  const page = pdf.addPage([PAGE_W, PAGE_H]);

  page.drawRectangle({
    x: BORDER,
    y: BORDER,
    width: PAGE_W - BORDER * 2,
    height: PAGE_H - BORDER * 2,
    borderColor: RULE,
    borderWidth: 1,
  });

  let y = PAGE_H - BORDER - 10;

  let logoDrawW = logo.width;
  let logoDrawH = logo.height;
  if (logo.image) {
    if (logoDrawW > LOGO_MAX_W) {
      const s = LOGO_MAX_W / logoDrawW;
      logoDrawW *= s;
      logoDrawH *= s;
    }
    if (logoDrawH > LOGO_MAX_H) {
      const s = LOGO_MAX_H / logoDrawH;
      logoDrawW *= s;
      logoDrawH *= s;
    }
    page.drawImage(logo.image, {
      x: MARGIN_X,
      y: y - logoDrawH,
      width: logoDrawW,
      height: logoDrawH,
    });
  }
  const companyMaxW = Math.min(250, contentW * 0.48);
  const rightEdge = PAGE_W - MARGIN_X;
  let ry = y - 2;
  if (companyName) {
    const nameLines = wrapText(bold, companyName.toUpperCase(), 10, companyMaxW, 2);
    nameLines.forEach((line, i) => {
      page.drawText(line, {
        x: rightEdge - measure(bold, line, 10),
        y: ry - 10 - i * 11,
        size: 10,
        font: bold,
        color: NAVY,
      });
    });
    ry -= nameLines.length * 11 + 2;
  }
  for (const raw of [companyAddress, companyPhone, companyEmail, companyWeb].filter(Boolean)) {
    for (const line of wrapText(font, raw, 6.5, companyMaxW, 2)) {
      page.drawText(line, {
        x: rightEdge - measure(font, line, 6.5),
        y: ry - 6.5,
        size: 6.5,
        font,
        color: MUTED,
      });
      ry -= 8;
    }
  }
  y = Math.min(y - (logo.image ? logoDrawH : 22), ry) - 8;

  const title = 'DELIVERY ORDER / GATE PASS';
  page.drawText(title, {
    x: MARGIN_X + (contentW - measure(bold, title, TITLE_SIZE)) / 2,
    y: y - TITLE_SIZE,
    size: TITLE_SIZE,
    font: bold,
    color: INK,
  });
  y -= TITLE_SIZE + 10;

  const intro =
    'Please Delivery to the undermentioned packages after endorsements and payment of all charges';
  const introLines = wrapText(font, intro, BODY, contentW * 0.62, 3);
  introLines.forEach((line, i) => {
    page.drawText(line, {
      x: MARGIN_X,
      y: y - i * LINE_H,
      size: BODY,
      font,
      color: INK,
    });
  });
  const doMetaX = MARGIN_X + contentW * 0.66;
  page.drawText(`DO No.  ${doNo}`, {
    x: doMetaX,
    y,
    size: BODY,
    font: bold,
    color: INK,
  });
  page.drawText(`DO Date  ${doDate}`, {
    x: doMetaX,
    y: y - LINE_H,
    size: BODY,
    font: bold,
    color: INK,
  });
  page.drawText(`GP Validity  ${gpValidity}`, {
    x: doMetaX,
    y: y - LINE_H * 2,
    size: BODY,
    font: bold,
    color: INK,
  });
  y -= Math.max(introLines.length, 3) * LINE_H + 8;

  page.drawText('Please Deliver To', {
    x: MARGIN_X,
    y,
    size: BODY,
    font: bold,
    color: INK,
  });
  page.drawText(`Vessel  ${vessel}`, {
    x: MARGIN_X + contentW * 0.42,
    y,
    size: BODY,
    font,
    color: INK,
  });
  page.drawText(`Voyage  ${voyage}`, {
    x: MARGIN_X + contentW * 0.68,
    y,
    size: BODY,
    font,
    color: INK,
  });
  page.drawText(`ET  ${eta}`, {
    x: MARGIN_X + contentW * 0.86,
    y,
    size: BODY,
    font,
    color: INK,
  });
  y -= 11;
  const delLines = wrapText(font, deliverTo, BODY, contentW * 0.4, 3);
  delLines.forEach((line, i) => {
    page.drawText(line, {
      x: MARGIN_X,
      y: y - i * LINE_H,
      size: BODY,
      font,
      color: INK,
    });
  });
  y -= Math.max(delLines.length, 1) * LINE_H + 4;

  // Ports row
  const portW = contentW / 3;
  page.drawText('Place of Origin', {
    x: MARGIN_X,
    y,
    size: HDR,
    font: bold,
    color: INK,
  });
  page.drawText('Port of Loading', {
    x: MARGIN_X + portW,
    y,
    size: HDR,
    font: bold,
    color: INK,
  });
  page.drawText('Port of Discharge', {
    x: MARGIN_X + portW * 2,
    y,
    size: HDR,
    font: bold,
    color: INK,
  });
  y -= 10;
  wrapText(font, origin, BODY, portW - 6, 2).forEach((line, i) => {
    page.drawText(line, {
      x: MARGIN_X,
      y: y - i * LINE_H,
      size: BODY,
      font,
      color: INK,
    });
  });
  wrapText(font, pol, BODY, portW - 6, 2).forEach((line, i) => {
    page.drawText(line, {
      x: MARGIN_X + portW,
      y: y - i * LINE_H,
      size: BODY,
      font,
      color: INK,
    });
  });
  wrapText(font, pod, BODY, portW - 6, 2).forEach((line, i) => {
    page.drawText(line, {
      x: MARGIN_X + portW * 2,
      y: y - i * LINE_H,
      size: BODY,
      font,
      color: INK,
    });
  });
  y -= LINE_H * 2 + 4;

  page.drawText(`B/L No.  ${blNo}`, {
    x: MARGIN_X,
    y,
    size: BODY,
    font,
    color: INK,
  });
  page.drawText(`HB/L No.  ${hblNo}`, {
    x: MARGIN_X + contentW * 0.5,
    y,
    size: BODY,
    font,
    color: INK,
  });
  y -= 11;
  page.drawText(`Weight  ${weight}`, {
    x: MARGIN_X,
    y,
    size: BODY,
    font,
    color: INK,
  });
  page.drawText(`Volume  ${volume}`, {
    x: MARGIN_X + contentW * 0.28,
    y,
    size: BODY,
    font,
    color: INK,
  });
  page.drawText(`Carrier  ${carrier}`, {
    x: MARGIN_X + contentW * 0.5,
    y,
    size: BODY,
    font,
    color: INK,
  });
  y -= 12;

  // Cargo table
  const headerH = 16;
  page.drawRectangle({
    x: MARGIN_X,
    y: y - headerH,
    width: contentW,
    height: headerH,
    color: PANEL,
  });
  {
    let x = MARGIN_X;
    CARGO_HEADERS.forEach((label, i) => {
      const w = cargoW[i]!;
      wrapText(bold, label, HDR, w - PAD_X * 2, 2).forEach((line, li) => {
        page.drawText(line, {
          x: x + PAD_X,
          y: y - 8 - li * 7,
          size: HDR,
          font: bold,
          color: INK,
        });
      });
      x += w;
    });
  }

  const cells = [marks, pkgs, units, commodity];
  const wrapped = cells.map((cell, i) =>
    wrapText(font, cell, BODY, cargoW[i]! - PAD_X * 2, 8),
  );
  const rowH = PAD_Y * 2 + Math.max(1, ...wrapped.map((l) => l.length || 1)) * (BODY + 1.2);
  const heights = [headerH, rowH];
  {
    let cy = y - headerH;
    cells.forEach((cell, i) => {
      if (!cell) return;
      const lines = wrapText(font, cell, BODY, cargoW[i]! - PAD_X * 2, 8);
      const colX = MARGIN_X + cargoW.slice(0, i).reduce((a, b) => a + b, 0);
      lines.forEach((line, li) => {
        page.drawText(line, {
          x: colX + PAD_X,
          y: cy - PAD_Y - BODY - li * (BODY + 1.2),
          size: BODY,
          font,
          color: INK,
        });
      });
    });
    drawTableGrid(page, MARGIN_X, y, contentW, heights, cargoW);
    y -= heights.reduce((a, b) => a + b, 0) + 8;
  }

  page.drawText('Container No.', {
    x: MARGIN_X,
    y,
    size: BODY,
    font: bold,
    color: INK,
  });
  page.drawText('Type', {
    x: MARGIN_X + 130,
    y,
    size: BODY,
    font: bold,
    color: INK,
  });
  page.drawText('Seal No.', {
    x: MARGIN_X + 220,
    y,
    size: BODY,
    font: bold,
    color: INK,
  });
  y -= 11;
  page.drawText(truncateToWidth(font, containerNo, BODY, 120), {
    x: MARGIN_X,
    y,
    size: BODY,
    font,
    color: INK,
  });
  page.drawText(truncateToWidth(font, containerType, BODY, 80), {
    x: MARGIN_X + 130,
    y,
    size: BODY,
    font,
    color: INK,
  });
  page.drawText(truncateToWidth(font, sealNo, BODY, 100), {
    x: MARGIN_X + 220,
    y,
    size: BODY,
    font,
    color: INK,
  });
  y -= 20;

  const legal =
    '"This delivery order is issued subject to the sage arrival of the vessel at the port of discharge and to the terms, conditions, liberties and exception of the relative bill of lading and any caused written or stamped thereon"';
  for (const line of wrapText(font, legal, BODY, contentW * 0.62, 5)) {
    page.drawText(line, { x: MARGIN_X, y, size: BODY, font, color: INK });
    y -= LINE_H;
  }

  const signX = MARGIN_X + contentW * 0.58;
  const forName = companyName
    ? `For ${companyName.toUpperCase()}`
    : data.entityBound
      ? ''
      : 'For KINGFISHER LOGISTIC';
  if (forName) {
    page.drawText(truncateToWidth(bold, forName, BODY, contentW * 0.4), {
      x: signX,
      y: y + LINE_H * 3,
      size: BODY,
      font: bold,
      color: INK,
    });
  }
  page.drawText('As Agents Only', {
    x: signX,
    y: y - 20,
    size: BODY,
    font,
    color: INK,
  });

  const footerY = BORDER + 8;
  const left = `Printed By : ${printedBy || '—'}`;
  const mid = `Printed Date : ${printedDate}`;
  const powered = 'Powered by KingFisher Wings';
  page.drawText(truncateToWidth(font, left, 7, contentW * 0.34), {
    x: MARGIN_X,
    y: footerY,
    size: 7,
    font,
    color: MUTED,
  });
  page.drawText(truncateToWidth(font, mid, 7, contentW * 0.36), {
    x: MARGIN_X + contentW * 0.34,
    y: footerY,
    size: 7,
    font,
    color: MUTED,
  });
  page.drawText(truncateToWidth(font, powered, 7, contentW * 0.3), {
    x: PAGE_W - MARGIN_X - measure(font, powered, 7),
    y: footerY,
    size: 7,
    font,
    color: MUTED,
  });

  const bytes = await pdf.save();
  return new Blob([bytes], { type: 'application/pdf' });
}
