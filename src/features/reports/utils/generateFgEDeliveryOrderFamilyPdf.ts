import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { resolveCommercialPdfLogoUrl } from '../constants/reportBranding.constants';
import { getDeliveryOrderFormatUiLayout } from '../data/deliveryOrderFormatUiLayouts';
import { resolveReportOrgChrome } from './resolveReportOrgChrome';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const FG_E_DELIVERY_ORDER_CODE = 'FG_E_DELIVERY_ORDER';
export const FG_EDELIVERY_ORDER_RPM_REF_837_CODE = 'FG_EDELIVERY_ORDER_RPM_REF_837';

export const FG_E_DELIVERY_ORDER_SEA_FORMAT_1_CODE = 'FG_E_DELIVERY_ORDER_SEA_FORMAT_1';
export const FG_E_DELIVERY_ORDER_SEA_FORMAT1_RPM_REF_1147_CODE =
  'FG_E_DELIVERY_ORDER_SEA_FORMAT1_RPM_REF_1147';

export const FG_EXPORT_DELIVERY_ORDER_CODE = 'FG_EXPORT_DELIVERY_ORDER';
export const FG_EXPORT_DELIVERY_ORDER_RPM_REF_1209_CODE =
  'FG_EXPORT_DELIVERY_ORDER_RPM_REF_1209';

type EdoVariant = 'edo' | 'edoSeaFormat1' | 'exportDo';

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

const TANK_RETURN_LINES = [
  'Tanks to be returned to Joint Tank Services (FZC) LLC',
  'P.O.Box: 360',
  'Sohar Free Zone,',
  'Sultanate of Oman',
  'Email: ops.sohar@jts.ae',
  'Web: www.jts.ae',
  'Tel: +968 26802949/Mob: +968 95919632/ Fax: +968 26803124',
  'Ext: 302',
  'Location map: https://goo.gl/maps/ZNAPAqLd6s4nPbrS9',
] as const;

const EXPORT_SOUND_NOTE = [
  'Note : PLS CHECK & TAKE THE SOUND CONDITION CONTAINER',
  "AS PER SHIPPER'S REQUIREMENT",
] as const;

function normalizeCode(code: string): string {
  return code.trim().toUpperCase();
}

export function isFgExportDeliveryOrderCode(code: string): boolean {
  const needle = normalizeCode(code);
  if (!needle) return false;
  if (needle === FG_EXPORT_DELIVERY_ORDER_CODE) return true;
  if (needle === FG_EXPORT_DELIVERY_ORDER_RPM_REF_1209_CODE) return true;
  if (needle.includes('EXPORT') && needle.includes('DELIVERY_ORDER')) return true;
  return needle.includes('DELIVERY_ORDER') && needle.includes('1209');
}

export function isFgEDeliveryOrderSeaFormat1Code(code: string): boolean {
  const needle = normalizeCode(code);
  if (!needle) return false;
  if (isFgExportDeliveryOrderCode(code)) return false;
  if (needle === FG_E_DELIVERY_ORDER_SEA_FORMAT_1_CODE) return true;
  if (needle === FG_E_DELIVERY_ORDER_SEA_FORMAT1_RPM_REF_1147_CODE) return true;
  if (!needle.includes('E_DELIVERY') && !needle.includes('E-DELIVERY') && !needle.includes('EDELIVERY')) {
    return false;
  }
  if (needle.includes('SEA_FORMAT_10') || needle.includes('SEA_FORMAT10')) return false;
  if (/SEA_FORMAT_1[^0-9_]|SEA_FORMAT_1$|SEA_FORMAT1/.test(needle)) return true;
  if (needle.includes('FORMAT1_RPM_REF_1147') || needle.includes('1147')) return true;
  return false;
}

export function isFgEDeliveryOrderCode(code: string): boolean {
  const needle = normalizeCode(code);
  if (!needle) return false;
  if (isFgExportDeliveryOrderCode(code)) return false;
  if (isFgEDeliveryOrderSeaFormat1Code(code)) return false;
  if (needle.includes('DELIVERY_ORDER_REPORT_FORMAT')) return false;
  if (needle === FG_E_DELIVERY_ORDER_CODE) return true;
  if (needle === FG_EDELIVERY_ORDER_RPM_REF_837_CODE) return true;
  if (needle.includes('EDELIVERY_ORDER') && needle.includes('837')) return true;
  if (
    (needle.includes('E_DELIVERY_ORDER') || needle.includes('E-DELIVERY_ORDER')) &&
    !needle.includes('SEA_FORMAT') &&
    !needle.includes('EXPORT')
  ) {
    return true;
  }
  return needle.includes('E_DELIVERY') && needle.includes('837') && needle.includes('DELIVERY');
}

function resolveVariant(code: string): EdoVariant | null {
  if (isFgExportDeliveryOrderCode(code)) return 'exportDo';
  if (isFgEDeliveryOrderSeaFormat1Code(code)) return 'edoSeaFormat1';
  if (isFgEDeliveryOrderCode(code)) return 'edo';
  return null;
}

function layoutCodeForVariant(variant: EdoVariant): string {
  switch (variant) {
    case 'edo':
      return FG_E_DELIVERY_ORDER_CODE;
    case 'edoSeaFormat1':
      return FG_E_DELIVERY_ORDER_SEA_FORMAT_1_CODE;
    case 'exportDo':
      return FG_EXPORT_DELIVERY_ORDER_CODE;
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

function drawCenteredTitle(page: PDFPage, y: number, font: PDFFont, title: string): number {
  const contentW = PAGE_W - MARGIN_X * 2;
  page.drawText(title, {
    x: MARGIN_X + (contentW - measure(font, title, TITLE_SIZE)) / 2,
    y: y - TITLE_SIZE,
    size: TITLE_SIZE,
    font,
    color: INK,
  });
  return y - TITLE_SIZE - 10;
}

function drawOuterBorder(page: PDFPage) {
  page.drawRectangle({
    x: BORDER,
    y: BORDER,
    width: PAGE_W - BORDER * 2,
    height: PAGE_H - BORDER * 2,
    borderColor: RULE,
    borderWidth: 1,
  });
}

function drawPrintedFooter(
  page: PDFPage,
  font: PDFFont,
  printedBy: string,
  printedDate: string,
) {
  const contentW = PAGE_W - MARGIN_X * 2;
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
    const leftMax = left[0] === 'Consignee' || left[0] === 'Notify' ? 4 : 2;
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

type CargoSealRow = {
  container: string;
  size: string;
  seal: string;
  pkgs: string;
  description: string;
  volume: string;
  gross: string;
  vWeight: string;
};

function buildCargoWithSeal(
  data: InvoiceFormatPdfData,
  demoGrid: Array<{ k: string; v: string }> | undefined,
): CargoSealRow[] {
  const commodity = safePdfText(
    data.commodity || '',
    data.entityBound
      ? ''
      : "STC: VALVE MATERIALS FOR MACHINERY PARTS FREIGHT PREPAID ALL DESTINATION CHARGES ARE CONSIGNEE'S ACCOUNT",
  );
  const sealNo = safePdfText(data.sealNo || '', data.entityBound ? '' : 'SL345566');
  const fromTable = (data.tableRows || [])
    .map((row) => {
      const cells = row.map((c) => safePdfText(c || '', '').trim());
      if (!cells.some(Boolean)) return null;
      return {
        container: cells[0] || '',
        size: cells[1] || '',
        seal: cells[2] || '',
        pkgs: cells[3] || cells[2] || '',
        description: cells[4] || cells[6] || cells[3] || '',
        volume: cells[5] || cells[3] || '',
        gross: cells[6] || cells[5] || '',
        vWeight: cells[7] || '',
      } satisfies CargoSealRow;
    })
    .filter((r): r is CargoSealRow => Boolean(r));

  if (fromTable.length) {
    return fromTable.map((r, i) => (i === 0 && !r.seal ? { ...r, seal: sealNo } : r));
  }
  if (data.entityBound && !data.containerNo && !commodity) return [];
  return [
    {
      container: safePdfText(data.containerNo || '', data.entityBound ? '' : 'ABCU9877666'),
      size: safePdfText(data.containerType || '', data.entityBound ? '' : "20' DC"),
      pkgs: safePdfText(data.pieces || '', data.entityBound ? '' : '125 PACKAGES'),
      description: commodity,
      volume: safePdfText(data.measurement || '', data.entityBound ? '' : '24.000'),
      gross: safePdfText(data.grossWeight || '', data.entityBound ? '' : '18,000.000'),
      vWeight: '',
      seal: sealNo,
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

function collectEdoFields(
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
  const notify = partyBlock(data.notifyLines, 'AL NASER TRADING COMPANY LLC', data.entityBound);
  const doNo =
    pickField(data, demoGrid, [/D\/O No|DO No|Delivery Order No/i], data.invoiceNo) ||
    (!data.entityBound ? '' : '');
  const jobNo =
    pickField(data, demoGrid, [/Job No|Job Ref/i], data.shipmentNumber || data.invoiceNo) ||
    (!data.entityBound ? 'CEXP190150' : '');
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
  const vessel =
    pickField(data, demoGrid, [/Vessel/i], data.vesselFlight) ||
    (!data.entityBound ? 'EVERGREEN MARINE / 9887' : '');
  const lineSubline =
    pickField(data, demoGrid, [/Line\s*\/?\s*Subline|Subline|Line No/i], '') ||
    (!data.entityBound ? '/' : '');
  const doRelease = pickField(data, demoGrid, [/D\.O\. Release|DO Release/i], '') || '';
  const doValidity = pickField(data, demoGrid, [/D\.O\. Validity|DO Validity/i], '') || '';
  const rotationNo = pickField(data, demoGrid, [/Rotation/i], data.voyageNo) || '';
  const serviceType =
    pickField(
      data,
      demoGrid,
      [/Service Type/i],
      (data as { serviceType?: string }).serviceType || data.loadType,
    ) || (!data.entityBound ? 'FCL' : '');
  const arrivalDate =
    pickField(data, demoGrid, [/Arrival date/i], data.eta) ||
    (!data.entityBound ? '07-FEB-19' : '');
  const igmNoDate =
    pickField(data, demoGrid, [/IGM/i], data.igmNo) || (!data.entityBound ? '' : '');
  const docDate =
    pickField(data, demoGrid, [/^Date/i], data.invoiceDate) || (!data.entityBound ? '17-MAY-23' : '');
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
    doNo,
    jobNo,
    cha,
    hbl,
    mbl,
    placeOfReceipt,
    pol,
    pod,
    placeOfDelivery,
    vessel,
    lineSubline,
    doRelease,
    doValidity,
    rotationNo,
    serviceType,
    arrivalDate,
    igmNoDate,
    docDate,
    marks,
    printedBy,
    printedDate,
  };
}

function buildEdoMetaRows(
  variant: 'edo' | 'edoSeaFormat1',
  f: ReturnType<typeof collectEdoFields>,
): Array<{ left: MetaRow; right: MetaRow }> {
  const base: Array<{ left: MetaRow; right: MetaRow }> = [
    { left: ['HBL No.', f.hbl], right: ['D/O No.', f.doNo] },
    { left: ['MBL No.', f.mbl], right: ['D.O. Validity', f.doValidity] },
    { left: ['CHA', f.cha], right: ['Line No.', f.lineSubline] },
    { left: ['Notify', f.notify], right: ['D.O. Release Date', f.doRelease] },
    { left: ['Consignee', f.consignee], right: ['Place of Delivery', f.placeOfDelivery] },
    { left: ['Place of Receipt', f.placeOfReceipt], right: ['Port of Discharge', f.pod] },
    { left: ['Port of Loading', f.pol], right: ['Job No.', f.jobNo] },
    { left: ['Vessel / Voyage', f.vessel], right: ['Rotation No. /Date', f.rotationNo] },
  ];
  if (variant === 'edoSeaFormat1') {
    base.push({
      left: ['Arrival date', f.arrivalDate],
      right: ['IGM No. /Date', f.igmNoDate],
    });
  }
  base.push({ left: ['Service Type', f.serviceType], right: ['', ''] });
  return base;
}

function drawEdoClosing(
  page: PDFPage,
  y: number,
  variant: 'edo' | 'edoSeaFormat1',
  org: OrgChrome,
  data: InvoiceFormatPdfData,
  font: PDFFont,
  bold: PDFFont,
): number {
  page.drawText('Thanking you', { x: MARGIN_X, y, size: BODY, font, color: INK });
  y -= LINE_H;
  page.drawText('Yours faithfully', { x: MARGIN_X, y, size: BODY, font, color: INK });
  y -= 18;
  const signCompany = org.companyName || (!data.entityBound ? 'COMPANY' : '');
  if (signCompany) {
    page.drawText(`FOR ${signCompany.toUpperCase()}`, {
      x: MARGIN_X,
      y,
      size: BODY,
      font: bold,
      color: INK,
    });
    y -= LINE_H + 4;
  }
  if (variant === 'edo') {
    page.drawText('As Agent', { x: MARGIN_X, y, size: BODY, font, color: INK });
    y -= 22;
    const note = 'This is E-Delivery Order, no Signature Required.';
    page.drawText(note, {
      x: MARGIN_X + (PAGE_W - MARGIN_X * 2 - measure(font, note, 6.5)) / 2,
      y,
      size: 6.5,
      font,
      color: MUTED,
    });
    y -= 14;
  } else {
    y -= 10;
    for (const line of TANK_RETURN_LINES) {
      page.drawText(line, { x: MARGIN_X, y, size: 6.5, font, color: INK });
      y -= 8;
    }
    y -= 6;
    const note =
      'This is computer generated E-Delivery order, no signature is required';
    page.drawText(note, {
      x: MARGIN_X + (PAGE_W - MARGIN_X * 2 - measure(font, note, 6.5)) / 2,
      y,
      size: 6.5,
      font,
      color: MUTED,
    });
    y -= 14;
  }
  return y;
}

function collectExportFields(
  data: InvoiceFormatPdfData,
  demoGrid: Array<{ k: string; v: string }> | undefined,
  org: OrgChrome,
) {
  const agent =
    pickField(data, demoGrid, [/^Agent$/i, /Carrier/i], '') ||
    (!data.entityBound ? '' : '');
  const line =
    pickField(data, demoGrid, [/^Line$/i], '') || (!data.entityBound ? 'CMA CGM' : '');
  const validity = pickField(data, demoGrid, [/Validity/i], data.validUntil) || '';
  const loadPort =
    pickField(data, demoGrid, [/Load Port|Port of Loading/i], data.pol || data.portOfLoading) ||
    (!data.entityBound ? 'CHENNAI (EX MADRAS), INDIA' : '');
  const bookingNo =
    pickField(data, demoGrid, [/Booking No/i], data.bookingNo) ||
    (!data.entityBound ? 'B/EXP/19/0254' : '');
  const dischargePort =
    pickField(data, demoGrid, [/Discharge Port/i], data.pod || data.portOfDischarge) ||
    (!data.entityBound ? 'JEBEL ALI, UNITED ARAB EMIRATES' : '');
  const finalDest =
    pickField(data, demoGrid, [/Final Destination/i], data.placeOfDelivery) ||
    (!data.entityBound ? 'JEBEL ALI, UNITED ARAB EMIRATES' : '');
  const vessel =
    pickField(data, demoGrid, [/^Vessel/i], data.vesselFlight) ||
    (!data.entityBound ? 'CMA CGM/9887' : '');
  const viaNo = pickField(data, demoGrid, [/VIA No/i], '') || '';
  const eta = pickField(data, demoGrid, [/^ETA/i], data.eta) || (!data.entityBound ? '07-Feb-19' : '');
  const rotation = pickField(data, demoGrid, [/Roation|Rotation/i], data.voyageNo) || '';
  const etd = pickField(data, demoGrid, [/^ETD/i], data.etd) || (!data.entityBound ? '29-Jan-19' : '');
  const portCutoff = pickField(data, demoGrid, [/Port cut off/i], '') || '';
  const stuffing = pickField(data, demoGrid, [/Stuffing/i], '') || '';
  const listCutoff = pickField(data, demoGrid, [/List cut off/i], '') || '';
  const broker = pickField(data, demoGrid, [/Broker|CHA/i], '') || '';
  const surveyor = pickField(data, demoGrid, [/Surveyor/i], '') || '';
  const shipper = partyBlock(
    data.shipperLines,
    '4G LOGISTICS INDIA PVT LTD',
    data.entityBound,
  );
  const doNo =
    pickField(data, demoGrid, [/D\/O No|DO No/i], data.invoiceNo) ||
    (!data.entityBound ? '' : '');
  const docDate =
    pickField(data, demoGrid, [/^Date/i], data.invoiceDate) || (!data.entityBound ? '' : '');
  const commodity = safePdfText(
    data.commodity || '',
    data.entityBound ? '' : 'STC: VALVE MATERIALS FOR MACHINERY',
  );
  const cargoWeight =
    safePdfText(data.grossWeight || '', data.entityBound ? '' : '18000') || '';
  const otherDetails = pickField(data, demoGrid, [/Other Details/i], data.remarks) || '';
  const containerSpec = formatContainerDeliveryLine(data);
  const branchLines = buildBranchOfficeLines(data, org);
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
    agent,
    line,
    validity,
    loadPort,
    bookingNo,
    dischargePort,
    finalDest,
    vessel,
    viaNo,
    eta,
    rotation,
    etd,
    portCutoff,
    stuffing,
    listCutoff,
    broker,
    surveyor,
    shipper,
    doNo,
    docDate,
    commodity,
    cargoWeight,
    otherDetails,
    containerSpec,
    branchLines,
    printedBy,
    printedDate,
  };
}

function formatContainerDeliveryLine(data: InvoiceFormatPdfData): string {
  const type = safePdfText(data.containerType || '', '').trim();
  if (type) return `1X${type}`;
  if (data.entityBound) return '';
  return "1X20' DC";
}

function buildBranchOfficeLines(data: InvoiceFormatPdfData, org: OrgChrome): string[] {
  if (data.entityBound) {
    const parts = [org.companyAddress, org.companyPhone, org.companyEmail].filter(Boolean);
    return parts.length ? parts : [];
  }
  return [
    'CHENNAI',
    'CHROMPET, BRANCH ADD, INDIA, TAMILNADU, pincode : 600100,',
    'phone : +91 7806805429, fax : +91 7806805429,',
    'email : support@example.com',
  ];
}

async function generateEdoVariant(
  code: string,
  variant: 'edo' | 'edoSeaFormat1',
  data: InvoiceFormatPdfData,
  options: { logoUrl?: string },
): Promise<Blob> {
  const layoutCode = layoutCodeForVariant(variant);
  const layout = getDeliveryOrderFormatUiLayout(layoutCode) || getDeliveryOrderFormatUiLayout(code);
  const demoGrid = layout?.demo?.fieldGrid as Array<{ k: string; v: string }> | undefined;
  const org = await resolveOrg(data, options);
  const f = collectEdoFields(data, demoGrid);

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const logo = await embedOrganizationPdfLogo(pdf, org.logoUrl, {
    maxHeight: LOGO_MAX_H,
    allowProductFallback: true,
  });
  const page = pdf.addPage([PAGE_W, PAGE_H]);
  drawOuterBorder(page);
  let y = PAGE_H - BORDER - 10;
  y = drawLetterhead(page, y, org, font, bold, logo);

  const title = variant === 'edo' ? 'E - Delivery Order' : 'ELECTRONIC DELIVERY ORDER';
  y = drawCenteredTitle(page, y, bold, title);

  page.drawText('To', { x: MARGIN_X, y, size: META, font: bold, color: INK });
  page.drawText('THE MANAGER', { x: MARGIN_X + 18, y, size: META, font: bold, color: INK });
  const dateLabel = `Date : ${f.docDate}`;
  page.drawText(dateLabel, {
    x: PAGE_W - MARGIN_X - measure(font, dateLabel, BODY),
    y,
    size: BODY,
    font,
    color: INK,
  });
  y -= 14;

  y = drawMetaGrid(page, y, buildEdoMetaRows(variant, f), font, bold);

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
  const cargo = buildCargoWithSeal(data, demoGrid);
  y = drawCargoTable(
    page,
    y,
    headers5Seal,
    shares5Seal,
    cargo.map((r) => [
      r.container,
      r.size,
      r.seal,
      r.pkgs,
      r.description,
      r.volume,
      r.gross,
      r.vWeight,
    ]),
    font,
    bold,
  );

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
  y -= 20;

  drawEdoClosing(page, y, variant, org, data, font, bold);
  drawPrintedFooter(page, font, f.printedBy, f.printedDate);

  const bytes = await pdf.save();
  return new Blob([bytes], { type: 'application/pdf' });
}

async function generateExportDo(
  code: string,
  data: InvoiceFormatPdfData,
  options: { logoUrl?: string },
): Promise<Blob> {
  const layout =
    getDeliveryOrderFormatUiLayout(FG_EXPORT_DELIVERY_ORDER_CODE) ||
    getDeliveryOrderFormatUiLayout(code);
  const demoGrid = layout?.demo?.fieldGrid as Array<{ k: string; v: string }> | undefined;
  const org = await resolveOrg(data, options);
  const f = collectExportFields(data, demoGrid, org);

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const logo = await embedOrganizationPdfLogo(pdf, org.logoUrl, {
    maxHeight: LOGO_MAX_H,
    allowProductFallback: true,
  });
  const page = pdf.addPage([PAGE_W, PAGE_H]);
  drawOuterBorder(page);
  let y = PAGE_H - BORDER - 10;
  y = drawLetterhead(page, y, org, font, bold, logo);
  y = drawCenteredTitle(page, y, bold, 'EXPORT DELIVERY ORDER');

  page.drawText('Branch Office', { x: MARGIN_X, y, size: BODY, font: bold, color: INK });
  page.drawText(':', { x: MARGIN_X + 72, y, size: BODY, font: bold, color: INK });
  let by = y;
  const branchIndent = MARGIN_X + 82;
  const branchMaxW = PAGE_W - branchIndent - MARGIN_X;
  if (f.branchLines.length) {
    for (const raw of f.branchLines) {
      for (const line of wrapText(font, raw, BODY, branchMaxW, 2)) {
        page.drawText(line, { x: branchIndent, y: by, size: BODY, font, color: INK });
        by -= LINE_H;
      }
    }
  }
  y = Math.min(y - LINE_H, by) - 10;

  const exportMeta: Array<{ left: MetaRow; right: MetaRow }> = [
    { left: ['D/O No.', f.doNo], right: ['Agent', f.agent] },
    { left: ['Date', f.docDate], right: ['Line', f.line] },
    { left: ['Validity', f.validity], right: ['Load Port', f.loadPort] },
    { left: ['Booking No.', f.bookingNo], right: ['Discharge Port', f.dischargePort] },
    { left: ['', ''], right: ['Final Destination', f.finalDest] },
    { left: ['Vessel', f.vessel], right: ['VIA No.', f.viaNo] },
    { left: ['ETA', f.eta], right: ['Roation Number', f.rotation] },
    { left: ['ETD', f.etd], right: ['Port cut off.', f.portCutoff] },
    { left: ['Stuffing Point', f.stuffing], right: ['List cut off.', f.listCutoff] },
    { left: ['Broker /CHA', f.broker], right: ['Shipper', f.shipper] },
    { left: ['Surveyor', f.surveyor], right: ['', ''] },
  ];
  y = drawMetaGrid(page, y, exportMeta, font, bold);

  page.drawText('To', { x: MARGIN_X, y, size: BODY, font: bold, color: INK });
  y -= LINE_H + 2;
  for (const line of wrapText(font, f.shipper, BODY, PAGE_W - MARGIN_X * 2, 4)) {
    page.drawText(line, { x: MARGIN_X + 4, y, size: BODY, font, color: INK });
    y -= LINE_H;
  }
  y -= 6;

  page.drawText('Dear Sir,', { x: MARGIN_X, y, size: BODY, font: bold, color: INK });
  y -= LINE_H;
  const deliverLine = `Kindly deliver the following container to`;
  page.drawText(deliverLine, { x: MARGIN_X + 8, y, size: BODY, font, color: INK });
  y -= LINE_H;
  if (f.containerSpec) {
    page.drawText(f.containerSpec, { x: MARGIN_X + 8, y, size: BODY, font: bold, color: INK });
    y -= LINE_H + 6;
  }

  page.drawText('Commodity', { x: MARGIN_X, y, size: BODY, font: bold, color: INK });
  page.drawText(':', { x: MARGIN_X + 52, y, size: BODY, font: bold, color: INK });
  for (const line of wrapText(font, f.commodity, BODY, PAGE_W - MARGIN_X * 2 - 60, 3)) {
    page.drawText(line, { x: MARGIN_X + 58, y, size: BODY, font, color: INK });
    y -= LINE_H;
  }
  y -= 2;
  page.drawText('Cargo Weight', { x: MARGIN_X, y, size: BODY, font: bold, color: INK });
  page.drawText(':', { x: MARGIN_X + 52, y, size: BODY, font: bold, color: INK });
  page.drawText(f.cargoWeight, { x: MARGIN_X + 58, y, size: BODY, font, color: INK });
  y -= LINE_H + 2;
  page.drawText('Other Details', { x: MARGIN_X, y, size: BODY, font: bold, color: INK });
  page.drawText(':', { x: MARGIN_X + 52, y, size: BODY, font: bold, color: INK });
  for (const line of wrapText(font, f.otherDetails, BODY, PAGE_W - MARGIN_X * 2 - 60, 3)) {
    page.drawText(line, { x: MARGIN_X + 58, y, size: BODY, font, color: INK });
    y -= LINE_H;
  }
  y -= 12;

  for (const line of EXPORT_SOUND_NOTE) {
    page.drawText(line, { x: MARGIN_X + 8, y, size: BODY, font, color: INK });
    y -= LINE_H;
  }
  y -= 8;
  page.drawText('Thanking You', { x: MARGIN_X + 8, y, size: BODY, font, color: INK });
  y -= 18;
  const signCompany = org.companyName || (!data.entityBound ? 'COMPANY' : '');
  if (signCompany) {
    page.drawText(signCompany.toUpperCase(), {
      x: MARGIN_X + 8,
      y,
      size: BODY,
      font: bold,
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
  matcher: (c: string) => boolean,
  variant: EdoVariant,
): Promise<Blob | null> {
  if (!matcher(code)) return null;
  if (variant === 'exportDo') return generateExportDo(code, data, options);
  return generateEdoVariant(code, variant, data, options);
}

export async function generateFgEDeliveryOrderPdf(
  code: string,
  data: InvoiceFormatPdfData,
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  return generateForVariant(code, data, options, isFgEDeliveryOrderCode, 'edo');
}

export async function generateFgEDeliveryOrderSeaFormat1Pdf(
  code: string,
  data: InvoiceFormatPdfData,
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  return generateForVariant(code, data, options, isFgEDeliveryOrderSeaFormat1Code, 'edoSeaFormat1');
}

export async function generateFgExportDeliveryOrderPdf(
  code: string,
  data: InvoiceFormatPdfData,
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  return generateForVariant(code, data, options, isFgExportDeliveryOrderCode, 'exportDo');
}

export async function generateFgEDeliveryOrderFamilyPdf(
  code: string,
  data: InvoiceFormatPdfData,
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  const variant = resolveVariant(code);
  if (!variant) return null;
  if (variant === 'exportDo') return generateExportDo(code, data, options);
  return generateEdoVariant(code, variant, data, options);
}