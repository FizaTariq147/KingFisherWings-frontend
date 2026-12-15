import { PDFDocument, StandardFonts, rgb, type PDFFont } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { resolveCommercialPdfLogoUrl } from '../constants/reportBranding.constants';
import { getDeliveryOrderFormatUiLayout } from '../data/deliveryOrderFormatUiLayouts';
import { resolveReportOrgChrome } from './resolveReportOrgChrome';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const FG_DELIVERY_ORDER_FOR_TRUCKER_CODE = 'FG_DELIVERY_ORDER_FOR_TRUCKER';
export const FG_DELIVERY_ORDER_FOR_TRUCKER_RPM_REF_937_CODE =
  'FG_DELIVERY_ORDER_FOR_TRUCKER_RPM_REF_937';

const PAGE_W = 595;
const PAGE_H = 842;
const BORDER = 18;
const MARGIN_X = 32;
const NAVY = rgb(15 / 255, 77 / 255, 150 / 255);
const INK = rgb(0.08, 0.08, 0.08);
const MUTED = rgb(0.28, 0.28, 0.28);
const RULE = rgb(0.15, 0.15, 0.15);
const ELLIPSIS = '...';
const BODY = 7.5;
const META = 8;
const LINE_H = 9.5;
const MAX_LINES = 10;
const LOGO_MAX_H = 40;
const LOGO_MAX_W = 95;
const TITLE_SIZE = 13;
const LABEL_W = 140;

export function isFgDeliveryOrderForTruckerCode(code: string): boolean {
  const needle = code.trim().toUpperCase();
  if (!needle) return false;
  if (needle === FG_DELIVERY_ORDER_FOR_TRUCKER_CODE) return true;
  if (needle === FG_DELIVERY_ORDER_FOR_TRUCKER_RPM_REF_937_CODE) return true;
  return (
    needle.includes('DELIVERY_ORDER') &&
    (needle.includes('TRUCKER') || needle.includes('937'))
  );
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

/**
 * FG Delivery Order For Trucker (rpm_ref_937) — TRUCKER'S WORK ORDER face with
 * shipping meta, Empty Pick Up|Loading Place|Drop Off panels, D.O Terms / Live
 * Load, Description + Remarks. Growing wrap cells. Layout unchanged.
 */
export async function generateFgDeliveryOrderForTruckerPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isFgDeliveryOrderForTruckerCode(code)) return null;

  const layout =
    getDeliveryOrderFormatUiLayout(FG_DELIVERY_ORDER_FOR_TRUCKER_CODE) ||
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
    pickField(
      data,
      demoGrid,
      [/Delivery Order No|DO No|Shipment Ref/i],
      data.shipmentNumber || data.invoiceNo,
    ) || (!data.entityBound ? 'B/EXP/19/0254' : '');
  const doDate =
    pickField(data, demoGrid, [/DO Date|Date/i], data.invoiceDate) ||
    (!data.entityBound ? '23-Jan-19' : '');
  const shippingLine =
    pickField(data, demoGrid, [/Shipping Line|Carrier/i], data.carrier) ||
    (!data.entityBound ? 'CMA CGM' : '');
  const fromPort =
    pickField(
      data,
      demoGrid,
      [/From\/Original Port|Port of Loading|POL/i],
      data.pol || data.portOfLoading,
    ) || (!data.entityBound ? 'CHENNAI (EX MADRAS), INDIA' : '');
  const bookingNo =
    pickField(data, demoGrid, [/SpeedEx Booking|Booking/i], data.shipmentNumber) ||
    (!data.entityBound ? 'B/EXP/19/0254' : '');
  const vessel =
    pickField(data, demoGrid, [/Vessel Name|Vessel/i], data.vesselFlight) ||
    (!data.entityBound ? 'CMA CGM' : '');
  const voyage =
    pickField(data, demoGrid, [/^Voyage/i], '') ||
    (!data.entityBound ? '9887' : '');
  const containerType =
    pickField(data, demoGrid, [/Container Type|Type/i], data.containerType) ||
    (!data.entityBound ? "20' DC" : '');
  const loadingPlace = partyBlock(
    data.shipperLines,
    [
      '4G LOGISTICS INDIA PVT LTD',
      '10 DBS CENTRE NUNGAMBAKKAM HIGH ROAD NUNGAMBAKKAM',
      'CHENNAI TAMILNADU 600084 INDIA',
    ].join('\n'),
    data.entityBound,
  );
  const commodity = safePdfText(data.commodity || '', data.entityBound ? '' : '');
  const remarks = safePdfText(
    data.remarks || '',
    data.entityBound
      ? ''
      : 'Please DO NOT forgot to take METAL SEAL/BULLET SEAL.',
  );
  const liveLoad = !data.entityBound ? 'YES' : '';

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
  y = Math.min(y - (logo.image ? logoDrawH : 22), ry) - 10;

  const title = "TRUCKER'S WORK ORDER";
  page.drawText(title, {
    x: MARGIN_X + (contentW - measure(bold, title, TITLE_SIZE)) / 2,
    y: y - TITLE_SIZE,
    size: TITLE_SIZE,
    font: bold,
    color: INK,
  });
  y -= TITLE_SIZE + 14;

  const halfW = contentW / 2;
  const valueW = halfW - LABEL_W - 6;
  const topRows: Array<[string, string, string, string]> = [
    ['Delivery Order No :', doNo, 'DO Date :', doDate],
    ['Shipping Line :', shippingLine, 'From/Original Port :', fromPort],
  ];
  for (const [l1, v1, l2, v2] of topRows) {
    page.drawText(l1, { x: MARGIN_X, y, size: BODY, font: bold, color: INK });
    wrapText(font, v1, BODY, valueW, 2).forEach((line, li) => {
      page.drawText(line, {
        x: MARGIN_X + LABEL_W,
        y: y - li * LINE_H,
        size: BODY,
        font,
        color: INK,
      });
    });
    page.drawText(l2, {
      x: MARGIN_X + halfW,
      y,
      size: BODY,
      font: bold,
      color: INK,
    });
    wrapText(font, v2, BODY, valueW, 2).forEach((line, li) => {
      page.drawText(line, {
        x: MARGIN_X + halfW + LABEL_W,
        y: y - li * LINE_H,
        size: BODY,
        font,
        color: INK,
      });
    });
    y -= LINE_H + 3;
  }

  const singleRows: Array<[string, string]> = [
    ['Shipping Line Booking #', ''],
    ['SpeedEx Booking #', bookingNo],
    ['Vessel Name :', vessel],
    ['Voyage :', voyage],
    ['Container Type :', containerType],
  ];
  for (const [label, value] of singleRows) {
    page.drawText(label, { x: MARGIN_X, y, size: BODY, font: bold, color: INK });
    if (value) {
      page.drawText(truncateToWidth(font, value, BODY, contentW - LABEL_W - 8), {
        x: MARGIN_X + LABEL_W,
        y,
        size: BODY,
        font,
        color: INK,
      });
    }
    y -= LINE_H + 2;
  }
  y -= 8;

  // Empty Pick Up | Loading Place | Drop Off
  const colW = contentW / 3;
  const panelLabels = ['Empty Pick Up:', 'Loading Place:', 'Drop Off/ Loaded Return:'];
  panelLabels.forEach((label, i) => {
    page.drawText(label, {
      x: MARGIN_X + i * colW,
      y,
      size: BODY,
      font: bold,
      color: INK,
    });
  });
  y -= 11;
  const loadLines = wrapText(font, loadingPlace, BODY, colW - 8, 5);
  loadLines.forEach((line, i) => {
    page.drawText(line, {
      x: MARGIN_X + colW,
      y: y - i * LINE_H,
      size: BODY,
      font,
      color: INK,
    });
  });
  y -= Math.max(loadLines.length, 3) * LINE_H + 10;

  for (const line of wrapText(
    font,
    'Carrier or Cartman to whom this order is assigned will be responsible for any storage and demurrage charges Resulting From their negligence.',
    BODY,
    contentW,
    3,
  )) {
    page.drawText(line, { x: MARGIN_X, y, size: BODY, font, color: INK });
    y -= LINE_H;
  }
  y -= 8;

  page.drawText('Trucking Company:', {
    x: MARGIN_X,
    y,
    size: BODY,
    font: bold,
    color: INK,
  });
  y -= 28;

  page.drawText('D.O Terms:', {
    x: MARGIN_X,
    y,
    size: BODY,
    font: bold,
    color: INK,
  });
  page.drawText('Live Load(YES/NO):', {
    x: MARGIN_X + colW,
    y,
    size: BODY,
    font: bold,
    color: INK,
  });
  page.drawText('First Return Date:', {
    x: MARGIN_X + colW * 2,
    y,
    size: BODY,
    font: bold,
    color: INK,
  });
  y -= 12;
  if (liveLoad) {
    page.drawText(liveLoad, {
      x: MARGIN_X + colW,
      y,
      size: BODY,
      font,
      color: INK,
    });
  }
  page.drawText('Cutoff Date:', {
    x: MARGIN_X + colW * 2,
    y: y - LINE_H,
    size: BODY,
    font: bold,
    color: INK,
  });
  y -= 28;

  page.drawText('Description of Goods:', {
    x: MARGIN_X,
    y,
    size: BODY,
    font: bold,
    color: INK,
  });
  page.drawText('Loading Schedule', {
    x: MARGIN_X + halfW,
    y,
    size: BODY,
    font: bold,
    color: INK,
  });
  y -= 11;
  if (commodity) {
    for (const line of wrapText(font, commodity, BODY, halfW - 8, 4)) {
      page.drawText(line, { x: MARGIN_X, y, size: BODY, font, color: INK });
      y -= LINE_H;
    }
  } else {
    y -= LINE_H * 2;
  }
  y -= 8;

  page.drawText('Remarks:', {
    x: MARGIN_X,
    y,
    size: BODY,
    font: bold,
    color: INK,
  });
  const remLines = wrapText(font, remarks, BODY, contentW - 55, 3);
  remLines.forEach((line, i) => {
    page.drawText(line, {
      x: MARGIN_X + 52,
      y: y - i * LINE_H,
      size: BODY,
      font,
      color: INK,
    });
  });
  y -= Math.max(1, remLines.length) * LINE_H + 12;

  page.drawText('NOTE:*', {
    x: MARGIN_X,
    y,
    size: BODY,
    font: bold,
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
