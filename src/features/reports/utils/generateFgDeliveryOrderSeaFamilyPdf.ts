import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { resolveCommercialPdfLogoUrl } from '../constants/reportBranding.constants';
import { getDeliveryOrderFormatUiLayout } from '../data/deliveryOrderFormatUiLayouts';
import { resolveReportOrgChrome } from './resolveReportOrgChrome';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const FG_DELIVERY_ORDER_SEA_FORMAT_1_CODE = 'FG_DELIVERY_ORDER_SEA_FORMAT_1';
export const FG_DELIVERY_ORDER_SEA_FORMAT1_RPM_REF_538_CODE =
  'FG_DELIVERY_ORDER_SEA_FORMAT1_RPM_REF_538';

export const FG_DELIVERY_ORDER_SEA_FORMAT_3_CODE = 'FG_DELIVERY_ORDER_SEA_FORMAT_3';
export const FG_DELIVERY_ORDER_SEA_FORMAT3_RPM_REF_560_CODE =
  'FG_DELIVERY_ORDER_SEA_FORMAT3_RPM_REF_560';

export const FG_DELIVERY_ORDER_SEA_FORMAT_5_CODE = 'FG_DELIVERY_ORDER_SEA_FORMAT_5';
export const FG_DELIVERY_ORDER_SEA_FORMAT5_RPM_REF_628_CODE =
  'FG_DELIVERY_ORDER_SEA_FORMAT5_RPM_REF_628';

export const FG_DELIVERY_ORDER_SEA_FORMAT_6_CODE = 'FG_DELIVERY_ORDER_SEA_FORMAT_6';
export const FG_DELIVERY_ORDER_SEA_FORMAT6_RPM_REF_668_CODE =
  'FG_DELIVERY_ORDER_SEA_FORMAT6_RPM_REF_668';

export const FG_DELIVERY_ORDER_SEA_FORMAT_7_CODE = 'FG_DELIVERY_ORDER_SEA_FORMAT_7';
export const FG_DELIVERY_ORDER_SEA_FORMAT7_RPM_REF_755_CODE =
  'FG_DELIVERY_ORDER_SEA_FORMAT7_RPM_REF_755';

export const FG_DELIVERY_ORDER_SEA_FORMAT_10_CODE = 'FG_DELIVERY_ORDER_SEA_FORMAT_10';
export const FG_DELIVERY_ORDER_SEA_FORMAT10_RPM_REF_1395_CODE =
  'FG_DELIVERY_ORDER_SEA_FORMAT10_RPM_REF_1395';

type SeaDoVariant = 'format1' | 'format3' | 'format5' | 'format6' | 'format7';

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
const HDR = 5.5;
const LINE_H = 9;
const PAD_X = 2;
const PAD_Y = 3;
const MAX_LINES = 14;
const LOGO_MAX_H = 42;
const LOGO_MAX_W = 100;
const TITLE_SIZE = 14;
const LABEL_W = 98;
const COL_GAP = 8;

const TERMS_FORMAT1 = [
  'Kindly Collect all Dues before giving delivery of the Cargo/Container.',
  'Discrepancy/ Damages if any should be notified before taking delivery of Cargo/Container.',
  'Delivery Order is Valid as per Master Carriers Delivery Order Validity.',
] as const;

const DEAR_SIR = [
  'With reference to the above shipment, we request you to Deliver the cargo to against collection of your necessary charges.',
  'The Original Master B/L is already surrendered at the Port of Loading. Enclosed please find the copy of HBL duly endorsed by us for your reference.',
] as const;

const FORMAT7_LEGAL =
  '"This delivery order is issued subject to the sage arrival of the vessel at the port of discharge and to the terms, conditions, liberties and exception of the relative bill of lading and any caused written or stamped thereon"';

function normalizeSeaDoCode(code: string): string {
  return code.trim().toUpperCase();
}

function isExcludedSeaDeliveryOrderCode(needle: string): boolean {
  if (!needle.includes('DELIVERY_ORDER')) return true;
  if (needle.includes('REPORT_FORMAT')) return true;
  if (needle.includes('E_DELIVERY') || needle.includes('E-DELIVERY')) return true;
  if (needle.includes('DELIVERY_ORDER') && needle.includes('AIR') && !needle.includes('SEA')) {
    return true;
  }
  if (needle.includes('ABU') && needle.includes('DHABI')) return true;
  if (needle.includes('TRUCKER')) return true;
  return false;
}

function isSeaDeliveryOrderFamily(needle: string): boolean {
  if (isExcludedSeaDeliveryOrderCode(needle)) return false;
  return needle.includes('SEA') || /\b(538|560|628|668|755|1395)\b/.test(needle);
}

export function isFgDeliveryOrderSeaFormat10Code(code: string): boolean {
  const needle = normalizeSeaDoCode(code);
  if (!isSeaDeliveryOrderFamily(needle)) return false;
  if (needle === FG_DELIVERY_ORDER_SEA_FORMAT_10_CODE) return true;
  if (needle === FG_DELIVERY_ORDER_SEA_FORMAT10_RPM_REF_1395_CODE) return true;
  if (needle.includes('SEA_FORMAT_10') || needle.includes('SEA_FORMAT10')) return true;
  if (needle.includes('FORMAT_10') && needle.includes('SEA') && needle.includes('DELIVERY')) {
    return true;
  }
  return needle.includes('DELIVERY_ORDER') && needle.includes('SEA') && needle.includes('1395');
}

export function isFgDeliveryOrderSeaFormat1Code(code: string): boolean {
  const needle = normalizeSeaDoCode(code);
  if (!isSeaDeliveryOrderFamily(needle)) return false;
  if (isFgDeliveryOrderSeaFormat10Code(code)) return false;
  if (needle === FG_DELIVERY_ORDER_SEA_FORMAT_1_CODE) return true;
  if (needle === FG_DELIVERY_ORDER_SEA_FORMAT1_RPM_REF_538_CODE) return true;
  if (needle.includes('SEA_FORMAT_10') || needle.includes('SEA_FORMAT10')) return false;
  if (/SEA_FORMAT_1[^0-9_]|SEA_FORMAT_1$/.test(needle)) return true;
  if (needle.includes('FORMAT1_RPM_REF_538')) return true;
  return needle.includes('DELIVERY_ORDER') && needle.includes('SEA') && needle.includes('538');
}

export function isFgDeliveryOrderSeaFormat3Code(code: string): boolean {
  const needle = normalizeSeaDoCode(code);
  if (!isSeaDeliveryOrderFamily(needle)) return false;
  if (isFgDeliveryOrderSeaFormat10Code(code)) return false;
  if (needle === FG_DELIVERY_ORDER_SEA_FORMAT_3_CODE) return true;
  if (needle === FG_DELIVERY_ORDER_SEA_FORMAT3_RPM_REF_560_CODE) return true;
  if (/SEA_FORMAT_3[^0-9_]|SEA_FORMAT_3$/.test(needle)) return true;
  if (needle.includes('FORMAT3_RPM_REF_560')) return true;
  return needle.includes('DELIVERY_ORDER') && needle.includes('SEA') && needle.includes('560');
}

export function isFgDeliveryOrderSeaFormat5Code(code: string): boolean {
  const needle = normalizeSeaDoCode(code);
  if (!isSeaDeliveryOrderFamily(needle)) return false;
  if (needle === FG_DELIVERY_ORDER_SEA_FORMAT_5_CODE) return true;
  if (needle === FG_DELIVERY_ORDER_SEA_FORMAT5_RPM_REF_628_CODE) return true;
  if (/SEA_FORMAT_5[^0-9_]|SEA_FORMAT_5$/.test(needle)) return true;
  if (needle.includes('FORMAT5_RPM_REF_628')) return true;
  return needle.includes('DELIVERY_ORDER') && needle.includes('SEA') && needle.includes('628');
}

export function isFgDeliveryOrderSeaFormat6Code(code: string): boolean {
  const needle = normalizeSeaDoCode(code);
  if (!isSeaDeliveryOrderFamily(needle)) return false;
  if (needle === FG_DELIVERY_ORDER_SEA_FORMAT_6_CODE) return true;
  if (needle === FG_DELIVERY_ORDER_SEA_FORMAT6_RPM_REF_668_CODE) return true;
  if (/SEA_FORMAT_6[^0-9_]|SEA_FORMAT_6$/.test(needle)) return true;
  if (needle.includes('FORMAT6_RPM_REF_668')) return true;
  return needle.includes('DELIVERY_ORDER') && needle.includes('SEA') && needle.includes('668');
}

export function isFgDeliveryOrderSeaFormat7Code(code: string): boolean {
  const needle = normalizeSeaDoCode(code);
  if (!isSeaDeliveryOrderFamily(needle)) return false;
  if (needle === FG_DELIVERY_ORDER_SEA_FORMAT_7_CODE) return true;
  if (needle === FG_DELIVERY_ORDER_SEA_FORMAT7_RPM_REF_755_CODE) return true;
  if (/SEA_FORMAT_7[^0-9_]|SEA_FORMAT_7$/.test(needle)) return true;
  if (needle.includes('FORMAT7_RPM_REF_755')) return true;
  return needle.includes('DELIVERY_ORDER') && needle.includes('SEA') && needle.includes('755');
}

function resolveSeaDoVariant(code: string): SeaDoVariant | null {
  if (isFgDeliveryOrderSeaFormat10Code(code) || isFgDeliveryOrderSeaFormat3Code(code)) {
    return 'format3';
  }
  if (isFgDeliveryOrderSeaFormat1Code(code)) return 'format1';
  if (isFgDeliveryOrderSeaFormat5Code(code)) return 'format5';
  if (isFgDeliveryOrderSeaFormat6Code(code)) return 'format6';
  if (isFgDeliveryOrderSeaFormat7Code(code)) return 'format7';
  return null;
}

function layoutCodeForVariant(variant: SeaDoVariant): string {
  switch (variant) {
    case 'format1':
      return FG_DELIVERY_ORDER_SEA_FORMAT_1_CODE;
    case 'format3':
      return FG_DELIVERY_ORDER_SEA_FORMAT_3_CODE;
    case 'format5':
      return FG_DELIVERY_ORDER_SEA_FORMAT_5_CODE;
    case 'format6':
      return FG_DELIVERY_ORDER_SEA_FORMAT_6_CODE;
    case 'format7':
      return FG_DELIVERY_ORDER_SEA_FORMAT_7_CODE;
  }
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

type OrgChrome = {
  companyName: string;
  companyAddress: string;
  companyPhone: string;
  companyEmail: string;
  companyWeb: string;
  logoUrl: string;
};

async function resolveOrg(
  data: InvoiceFormatPdfData,
  options: { logoUrl?: string },
): Promise<OrgChrome> {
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
  return { companyName, companyAddress, companyPhone, companyEmail, companyWeb, logoUrl };
}

function drawLetterhead(
  page: PDFPage,
  yStart: number,
  org: OrgChrome,
  font: PDFFont,
  bold: PDFFont,
  logo: Awaited<ReturnType<typeof embedOrganizationPdfLogo>>,
): number {
  const contentW = PAGE_W - MARGIN_X * 2;
  let y = yStart;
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
  if (org.companyName) {
    const nameLines = wrapText(bold, org.companyName.toUpperCase(), 11, companyMaxW, 2);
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
  for (const raw of [org.companyAddress, org.companyPhone, org.companyEmail, org.companyWeb].filter(
    Boolean,
  )) {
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
  return Math.min(y - (logo.image ? logoDrawH : 24), ry) - 10;
}

function drawTitle(page: PDFPage, y: number, font: PDFFont): number {
  const contentW = PAGE_W - MARGIN_X * 2;
  const title = 'DELIVERY ORDER';
  page.drawText(title, {
    x: MARGIN_X + (contentW - measure(font, title, TITLE_SIZE)) / 2,
    y: y - TITLE_SIZE,
    size: TITLE_SIZE,
    font,
    color: INK,
  });
  return y - TITLE_SIZE - 10;
}

function drawPrintedFooter(
  page: PDFPage,
  font: PDFFont,
  printedBy: string,
  printedDate: string,
) {
  const contentW = PAGE_W - MARGIN_X * 2;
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
}

type MetaRow = [string, string];

function drawMetaGrid(
  page: PDFPage,
  yStart: number,
  rows: Array<{ left: MetaRow; right: MetaRow }>,
  font: PDFFont,
  bold: PDFFont,
): number {
  const contentW = PAGE_W - MARGIN_X * 2;
  const halfW = (contentW - COL_GAP) / 2;
  const valueW = halfW - LABEL_W - 4;
  let y = yStart;
  for (let i = 0; i < rows.length; i++) {
    const { left, right } = rows[i]!;
    const leftMax = left[0] === 'Consignee' || left[0] === 'Deliver To' ? 4 : 2;
    const rightMax = right[0] === 'Notify' ? 4 : 2;
    const leftLines = left[0] ? wrapText(font, left[1], BODY, valueW, leftMax) : [];
    const rightLines = right[0] ? wrapText(font, right[1], BODY, valueW, rightMax) : [];
    const rowH = Math.max(1, leftLines.length, rightLines.length) * LINE_H;
    if (left[0]) {
      page.drawText(`${left[0]} :`, {
        x: MARGIN_X,
        y,
        size: BODY,
        font: bold,
        color: INK,
      });
      leftLines.forEach((line, li) => {
        page.drawText(line, {
          x: MARGIN_X + LABEL_W,
          y: y - li * LINE_H,
          size: BODY,
          font,
          color: INK,
        });
      });
    }
    if (right[0]) {
      const rx = MARGIN_X + halfW + COL_GAP;
      page.drawText(`${right[0]} :`, {
        x: rx,
        y,
        size: BODY,
        font: bold,
        color: INK,
      });
      rightLines.forEach((line, li) => {
        page.drawText(line, {
          x: rx + LABEL_W,
          y: y - li * LINE_H,
          size: BODY,
          font,
          color: INK,
        });
      });
    }
    y -= rowH + (i === 0 ? 2 : 1);
  }
  return y - 6;
}

type Cargo8 = {
  container: string;
  size: string;
  pkgs: string;
  description: string;
  volume: string;
  net: string;
  gross: string;
  vWeight: string;
  seal?: string;
};

function buildCargo8(
  data: InvoiceFormatPdfData,
  demoGrid: Array<{ k: string; v: string }> | undefined,
  withSeal: boolean,
): Cargo8[] {
  const commodity = safePdfText(
    data.commodity || '',
    data.entityBound
      ? ''
      : "STC: VALVE MATERIALS FOR MACHINERY PARTS FREIGHT PREPAID ALL DESTINATION CHARGES ARE CONSIGNEE'S ACCOUNT",
  );
  const sealNo = safePdfText(data.sealNo || '', data.entityBound ? '' : 'SL345566');
  type Row = Cargo8;
  const fromTable = (data.tableRows || [])
    .map((row) => {
      const cells = row.map((c) => safePdfText(c || '', '').trim());
      if (!cells.some(Boolean)) return null;
      if (withSeal) {
        return {
          container: cells[0] || '',
          size: cells[1] || '',
          seal: cells[2] || '',
          pkgs: cells[3] || '',
          description: cells[4] || cells[3] || '',
          volume: cells[5] || '',
          net: '',
          gross: cells[6] || cells[5] || '',
          vWeight: cells[7] || '',
        } satisfies Row;
      }
      return {
        container: cells[0] || '',
        size: cells[1] || '',
        pkgs: cells[2] || '',
        description: cells[3] || cells[6] || '',
        volume: cells[4] || cells[3] || '',
        net: cells[5] || cells[4] || '',
        gross: cells[6] || cells[5] || '',
        vWeight: cells[7] || '',
        seal: '',
      } satisfies Row;
    })
    .filter((r): r is Row => Boolean(r));

  if (fromTable.length) {
    return fromTable.map((r, i) =>
      withSeal && i === 0 && !r.seal ? { ...r, seal: sealNo } : r,
    );
  }
  if (data.entityBound && !data.containerNo && !commodity) return [];
  return [
    {
      container: safePdfText(data.containerNo || '', data.entityBound ? '' : 'ABCU9877666'),
      size: safePdfText(data.containerType || '', data.entityBound ? '' : "20' DC"),
      pkgs: safePdfText(data.pieces || '', data.entityBound ? '' : '125 PACKAGES'),
      description: commodity,
      volume: safePdfText(data.measurement || '', data.entityBound ? '' : '24.000'),
      net: safePdfText(
        (data as { netWeight?: string }).netWeight || '',
        data.entityBound ? '' : '17,000.000',
      ),
      gross: safePdfText(data.grossWeight || '', data.entityBound ? '' : '18,000.000'),
      vWeight: '',
      seal: withSeal ? sealNo : '',
    },
  ];
}

function drawCargoTable(
  page: PDFPage,
  yStart: number,
  headers: readonly string[],
  shares: readonly number[],
  rows: string[][],
  font: PDFFont,
  bold: PDFFont,
): number {
  const contentW = PAGE_W - MARGIN_X * 2;
  const cargoW = shares.map((s) => contentW * s);
  let y = yStart;
  const headerH = 18;
  page.drawRectangle({
    x: MARGIN_X,
    y: y - headerH,
    width: contentW,
    height: headerH,
    color: PANEL,
  });
  {
    let x = MARGIN_X;
    headers.forEach((label, i) => {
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
  const cellsList = rows.length ? rows : [headers.map(() => '')];
  const heights: number[] = [headerH];
  for (const cells of cellsList) {
    const wrapped = cells.map((cell, i) =>
      wrapText(font, cell, BODY, cargoW[i]! - PAD_X * 2, 8),
    );
    const descLines = Math.max(1, ...wrapped.map((l) => l.length || 1));
    heights.push(PAD_Y * 2 + descLines * (BODY + 1.2));
  }
  {
    let cy = y - headerH;
    cellsList.forEach((cells, ri) => {
      const rh = heights[ri + 1]!;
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
      cy -= rh;
    });
    drawTableGrid(page, MARGIN_X, y, contentW, heights, cargoW);
    y -= heights.reduce((a, b) => a + b, 0) + 8;
  }
  return y;
}

function collectCommonFields(
  data: InvoiceFormatPdfData,
  demoGrid: Array<{ k: string; v: string }> | undefined,
) {
  const consignee = partyBlock(
    data.consigneeLines?.length
      ? data.consigneeLines
      : data.billToName
        ? [data.billToName, data.billToAddress || ''].filter(Boolean)
        : undefined,
    'AL NASER TRADING COMPANY LLC',
    data.entityBound,
  );
  const notify = partyBlock(
    data.notifyLines,
    'AL NASER TRADING COMPANY LLC',
    data.entityBound,
  );
  const deliverTo = pickField(data, demoGrid, [/Deliver To/i], data.billToAddress || '') || '';
  const doNo =
    pickField(data, demoGrid, [/D\/O No|DO No|Delivery Order No/i], data.invoiceNo) ||
    (!data.entityBound ? '/' : '');
  const jobNo =
    pickField(data, demoGrid, [/Job No|Job Ref/i], data.shipmentNumber || data.invoiceNo) ||
    (!data.entityBound ? 'CEXP190150 / 29-JAN-19' : '');
  const cha = pickField(data, demoGrid, [/^CHA$/i], '') || '';
  const hbl =
    pickField(data, demoGrid, [/HBL/i], data.hblNo || data.hawbNo) ||
    (!data.entityBound ? 'PLMAAJEA00081 / 28-JAN-19' : '');
  const mbl =
    pickField(data, demoGrid, [/MBL/i], data.mawbNo) ||
    (!data.entityBound ? 'MBLCOPY87667888 / 28-JAN-19' : '');
  const placeOfReceipt = pickField(data, demoGrid, [/Place of Receipt/i], data.placeOfReceipt) || '';
  const pol =
    pickField(data, demoGrid, [/^POL$|Port of Loading/i], data.pol || data.portOfLoading) ||
    (!data.entityBound ? 'CHENNAI (EX MADRAS), INDIA' : '');
  const pod =
    pickField(data, demoGrid, [/^POD$|Port of Discharge/i], data.pod || data.portOfDischarge) ||
    (!data.entityBound ? 'JEBEL ALI, UNITED ARAB EMIRATES' : '');
  const placeOfDelivery =
    pickField(data, demoGrid, [/Place of Delivery/i], data.placeOfDelivery) ||
    (!data.entityBound ? 'JEBEL ALI, UNITED ARAB EMIRATES' : '');
  const etd =
    pickField(data, demoGrid, [/^ETD/i], data.etd) || (!data.entityBound ? '29-JAN-19' : '');
  const eta =
    pickField(data, demoGrid, [/^ETA/i], data.eta) || (!data.entityBound ? '07-FEB-19' : '');
  const vessel =
    pickField(data, demoGrid, [/Vessel/i], data.vesselFlight) ||
    (!data.entityBound ? 'EVERGREEN MARINE / 9887' : '');
  const ppCc =
    pickField(
      data,
      demoGrid,
      [/PP\/CC|Freight Terms|Prepaid/i],
      (data as { freightTerms?: string }).freightTerms,
    ) || (!data.entityBound ? 'PREPAID' : '');
  const igmNo = pickField(data, demoGrid, [/IGM/i], data.igmNo) || '';
  const lineSubline =
    pickField(data, demoGrid, [/Line\s*\/?\s*Subline|Subline|Line No/i], '') ||
    (!data.entityBound ? '/' : '');
  const stuffingDate = pickField(data, demoGrid, [/Stuffing/i], '') || '';
  const destuffingDate = pickField(data, demoGrid, [/Destuffing/i], '') || '';
  const blStatus =
    pickField(data, demoGrid, [/BL Status/i], (data as { blStatus?: string }).blStatus) ||
    (!data.entityBound ? 'DRAFT' : '');
  const manifestNo =
    pickField(data, demoGrid, [/Manifest/i], data.shipmentNumber) ||
    (!data.entityBound ? 'CEXP190150' : '');
  const serviceType =
    pickField(
      data,
      demoGrid,
      [/Service Type/i],
      (data as { serviceType?: string }).serviceType,
    ) || (!data.entityBound ? 'FCL' : '');
  const unstuffPlace = pickField(data, demoGrid, [/Unstuff Place/i], '') || '';
  const doRelease =
    pickField(data, demoGrid, [/D\.O\. Release|DO Release/i], '') || '';
  const doValidity = pickField(data, demoGrid, [/D\.O\. Validity|DO Validity/i], '') || '';
  const rotationNo = pickField(data, demoGrid, [/Rotation/i], '') || '';
  const gigm = pickField(data, demoGrid, [/GIGM|LIGM/i], '') || '';
  const remarks =
    pickField(data, demoGrid, [/^Remarks$/i], data.remarks) ||
    safePdfText(data.remarks || '', '');
  const marks = safePdfText(data.marks || '', data.entityBound ? '' : 'NIL MARKS');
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
  return {
    consignee,
    notify,
    deliverTo,
    doNo,
    jobNo,
    cha,
    hbl,
    mbl,
    placeOfReceipt,
    pol,
    pod,
    placeOfDelivery,
    etd,
    eta,
    vessel,
    ppCc,
    igmNo,
    lineSubline,
    stuffingDate,
    destuffingDate,
    blStatus,
    manifestNo,
    serviceType,
    unstuffPlace,
    doRelease,
    doValidity,
    rotationNo,
    gigm,
    remarks,
    marks,
    printedBy,
    printedDate,
  };
}

async function generateSeaDoInternal(
  code: string,
  variant: SeaDoVariant,
  data: InvoiceFormatPdfData,
  options: { logoUrl?: string },
): Promise<Blob | null> {
  const layoutCode = layoutCodeForVariant(variant);
  const layout = getDeliveryOrderFormatUiLayout(layoutCode) || getDeliveryOrderFormatUiLayout(code);
  const demoGrid = layout?.demo?.fieldGrid as Array<{ k: string; v: string }> | undefined;
  const org = await resolveOrg(data, options);
  const f = collectCommonFields(data, demoGrid);

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const logo = await embedOrganizationPdfLogo(pdf, org.logoUrl, {
    maxHeight: LOGO_MAX_H,
    allowProductFallback: true,
  });
  const page = pdf.addPage([PAGE_W, PAGE_H]);
  let y = PAGE_H - 22;
  y = drawLetterhead(page, y, org, font, bold, logo);

  if (variant === 'format7') {
    y = drawTitle(page, y, bold);
    const doDate =
      pickField(data, demoGrid, [/DO Date|D\/O Date/i], data.invoiceDate) ||
      (!data.entityBound ? '17-MAY-23' : '');
    const rightX = PAGE_W - MARGIN_X - 120;
    page.drawText('DO No', { x: rightX, y, size: BODY, font: bold, color: INK });
    page.drawText(`: ${f.doNo}`, { x: rightX + 50, y, size: BODY, font, color: INK });
    y -= LINE_H;
    page.drawText('DO Date', { x: rightX, y, size: BODY, font: bold, color: INK });
    page.drawText(`: ${doDate}`, { x: rightX + 50, y, size: BODY, font, color: INK });
    y -= 16;

    const voyage = pickField(data, demoGrid, [/Voyage/i], '') || '9887';
    const vesselName = f.vessel.split('/')[0]?.trim() || f.vessel;
    for (const line of [
      `Cargo ex.MV ${vesselName} Voyage: ${voyage}`,
      `ETA/Arrived-Hamad Port/Mesaieed on ${f.eta || '07-FEB-19'}`,
    ]) {
      page.drawText(line, { x: MARGIN_X, y, size: BODY, font, color: INK });
      y -= LINE_H;
    }
    y -= 4;
    page.drawText('To Director of Customs, Doha', {
      x: MARGIN_X,
      y,
      size: BODY,
      font: bold,
      color: INK,
    });
    y -= LINE_H + 2;
    const consigneeAddr = partyBlock(
      data.consigneeLines,
      'AL NASER TRADING COMPANY LLC\n30 AL MAKTHOOM BUILDING NEAR MUBARAK CENTRE ROUND ABOUT AL NABHA SHARJAH SHARJAH UAE',
      data.entityBound,
    );
    const deliverPara = `Please Deliver the following Cargo to M/s ${consigneeAddr.replace(/\n/g, ' ')} or bearer ex Storage are/direct ships side`;
    for (const line of wrapText(font, deliverPara, BODY, PAGE_W - MARGIN_X * 2, 5)) {
      page.drawText(line, { x: MARGIN_X, y, size: BODY, font, color: INK });
      y -= LINE_H;
    }
    y -= 6;
    page.drawText('B/L Number', { x: MARGIN_X, y, size: BODY, font: bold, color: INK });
    page.drawText(`: ${f.hbl.split('/')[0]?.trim() || f.hbl}`, {
      x: MARGIN_X + 70,
      y,
      size: BODY,
      font,
      color: INK,
    });
    y -= LINE_H;
    page.drawText('Container No.', { x: MARGIN_X, y, size: BODY, font: bold, color: INK });
    page.drawText(`: ${safePdfText(data.containerNo || '', data.entityBound ? '' : 'ABCU9877666')}`, {
      x: MARGIN_X + 70,
      y,
      size: BODY,
      font,
      color: INK,
    });
    y -= 14;

    const cargoRows = buildCargo8(data, demoGrid, false);
    const row = cargoRows[0];
    const headers7 = [
      'Marks & Numbers',
      'No & Kind of Packages',
      'Description of Goods',
      'Gr-Weight(Kgs)',
      'Measurement(CBM)',
    ] as const;
    const shares7 = [0.18, 0.16, 0.36, 0.15, 0.15] as const;
    y = drawCargoTable(
      page,
      y,
      headers7,
      shares7,
      row
        ? [[f.marks, row.pkgs, row.description, row.gross, row.volume]]
        : [[f.marks, '', '', '', '']],
      font,
      bold,
    );

    page.drawText('Remarks', { x: MARGIN_X, y, size: BODY, font: bold, color: INK });
    page.drawText(':', { x: MARGIN_X + 48, y, size: BODY, font: bold, color: INK });
    y -= 40;

    const legalW = (PAGE_W - MARGIN_X * 2) * 0.55;
    for (const line of wrapText(font, FORMAT7_LEGAL, 6.5, legalW, 6)) {
      page.drawText(line, { x: MARGIN_X, y, size: 6.5, font, color: INK });
      y -= 8;
    }
    const signCompany = org.companyName || (!data.entityBound ? 'COMPANY' : '');
    const signX = PAGE_W - MARGIN_X - 160;
    let sy = y + 24;
    if (signCompany) {
      page.drawText(`For : ${truncateToWidth(bold, signCompany.toUpperCase(), META, 150)}`, {
        x: signX,
        y: sy,
        size: META,
        font: bold,
        color: INK,
      });
      sy -= 28;
    }
    page.drawText('As Agent', { x: signX + 50, y: sy, size: BODY, font, color: INK });
    drawPrintedFooter(page, font, f.printedBy, f.printedDate);
    const bytes = await pdf.save();
    return new Blob([bytes], { type: 'application/pdf' });
  }

  y = drawTitle(page, y, bold);
  page.drawText('To', { x: MARGIN_X, y, size: META, font: bold, color: INK });

  if (variant === 'format5' || variant === 'format6') {
    page.drawText('THE MANAGER', { x: MARGIN_X + 18, y, size: META, font: bold, color: INK });
  }
  if (variant === 'format5') {
    const dateRight = pickField(data, demoGrid, [/^Date/i], data.invoiceDate) ||
      (!data.entityBound ? '17-MAY-23' : '');
    const dateLabel = `Date : ${dateRight}`;
    page.drawText(dateLabel, {
      x: PAGE_W - MARGIN_X - measure(font, dateLabel, BODY),
      y,
      size: BODY,
      font,
      color: INK,
    });
  }
  y -= 14;

  let metaRows: Array<{ left: MetaRow; right: MetaRow }> = [];
  if (variant === 'format1') {
    metaRows = [
      { left: ['Deliver To', f.deliverTo], right: ['D/O No', f.doNo] },
      { left: ['Consignee', f.consignee], right: ['Notify', f.notify] },
      { left: ['CHA', f.cha], right: ['Job No', f.jobNo] },
      { left: ['HBL No', f.hbl], right: ['MBL No', f.mbl] },
      { left: ['Place of Receipt', f.placeOfReceipt], right: ['Place of Delivery', f.placeOfDelivery] },
      { left: ['Port of Loading', f.pol], right: ['Port of Discharge', f.pod] },
      { left: ['ETD', f.etd], right: ['ETA', f.eta] },
      { left: ['Vessel / Voyage', f.vessel], right: ['PP/CC', f.ppCc] },
      { left: ['IGM No', f.igmNo], right: ['Line / Subline No', f.lineSubline] },
      { left: ['Stuffing Date', f.stuffingDate], right: ['Destuffing Date', f.destuffingDate] },
    ];
  } else if (variant === 'format3') {
    metaRows = [
      { left: ['Deliver To', f.deliverTo], right: ['D/O No.', f.doNo] },
      { left: ['Consignee', f.consignee], right: ['Notify', f.notify] },
      { left: ['CHA', f.cha], right: ['Job No.', f.jobNo] },
      { left: ['HBL No.', f.hbl], right: ['MBL No.', f.mbl] },
      { left: ['BL Status', f.blStatus], right: ['Place of Delivery', f.placeOfDelivery] },
      { left: ['Place of Receipt', f.placeOfReceipt], right: ['Port of Discharge', f.pod] },
      { left: ['Port of Loading', f.pol], right: ['ETA', f.eta] },
      { left: ['ETD', f.etd], right: ['PP/CC', f.ppCc] },
      { left: ['Vessel / Voyage', f.vessel], right: ['D.O. Release Date', f.doRelease] },
      { left: ['Manifest No.', f.manifestNo], right: ['D.O. Validity', f.doValidity] },
      { left: ['Service Type', f.serviceType], right: ['Unstuff Place', f.unstuffPlace] },
    ];
  } else if (variant === 'format5') {
    metaRows = [
      { left: ['HBL No.', f.hbl], right: ['D/O No.', f.doNo] },
      { left: ['MBL No.', f.mbl], right: ['D.O. Validity', f.doValidity] },
      { left: ['CHA', f.cha], right: ['Line No.', f.lineSubline] },
      { left: ['Notify', f.notify], right: ['D.O. Release Date', f.doRelease] },
      { left: ['Consignee', f.consignee], right: ['Place of Delivery', f.placeOfDelivery] },
      { left: ['Place of Receipt', f.placeOfReceipt], right: ['Port of Discharge', f.pod] },
      { left: ['Port of Loading', f.pol], right: ['Job No.', f.jobNo] },
      { left: ['Vessel / Voyage', f.vessel], right: ['Rotation No.', f.rotationNo] },
      { left: ['Service Type', f.serviceType], right: ['GIGM No. /Date', f.gigm] },
      { left: ['', ''], right: ['LIGMNo. /Date', ''] },
    ];
  } else if (variant === 'format6') {
    metaRows = [
      { left: ['HBL No.', f.hbl], right: ['D/O No.', f.doNo] },
      { left: ['BL Status', f.blStatus], right: ['Notify', f.notify] },
      { left: ['Place of Receipt', f.placeOfReceipt], right: ['Job No.', f.jobNo] },
      { left: ['Port of Loading', f.pol], right: ['MBL No.', f.mbl] },
      { left: ['ETD', f.etd], right: ['Place of Delivery', f.placeOfDelivery] },
      { left: ['Vessel / Voyage', f.vessel], right: ['Port of Discharge', f.pod] },
      { left: ['ETA', f.eta], right: ['PP/CC', f.ppCc] },
      { left: ['Service Type', f.serviceType], right: ['D.O. Release Date', f.doRelease] },
      { left: ['IGM No./Date', f.igmNo], right: ['D.O. Validity', f.doValidity] },
      { left: ['Line No.', f.lineSubline], right: ['', ''] },
    ];
  }

  y = drawMetaGrid(page, y, metaRows, font, bold);

  const headers8 = [
    'Container',
    'Size',
    'No of Pkgs',
    'Description of Goods',
    'Volume',
    'Net Weight',
    'G.Weight',
    'V.Weight',
  ] as const;
  const shares8 = [0.14, 0.08, 0.1, 0.3, 0.09, 0.11, 0.1, 0.08] as const;
  const headers5Seal = [
    'Container',
    'Size',
    'Seal',
    'No of Pkgs',
    'Description of Goods',
    'Volume',
    'G.Weight',
    'V.Weight',
  ] as const;
  const shares5Seal = [0.12, 0.07, 0.08, 0.1, 0.28, 0.09, 0.13, 0.13] as const;

  const cargo8 = buildCargo8(data, demoGrid, variant === 'format5');
  if (variant === 'format5') {
    y = drawCargoTable(
      page,
      y,
      headers5Seal,
      shares5Seal,
      cargo8.map((r) => [
        r.container,
        r.size,
        r.seal || '',
        r.pkgs,
        r.description,
        r.volume,
        r.gross,
        r.vWeight,
      ]),
      font,
      bold,
    );
  } else {
    y = drawCargoTable(
      page,
      y,
      headers8,
      shares8,
      cargo8.map((r) => [
        r.container,
        r.size,
        r.pkgs,
        r.description,
        r.volume,
        r.net,
        r.gross,
        r.vWeight,
      ]),
      font,
      bold,
    );
  }

  page.drawText('Marks & Numbers :', {
    x: MARGIN_X,
    y,
    size: BODY,
    font: bold,
    color: INK,
  });
  page.drawText(truncateToWidth(font, f.marks || '', BODY, PAGE_W - MARGIN_X * 2 - 100), {
    x: MARGIN_X + 100,
    y,
    size: BODY,
    font,
    color: INK,
  });
  y -= 16;

  if (variant === 'format1') {
    page.drawText('Dear Sir,', { x: MARGIN_X, y, size: BODY, font: bold, color: INK });
    y -= 11;
    for (const para of DEAR_SIR) {
      for (const line of wrapText(font, para, BODY, PAGE_W - MARGIN_X * 2, 4)) {
        page.drawText(line, { x: MARGIN_X, y, size: BODY, font, color: INK });
        y -= LINE_H;
      }
      y -= 2;
    }
    y -= 4;
    page.drawText('Terms and Conditions', {
      x: MARGIN_X,
      y,
      size: META,
      font: bold,
      color: INK,
    });
    y -= 11;
    TERMS_FORMAT1.forEach((term, i) => {
      for (const line of wrapText(font, `${i + 1}.${term}`, BODY, PAGE_W - MARGIN_X * 2, 2)) {
        page.drawText(line, { x: MARGIN_X, y, size: BODY, font, color: INK });
        y -= LINE_H;
      }
    });
    y -= 14;
    const signName = org.companyName || (!data.entityBound ? 'KingFisher Logistic' : '');
    if (signName) {
      page.drawText(truncateToWidth(bold, signName.toUpperCase(), META, 200), {
        x: MARGIN_X,
        y,
        size: META,
        font: bold,
        color: INK,
      });
    }
    y -= 28;
    page.drawText('Authorised Signatory', { x: MARGIN_X, y, size: BODY, font, color: INK });
    y -= 16;
    page.drawText('Kindly collect all your dues before giving delivery of the cargo.', {
      x: MARGIN_X,
      y,
      size: BODY,
      font,
      color: INK,
    });
  } else if (variant === 'format3') {
    const halfW = (PAGE_W - MARGIN_X * 2 - COL_GAP) / 2;
    const dearY = y;
    page.drawText('Dear Sir,', { x: MARGIN_X, y: dearY, size: BODY, font: bold, color: INK });
    page.drawText('Remarks :', {
      x: MARGIN_X + halfW + COL_GAP,
      y: dearY,
      size: BODY,
      font: bold,
      color: INK,
    });
    y -= 11;
    let dy = y;
    for (const para of DEAR_SIR) {
      for (const line of wrapText(font, para, BODY, halfW - 4, 5)) {
        page.drawText(line, { x: MARGIN_X, y: dy, size: BODY, font, color: INK });
        dy -= LINE_H;
      }
    }
    for (const line of wrapText(font, f.remarks, BODY, halfW - 4, 6)) {
      page.drawText(line, {
        x: MARGIN_X + halfW + COL_GAP,
        y,
        size: BODY,
        font,
        color: INK,
      });
      y -= LINE_H;
    }
    y = Math.min(dy, y) - 8;
    page.drawText('Terms and Conditions', {
      x: MARGIN_X,
      y,
      size: META,
      font: bold,
      color: INK,
    });
  } else if (variant === 'format5') {
    y -= 6;
    page.drawText('Thanking you', { x: MARGIN_X, y, size: BODY, font, color: INK });
    y -= 20;
    const signCompany = org.companyName || (!data.entityBound ? 'COMPANY' : '');
    if (signCompany) {
      page.drawText(`for ${signCompany.toUpperCase()}`, {
        x: MARGIN_X,
        y,
        size: BODY,
        font: bold,
        color: INK,
      });
    }
    y -= 22;
    page.drawText('As Agent', { x: MARGIN_X, y, size: BODY, font, color: INK });
    y -= 28;
    const note =
      'This is computer generated E-Delivery order, no seal and signature is required.';
    page.drawText(note, {
      x: MARGIN_X + (PAGE_W - MARGIN_X * 2 - measure(font, note, 6.5)) / 2,
      y,
      size: 6.5,
      font,
      color: MUTED,
    });
  } else if (variant === 'format6') {
    y -= 20;
    const signCompany = org.companyName || (!data.entityBound ? 'COMPANY' : '');
    const signX = PAGE_W - MARGIN_X - 180;
    if (signCompany) {
      page.drawText(`FOR ${signCompany.toUpperCase()}`, {
        x: signX,
        y,
        size: BODY,
        font: bold,
        color: INK,
      });
      y -= 36;
    }
    page.drawText('Authorised Signatory', {
      x: signX + 30,
      y,
      size: BODY,
      font,
      color: INK,
    });
  }

  drawPrintedFooter(page, font, f.printedBy, f.printedDate);
  const bytes = await pdf.save();
  return new Blob([bytes], { type: 'application/pdf' });
}

async function generateForVariant(
  code: string,
  data: InvoiceFormatPdfData,
  options: { logoUrl?: string },
  variant: SeaDoVariant,
  matcher: (c: string) => boolean,
): Promise<Blob | null> {
  if (!matcher(code)) return null;
  return generateSeaDoInternal(code, variant, data, options);
}

export async function generateFgDeliveryOrderSeaFormat1Pdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  return generateForVariant(code, data, options, 'format1', isFgDeliveryOrderSeaFormat1Code);
}

export async function generateFgDeliveryOrderSeaFormat3Pdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isFgDeliveryOrderSeaFormat3Code(code)) return null;
  return generateSeaDoInternal(code, 'format3', data, options);
}

export async function generateFgDeliveryOrderSeaFormat5Pdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  return generateForVariant(code, data, options, 'format5', isFgDeliveryOrderSeaFormat5Code);
}

export async function generateFgDeliveryOrderSeaFormat6Pdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  return generateForVariant(code, data, options, 'format6', isFgDeliveryOrderSeaFormat6Code);
}

export async function generateFgDeliveryOrderSeaFormat7Pdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  return generateForVariant(code, data, options, 'format7', isFgDeliveryOrderSeaFormat7Code);
}

export async function generateFgDeliveryOrderSeaFormat10Pdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isFgDeliveryOrderSeaFormat10Code(code)) return null;
  return generateSeaDoInternal(code, 'format3', data, options);
}

export function isFgDeliveryOrderSeaFamilyCode(code: string): boolean {
  return resolveSeaDoVariant(code) !== null;
}