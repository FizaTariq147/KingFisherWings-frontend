import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { resolveCommercialPdfLogoUrl } from '../constants/reportBranding.constants';
import { getDeliveryOrderFormatUiLayout } from '../data/deliveryOrderFormatUiLayouts';
import { resolveReportOrgChrome } from './resolveReportOrgChrome';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const FG_DELIVERY_ORDER_FORMAT_16_CODE = 'FG_DELIVERY_ORDER_FORMAT_16';
export const FG_DELIVERY_ORDER_FORMAT16_RPM_REF_1306_CODE =
  'FG_DELIVERY_ORDER_FORMAT16_RPM_REF_1306';

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN_X = 28;
const NAVY = rgb(15 / 255, 77 / 255, 150 / 255);
const PANEL = rgb(235 / 255, 240 / 255, 244 / 255);
const INK = rgb(0.08, 0.08, 0.08);
const MUTED = rgb(0.28, 0.28, 0.28);
const RULE = rgb(0.15, 0.15, 0.15);
const ELLIPSIS = '...';
const BODY = 7;
const META = 7.5;
const HDR = 5.8;
const LINE_H = 9;
const MAX_LINES = 10;
const LOGO_MAX_H = 40;
const LOGO_MAX_W = 95;
const TITLE_SIZE = 13;

const DEFAULT_REMARKS =
  'Please confirm the release status of FDA regulated items with your broker prior to distributing the freight. Please check availablity and last free days with the terminal or rail. Pegasus will not be held responsible for any demurrage ot detention charges.';

const DOT_NOTE =
  'It is required that each truck be equipped with DOT Emergency Resposen Guidebook, and the driver has been instructed in its us. This is to certify that the above named materials are property classified, described, packaged, marked and labeled and are in proper condition for transportation according to the applicable regulations of the Department of Transporatation.';

const IMPORTANT =
  'IMPORTANT! This order is not valid until merchandise has been released and is available for delivery. Notify us at once if delivery cannot be delivered as instructed.';

export function isFgDeliveryOrderFormat16Code(code: string): boolean {
  const needle = code.trim().toUpperCase();
  if (!needle) return false;
  if (needle === FG_DELIVERY_ORDER_FORMAT_16_CODE) return true;
  if (needle === FG_DELIVERY_ORDER_FORMAT16_RPM_REF_1306_CODE) return true;
  if (needle.includes('REPORT_FORMAT_16') || needle.includes('FORMAT16_HOUSE')) return false;
  if (needle.includes('DELIVERY_ORDER') && needle.includes('FORMAT_16')) return true;
  if (needle.includes('DELIVERY_ORDER') && needle.includes('FORMAT16')) return true;
  return needle.includes('DELIVERY_ORDER') && needle.includes('1306');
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
      if (v && v !== '—') return v;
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

function drawCell(
  page: PDFPage,
  font: PDFFont,
  bold: PDFFont,
  x: number,
  top: number,
  w: number,
  h: number,
  label: string,
  value: string,
) {
  page.drawRectangle({
    x,
    y: top - h,
    width: w,
    height: h,
    borderColor: RULE,
    borderWidth: 0.55,
  });
  page.drawRectangle({
    x,
    y: top - 12,
    width: w,
    height: 12,
    color: PANEL,
  });
  page.drawText(truncateToWidth(bold, label, HDR, w - 6), {
    x: x + 3,
    y: top - 9,
    size: HDR,
    font: bold,
    color: INK,
  });
  const lines = wrapText(font, value, BODY, w - 6, Math.max(1, Math.floor((h - 16) / LINE_H)));
  lines.forEach((line, i) => {
    page.drawText(line, {
      x: x + 3,
      y: top - 22 - i * LINE_H,
      size: BODY,
      font,
      color: INK,
    });
  });
}

/**
 * FG Delivery Order Format-16 (rpm_ref_1306) — Delivery Note face with org
 * letterhead, recipient + Date/Ref, carrier/vessel/ports grid, FOR DELIVERY TO /
 * Special Instruction / Remarks, DOT note, BILL TO PARTY. Growing wrap. Layout unchanged.
 */
export async function generateFgDeliveryOrderFormat16Pdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isFgDeliveryOrderFormat16Code(code)) return null;

  const layout =
    getDeliveryOrderFormatUiLayout(FG_DELIVERY_ORDER_FORMAT_16_CODE) ||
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

  const recipient = partyBlock(
    data.shipperLines?.length
      ? data.shipperLines
      : data.billToName
        ? [data.billToName, data.billToAddress || ''].filter(Boolean)
        : demo?.partyLeft?.lines,
    [
      '4G LOGISTICS INDIA PVT LTD',
      '10 DBS CENTRE',
      'NUNGAMBAKKAM HIGH ROAD NUNGAMBAKKAM CHENNAI',
      'TAMILNADU',
      'INDIA600084',
    ].join('\n'),
    data.entityBound,
  );

  const noteDate =
    pickField(data, demoGrid, [/^Date$/i], data.invoiceDate) ||
    (!data.entityBound ? '23-JAN-19' : '');
  const ourRef =
    pickField(
      data,
      demoGrid,
      [/Our Ref|Broker ref|Shipment Ref/i],
      data.shipmentNumber || data.invoiceNo,
    ) || (!data.entityBound ? 'B/EXP/19/0254' : '');
  const carrier =
    pickField(data, demoGrid, [/^Carrier$/i], data.carrier) ||
    (!data.entityBound ? 'CMA CGM' : '');
  const vessel =
    pickField(data, demoGrid, [/Vessel/i], data.vesselFlight) ||
    (!data.entityBound ? 'EVERGREEN MARINE' : '');
  const voyage =
    pickField(data, demoGrid, [/Voyage|Flight/i], '') ||
    (!data.entityBound ? '9887' : '');
  // If vesselFlight has " / ", split voyage
  let vesselName = vessel;
  let voyageNo = voyage;
  if (vessel.includes('/')) {
    const parts = vessel.split('/').map((p) => p.trim());
    vesselName = parts[0] || vessel;
    if (!voyageNo) voyageNo = parts[1] || '';
  }
  const fromPort =
    pickField(
      data,
      demoGrid,
      [/FROM PORT|Port of Loading|Origin|POL/i],
      data.pol || data.portOfLoading || data.placeOfReceipt,
    ) || (!data.entityBound ? 'CHENNAI (EX MADRAS), INDIA' : '');
  const blAwb =
    pickField(data, demoGrid, [/B\/L|AWB|MBL|MAWB/i], data.mawbNo) ||
    (!data.entityBound ? 'MBLCOPY87667888' : '');
  const arrivalDate =
    pickField(data, demoGrid, [/ARRIVAL DATE|ETA/i], data.eta) ||
    (!data.entityBound ? '07-FEB-19' : '');
  const freeTimeExp = pickField(data, demoGrid, [/FREE TIME/i], '') || '';
  const localDelivery = pickField(data, demoGrid, [/LOCAL DELIVERY|TRANSFER/i], '') || '';
  const itNumber = pickField(data, demoGrid, [/I\.T Number|IT Number/i], '') || '';
  const hawb =
    pickField(data, demoGrid, [/HAWB|HBL/i], data.hawbNo || data.hblNo) ||
    (!data.entityBound ? 'PLMAAJEA00081' : '');
  const entryNo = pickField(data, demoGrid, [/ENTRY NO/i], '') || '';
  const custRef = pickField(data, demoGrid, [/CUST REF/i], '') || '';
  const deliveryTo = partyBlock(
    data.consigneeLines || data.notifyLines,
    '',
    data.entityBound,
  );
  const route = pickField(data, demoGrid, [/^ROUTE$/i], '') || '';
  const specialInstruction =
    pickField(data, demoGrid, [/Special Instruction/i], '') || '';
  const remarks = safePdfText(
    data.remarks || '',
    data.entityBound ? '' : DEFAULT_REMARKS,
  );
  const billTo = partyBlock(
    data.consigneeLines?.length
      ? data.consigneeLines
      : data.billToName
        ? [data.billToName].filter(Boolean)
        : undefined,
    !data.entityBound ? 'PREPAID' : '',
    data.entityBound,
  );

  const printedBy = safePdfText(data.printedBy || '', '');
  const printedDate = safePdfText(
    data.printedDate ||
      new Date().toLocaleString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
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
  const page = pdf.addPage([PAGE_W, PAGE_H]);
  let y = PAGE_H - 22;

  // Letterhead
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

  const title = 'Delivery Note';
  page.drawText(title, {
    x: MARGIN_X + (contentW - measure(bold, title, TITLE_SIZE)) / 2,
    y: y - TITLE_SIZE,
    size: TITLE_SIZE,
    font: bold,
    color: INK,
  });
  y -= TITLE_SIZE + 10;

  // Recipient | Date / Our Ref
  const leftW = contentW * 0.55;
  const rightW = contentW - leftW;
  const recipLines = wrapText(font, recipient, BODY, leftW - 8, 5);
  const headerH = Math.max(48, recipLines.length * LINE_H + 8);
  page.drawRectangle({
    x: MARGIN_X,
    y: y - headerH,
    width: leftW,
    height: headerH,
    borderColor: RULE,
    borderWidth: 0.55,
  });
  page.drawRectangle({
    x: MARGIN_X + leftW,
    y: y - headerH,
    width: rightW,
    height: headerH,
    borderColor: RULE,
    borderWidth: 0.55,
  });
  recipLines.forEach((line, i) => {
    page.drawText(line, {
      x: MARGIN_X + 4,
      y: y - 12 - i * LINE_H,
      size: BODY,
      font,
      color: INK,
    });
  });
  page.drawText('Date', {
    x: MARGIN_X + leftW + 4,
    y: y - 10,
    size: HDR,
    font: bold,
    color: INK,
  });
  page.drawText('Our Ref No. / Broker ref no.', {
    x: MARGIN_X + leftW + rightW * 0.35,
    y: y - 10,
    size: HDR,
    font: bold,
    color: INK,
  });
  page.drawText(truncateToWidth(font, noteDate, BODY, rightW * 0.3), {
    x: MARGIN_X + leftW + 4,
    y: y - 24,
    size: BODY,
    font,
    color: INK,
  });
  page.drawText(truncateToWidth(font, ourRef, BODY, rightW * 0.6), {
    x: MARGIN_X + leftW + rightW * 0.35,
    y: y - 24,
    size: BODY,
    font,
    color: INK,
  });
  y -= headerH + 6;

  // Row 1: CARRIER | VESSEL | VOYAGE | FROM PORT
  const row1H = 36;
  const c1 = contentW * 0.22;
  const c2 = contentW * 0.28;
  const c3 = contentW * 0.2;
  const c4 = contentW - c1 - c2 - c3;
  drawCell(page, font, bold, MARGIN_X, y, c1, row1H, 'CARRIER', carrier);
  drawCell(page, font, bold, MARGIN_X + c1, y, c2, row1H, 'VESSEL NAME', vesselName);
  drawCell(
    page,
    font,
    bold,
    MARGIN_X + c1 + c2,
    y,
    c3,
    row1H,
    'FLIGHT/VOYAGE #',
    voyageNo,
  );
  drawCell(
    page,
    font,
    bold,
    MARGIN_X + c1 + c2 + c3,
    y,
    c4,
    row1H,
    'FROM PORT OF /ORIGIN PORT OF AIRPORT',
    fromPort,
  );
  y -= row1H;

  // Row 2
  const row2H = 36;
  drawCell(page, font, bold, MARGIN_X, y, c1, row2H, 'B/L or AWB No.', blAwb);
  drawCell(page, font, bold, MARGIN_X + c1, y, c2, row2H, 'ARRIVAL DATE', arrivalDate);
  drawCell(
    page,
    font,
    bold,
    MARGIN_X + c1 + c2,
    y,
    c3,
    row2H,
    'FREE TIME EXP',
    freeTimeExp,
  );
  drawCell(
    page,
    font,
    bold,
    MARGIN_X + c1 + c2 + c3,
    y,
    c4,
    row2H,
    'LOCAL DELIVERY OR TRANSFER BY(DELIVERY',
    localDelivery,
  );
  y -= row2H;

  // Row 3
  const row3H = 36;
  const q = contentW / 4;
  drawCell(page, font, bold, MARGIN_X, y, q, row3H, 'I.T Number', itNumber);
  drawCell(page, font, bold, MARGIN_X + q, y, q, row3H, 'HAWB No.', hawb);
  drawCell(page, font, bold, MARGIN_X + q * 2, y, q, row3H, 'ENTRY NO.', entryNo);
  drawCell(page, font, bold, MARGIN_X + q * 3, y, q, row3H, 'CUST REF NO.', custRef);
  y -= row3H + 4;

  // FOR DELIVERY TO | ROUTE
  const delH = 48;
  const delW = contentW * 0.62;
  page.drawRectangle({
    x: MARGIN_X,
    y: y - delH,
    width: delW,
    height: delH,
    borderColor: RULE,
    borderWidth: 0.55,
  });
  page.drawRectangle({
    x: MARGIN_X + delW,
    y: y - delH,
    width: contentW - delW,
    height: delH,
    borderColor: RULE,
    borderWidth: 0.55,
  });
  page.drawText('FOR DELIVERY TO', {
    x: MARGIN_X + 4,
    y: y - 10,
    size: HDR,
    font: bold,
    color: INK,
  });
  page.drawText('ROUTE', {
    x: MARGIN_X + delW + 4,
    y: y - 10,
    size: HDR,
    font: bold,
    color: INK,
  });
  wrapText(font, deliveryTo, BODY, delW - 8, 3).forEach((line, i) => {
    page.drawText(line, {
      x: MARGIN_X + 4,
      y: y - 22 - i * LINE_H,
      size: BODY,
      font,
      color: INK,
    });
  });
  wrapText(font, route, BODY, contentW - delW - 8, 3).forEach((line, i) => {
    page.drawText(line, {
      x: MARGIN_X + delW + 4,
      y: y - 22 - i * LINE_H,
      size: BODY,
      font,
      color: INK,
    });
  });
  y -= delH + 4;

  // Special Instruction | Remarks
  const remH = 72;
  const specW = contentW * 0.42;
  page.drawRectangle({
    x: MARGIN_X,
    y: y - remH,
    width: specW,
    height: remH,
    borderColor: RULE,
    borderWidth: 0.55,
  });
  page.drawRectangle({
    x: MARGIN_X + specW,
    y: y - remH,
    width: contentW - specW,
    height: remH,
    borderColor: RULE,
    borderWidth: 0.55,
  });
  page.drawText('Special Instruction', {
    x: MARGIN_X + 4,
    y: y - 10,
    size: HDR,
    font: bold,
    color: INK,
  });
  page.drawText('Remarks', {
    x: MARGIN_X + specW + 4,
    y: y - 10,
    size: HDR,
    font: bold,
    color: INK,
  });
  wrapText(font, specialInstruction, BODY, specW - 8, 5).forEach((line, i) => {
    page.drawText(line, {
      x: MARGIN_X + 4,
      y: y - 22 - i * LINE_H,
      size: BODY,
      font,
      color: INK,
    });
  });
  wrapText(font, remarks, BODY, contentW - specW - 8, 6).forEach((line, i) => {
    page.drawText(line, {
      x: MARGIN_X + specW + 4,
      y: y - 22 - i * LINE_H,
      size: BODY,
      font,
      color: INK,
    });
  });
  y -= remH + 10;

  for (const line of wrapText(font, DOT_NOTE, BODY, contentW, 5)) {
    page.drawText(line, { x: MARGIN_X, y, size: BODY, font, color: INK });
    y -= LINE_H;
  }
  y -= 14;

  page.drawText('BILL TO PARTY', {
    x: MARGIN_X + (contentW - measure(bold, 'BILL TO PARTY', META)) / 2,
    y,
    size: META,
    font: bold,
    color: INK,
  });
  y -= 12;
  for (const line of wrapText(font, billTo || (!data.entityBound ? 'PREPAID' : ''), BODY, contentW * 0.5, 3)) {
    page.drawText(line, {
      x: MARGIN_X + (contentW - measure(font, line, BODY)) / 2,
      y,
      size: BODY,
      font,
      color: INK,
    });
    y -= LINE_H;
  }
  y -= 12;

  for (const line of wrapText(font, IMPORTANT, BODY, contentW, 3)) {
    page.drawText(line, { x: MARGIN_X, y, size: BODY, font: bold, color: INK });
    y -= LINE_H;
  }
  y -= 6;
  const noteAgent = companyName
    ? `NOTE :${companyName} is an agent only, and has no beneficial title in property.`
    : data.entityBound
      ? ''
      : 'NOTE :KingFisher Logistic is an agent only, and has no beneficial title in property.';
  if (noteAgent) {
    for (const line of wrapText(font, noteAgent, BODY, contentW, 2)) {
      page.drawText(line, { x: MARGIN_X, y, size: BODY, font, color: INK });
      y -= LINE_H;
    }
  }

  const footerY = 18;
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
