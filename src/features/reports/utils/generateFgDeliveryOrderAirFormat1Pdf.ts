import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { resolveCommercialPdfLogoUrl } from '../constants/reportBranding.constants';
import { getDeliveryOrderFormatUiLayout } from '../data/deliveryOrderFormatUiLayouts';
import { resolveReportOrgChrome } from './resolveReportOrgChrome';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const FG_DELIVERY_ORDER_AIR_FORMAT_1_CODE = 'FG_DELIVERY_ORDER_AIR_FORMAT_1';
export const FG_DELIVERY_ORDER_AIR_FORMAT1_RPM_REF_1179_CODE =
  'FG_DELIVERY_ORDER_AIR_FORMAT1_RPM_REF_1179';

const PAGE_W = 595;
const PAGE_H = 842;
const BORDER = 18;
const MARGIN_X = 36;
const NAVY = rgb(15 / 255, 77 / 255, 150 / 255);
const PANEL = rgb(235 / 255, 240 / 255, 244 / 255);
const INK = rgb(0.08, 0.08, 0.08);
const MUTED = rgb(0.28, 0.28, 0.28);
const RULE = rgb(0.15, 0.15, 0.15);
const ELLIPSIS = '...';
const BODY = 8;
const META = 8.5;
const HDR = 7;
const LINE_H = 10;
const PAD_X = 3;
const PAD_Y = 4;
const MAX_LINES = 12;
const LOGO_MAX_H = 42;
const LOGO_MAX_W = 100;
const TITLE_SIZE = 14;
const LABEL_W = 110;

const CARGO_HEADERS = ['MARKS & NOS', 'DESCRIPTION OF GOODS', 'WT/MEAS'] as const;
const CARGO_SHARES = [0.22, 0.52, 0.26] as const;

export function isFgDeliveryOrderAirFormat1Code(code: string): boolean {
  const needle = code.trim().toUpperCase();
  if (!needle) return false;
  if (needle === FG_DELIVERY_ORDER_AIR_FORMAT_1_CODE) return true;
  if (needle === FG_DELIVERY_ORDER_AIR_FORMAT1_RPM_REF_1179_CODE) return true;
  if (needle.includes('AIR_FORMAT_2') || needle.includes('AIR_FORMAT2') || needle.includes('1471')) {
    return false;
  }
  if (needle.includes('DELIVERY_ORDER') && needle.includes('AIR') && needle.includes('FORMAT_1')) {
    return true;
  }
  return needle.includes('DELIVERY_ORDER') && needle.includes('AIR') && needle.includes('1179');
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
 * FG Delivery Order Air Format-1 (rpm_ref_1179) — org letterhead, DELIVERY ORDER,
 * TO THE MANAGER + D/O No, MBL/HBL/Vessel/Discharge/Remarks, 3-col cargo with
 * growing wrap, release party, Thanking you / As Agent. Layout unchanged.
 */
export async function generateFgDeliveryOrderAirFormat1Pdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isFgDeliveryOrderAirFormat1Code(code)) return null;

  const layout =
    getDeliveryOrderFormatUiLayout(FG_DELIVERY_ORDER_AIR_FORMAT_1_CODE) ||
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
    pickField(data, demoGrid, [/D\/O No|DO No|Delivery Order No/i], data.invoiceNo) ||
    (!data.entityBound ? '/' : '');
  const mbl =
    pickField(data, demoGrid, [/MBL|MAWB/i], data.mawbNo) ||
    (!data.entityBound ? 'MBLCOPY87667888 / 28-JAN-19' : '');
  const hbl =
    pickField(data, demoGrid, [/HBL|HAWB/i], data.hblNo || data.hawbNo) ||
    (!data.entityBound ? 'PLMAAJEA00081 / 28-JAN-19' : '');
  const vessel =
    pickField(
      data,
      demoGrid,
      [/Vessel|Flight|Voyage/i],
      data.vesselFlight,
    ) || (!data.entityBound ? 'EVERGREEN MARINE / 9887' : '');
  const discharge =
    pickField(
      data,
      demoGrid,
      [/Discharge|Destination|POD/i],
      data.pod || data.portOfDischarge || data.placeOfDelivery,
    ) || (!data.entityBound ? 'JEBEL ALI, UNITED ARAB EMIRATES' : '');
  const remarks =
    pickField(data, demoGrid, [/^Remarks$/i], data.remarks) ||
    (!data.entityBound ? 'PREPAID' : '');

  const marks = safePdfText(data.marks || '', data.entityBound ? '' : 'NIL MARKS');
  const commodity = safePdfText(
    data.commodity || '',
    data.entityBound
      ? ''
      : "STC: VALVE MATERIALS FOR MACHINERY PARTS FREIGHT PREPAID ALL DESTINATION CHARGES ARE CONSIGNEE'S ACCOUNT",
  );
  const packages = safePdfText(
    data.pieces || '',
    data.entityBound ? '' : '125 PACKAGES',
  );
  const gross = safePdfText(data.grossWeight || '', data.entityBound ? '' : '18,000.000');
  const wtMeas = [packages, gross ? `GROSS WEIGHT\n${gross}` : ''].filter(Boolean).join('\n');

  const releaseTo = partyBlock(
    data.shipperLines?.length
      ? data.shipperLines
      : data.billToName
        ? [data.billToName, data.billToAddress || ''].filter(Boolean)
        : data.notifyLines,
    '4G LOGISTICS INDIA PVT LTD',
    data.entityBound,
  );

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

  // Outer border box (same chrome family as Air Jasper DO)
  page.drawRectangle({
    x: BORDER,
    y: BORDER,
    width: PAGE_W - BORDER * 2,
    height: PAGE_H - BORDER * 2,
    borderColor: RULE,
    borderWidth: 1,
  });

  let y = PAGE_H - BORDER - 10;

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
  const companyMaxW = Math.min(270, contentW * 0.52);
  const rightEdge = PAGE_W - MARGIN_X;
  let ry = y - 2;
  if (companyName) {
    const nameLines = wrapText(bold, companyName.toUpperCase(), 11, companyMaxW, 2);
    nameLines.forEach((line, i) => {
      page.drawText(line, {
        x: rightEdge - measure(bold, line, 11),
        y: ry - 11 - i * 12,
        size: 11,
        font: bold,
        color: NAVY,
      });
    });
    ry -= nameLines.length * 12 + 2;
  }
  for (const raw of [companyAddress, companyPhone, companyEmail, companyWeb].filter(Boolean)) {
    for (const line of wrapText(font, raw, 7, companyMaxW, 3)) {
      page.drawText(line, {
        x: rightEdge - measure(font, line, 7),
        y: ry - 7,
        size: 7,
        font,
        color: MUTED,
      });
      ry -= 9;
    }
  }
  y = Math.min(y - (logo.image ? logoDrawH : 24), ry) - 12;

  const title = 'DELIVERY ORDER';
  page.drawText(title, {
    x: MARGIN_X + (contentW - measure(bold, title, TITLE_SIZE)) / 2,
    y: y - TITLE_SIZE,
    size: TITLE_SIZE,
    font: bold,
    color: INK,
  });
  y -= TITLE_SIZE + 14;

  page.drawText('TO THE MANAGER', {
    x: MARGIN_X,
    y,
    size: META,
    font: bold,
    color: INK,
  });
  const doLabel = `D/O No : ${doNo}`;
  page.drawText(doLabel, {
    x: PAGE_W - MARGIN_X - measure(font, doLabel, META),
    y,
    size: META,
    font,
    color: INK,
  });
  y -= 22;

  const metaRows: Array<[string, string]> = [
    ['MBL No.', mbl],
    ['HBL No.', hbl],
    ['Vessel /Voyage', vessel],
    ['Discharge', discharge],
    ['Remarks', remarks],
  ];
  const valueW = contentW - LABEL_W - 8;
  for (const [label, value] of metaRows) {
    page.drawText(`${label} :`, {
      x: MARGIN_X,
      y,
      size: BODY,
      font: bold,
      color: INK,
    });
    const lines = wrapText(font, value, BODY, valueW, 3);
    lines.forEach((line, li) => {
      page.drawText(line, {
        x: MARGIN_X + LABEL_W,
        y: y - li * LINE_H,
        size: BODY,
        font,
        color: INK,
      });
    });
    y -= Math.max(1, lines.length) * LINE_H + 2;
  }
  y -= 8;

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
      page.drawText(truncateToWidth(bold, label, HDR, w - PAD_X * 2), {
        x: x + PAD_X,
        y: y - 11,
        size: HDR,
        font: bold,
        color: INK,
      });
      x += w;
    });
  }

  const cells = [marks, commodity, wtMeas];
  const wrapped = cells.map((cell, i) =>
    wrapText(font, cell, BODY, cargoW[i]! - PAD_X * 2, 8),
  );
  const rowH = PAD_Y * 2 + Math.max(1, ...wrapped.map((l) => l.length || 1)) * (BODY + 1.5);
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
          y: cy - PAD_Y - BODY - li * (BODY + 1.5),
          size: BODY,
          font,
          color: INK,
        });
      });
    });
    drawTableGrid(page, MARGIN_X, y, contentW, heights, cargoW);
    y -= heights.reduce((a, b) => a + b, 0) + 14;
  }

  page.drawText('Please release above – mentioned cargo to:', {
    x: MARGIN_X,
    y,
    size: BODY,
    font,
    color: INK,
  });
  y -= 12;
  for (const line of wrapText(font, releaseTo, BODY, contentW, 4)) {
    page.drawText(line, {
      x: MARGIN_X,
      y,
      size: BODY,
      font: bold,
      color: INK,
    });
    y -= LINE_H;
  }
  y -= 28;

  page.drawText('Thanking you', {
    x: MARGIN_X,
    y,
    size: BODY,
    font,
    color: INK,
  });
  y -= 18;
  const forName = companyName
    ? `FOR ${companyName.toUpperCase()}`
    : data.entityBound
      ? ''
      : 'FOR KINGFISHER LOGISTIC';
  if (forName) {
    page.drawText(truncateToWidth(bold, forName, BODY, contentW * 0.6), {
      x: MARGIN_X,
      y,
      size: BODY,
      font: bold,
      color: INK,
    });
  }
  y -= 36;
  page.drawText('As Agent', {
    x: MARGIN_X,
    y,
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
