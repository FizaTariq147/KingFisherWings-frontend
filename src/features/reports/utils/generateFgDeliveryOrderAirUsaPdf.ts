import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage, type PDFImage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { resolveCommercialPdfLogoUrl } from '../constants/reportBranding.constants';
import { getDeliveryOrderFormatUiLayout } from '../data/deliveryOrderFormatUiLayouts';
import { resolveReportOrgChrome } from './resolveReportOrgChrome';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const FG_DELIVERY_ORDER_AIR_USA_CODE = 'FG_DELIVERY_ORDER_AIR_USA';
export const FG_DELIVERY_ORDER_AIR_USA_RPM_REF_650_CODE =
  'FG_DELIVERY_ORDER_AIR_USA_RPM_REF_650';

const PAGE_W = 595;
const PAGE_H = 842;
const BORDER = 18;
const MARGIN_X = 32;
const NAVY = rgb(15 / 255, 77 / 255, 150 / 255);
const PANEL = rgb(235 / 255, 240 / 255, 244 / 255);
const INK = rgb(0.08, 0.08, 0.08);
const MUTED = rgb(0.28, 0.28, 0.28);
const RULE = rgb(0.15, 0.15, 0.15);
const ELLIPSIS = '...';
const BODY = 7.5;
const META = 8;
const HDR = 6.5;
const LINE_H = 9.5;
const PAD_X = 2;
const PAD_Y = 3;
const MAX_LINES = 10;
const LOGO_MAX_H = 40;
const LOGO_MAX_W = 95;
const TITLE_SIZE = 13;

const CARGO_HEADERS = [
  'Description, Markings, Class',
  'Weight',
  'Unit Measure',
  'No. Pkgs',
  'Amount',
] as const;
const CARGO_SHARES = [0.36, 0.14, 0.14, 0.18, 0.18] as const;

export function isFgDeliveryOrderAirUsaCode(code: string): boolean {
  const needle = code.trim().toUpperCase();
  if (!needle) return false;
  if (needle === FG_DELIVERY_ORDER_AIR_USA_CODE) return true;
  if (needle === FG_DELIVERY_ORDER_AIR_USA_RPM_REF_650_CODE) return true;
  return (
    needle.includes('DELIVERY_ORDER') &&
    needle.includes('AIR') &&
    needle.includes('USA')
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

type FaceModel = {
  companyName: string;
  companyAddress: string;
  companyPhone: string;
  companyEmail: string;
  companyWeb: string;
  toParty: string;
  doDate: string;
  doNo: string;
  pickUpFrom: string;
  deliverTo: string;
  poNo: string;
  perRef: string;
  deliveryDate: string;
  marks: string;
  weight: string;
  unitMeasure: string;
  pkgs: string;
  amount: string;
  commodity: string;
  flightNo: string;
  hawb: string;
  mawb: string;
  airline: string;
  printedBy: string;
  printedDate: string;
};

/**
 * FG Delivery Order Air USA (rpm_ref_650) — org letterhead, TO + DELIVERY ORDER,
 * Pick Up|Deliver To, 5-col cargo with growing wrap, schedule/flight meta.
 * Single page. Layout unchanged.
 */
export async function generateFgDeliveryOrderAirUsaPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isFgDeliveryOrderAirUsaCode(code)) return null;

  const layout =
    getDeliveryOrderFormatUiLayout(FG_DELIVERY_ORDER_AIR_USA_CODE) ||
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

  const model: FaceModel = {
    companyName,
    companyAddress,
    companyPhone,
    companyEmail,
    companyWeb,
    toParty: partyBlock(data.notifyLines || data.consigneeLines, '', data.entityBound),
    doDate:
      pickField(data, demoGrid, [/DO Date|Date/i], data.invoiceDate) ||
      (!data.entityBound ? '17-MAY-23' : ''),
    doNo:
      pickField(data, demoGrid, [/DO No|D\/O No/i], data.invoiceNo) || '',
    pickUpFrom: partyBlock(data.shipperLines, '', data.entityBound),
    deliverTo: partyBlock(
      data.consigneeLines?.length
        ? data.consigneeLines
        : data.billToName
          ? [data.billToName, data.billToAddress || ''].filter(Boolean)
          : undefined,
      '',
      data.entityBound,
    ),
    poNo: pickField(data, demoGrid, [/^PO/i], '') || '',
    perRef:
      pickField(data, demoGrid, [/per Ref|Shipment Ref|Ref/i], data.shipmentNumber) || '',
    deliveryDate: pickField(data, demoGrid, [/Delivery Date/i], data.eta) || '',
    marks: safePdfText(data.marks || '', data.entityBound ? '' : 'NIL MARKS'),
    weight: safePdfText(data.grossWeight || '', data.entityBound ? '' : '18,000.000'),
    unitMeasure: !data.entityBound ? 'K' : '',
    pkgs: safePdfText(data.pieces || '', data.entityBound ? '' : '125 PACKAGES'),
    amount: '',
    commodity: safePdfText(
      data.commodity || '',
      data.entityBound ? '' : 'STC: VALVE MATERIALS FOR MACHINERY PARTS',
    ),
    flightNo:
      pickField(
        data,
        demoGrid,
        [/Flight/i],
        data.vesselFlight || data.carrier,
      ) ||
      (!data.entityBound
        ? 'CMA CGM9887 ETD INMAA 29-JAN-19 ETA AEJEA 07-FEB-19'
        : ''),
    hawb:
      pickField(data, demoGrid, [/HAWB|HBL/i], data.hawbNo || data.hblNo) ||
      (!data.entityBound ? 'PLMAAJEA00081' : ''),
    mawb:
      pickField(data, demoGrid, [/MAWB|MBL/i], data.mawbNo) ||
      (!data.entityBound ? 'MBLCOPY87667888' : ''),
    airline:
      pickField(data, demoGrid, [/Airline|Carrier/i], data.carrier) ||
      (!data.entityBound ? 'CMA CGM' : ''),
    printedBy: safePdfText(data.printedBy || '', ''),
    printedDate: safePdfText(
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
    ),
  };

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const logo = await embedOrganizationPdfLogo(pdf, logoUrl, {
    maxHeight: LOGO_MAX_H,
    allowProductFallback: true,
  });

  drawAirUsaPage(pdf.addPage([PAGE_W, PAGE_H]), {
    model,
    font,
    bold,
    logo,
  });

  const bytes = await pdf.save();
  return new Blob([bytes], { type: 'application/pdf' });
}

function drawAirUsaPage(
  page: PDFPage,
  args: {
    model: FaceModel;
    font: PDFFont;
    bold: PDFFont;
    logo: { image: PDFImage | null; width: number; height: number };
  },
) {
  const { model, font, bold, logo } = args;
  const contentW = PAGE_W - MARGIN_X * 2;
  const cargoW = CARGO_SHARES.map((s) => contentW * s);
  const halfW = contentW / 2;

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
  if (model.companyName) {
    const nameLines = wrapText(bold, model.companyName.toUpperCase(), 10, companyMaxW, 2);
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
  for (const raw of [
    model.companyAddress,
    model.companyPhone,
    model.companyEmail,
    model.companyWeb,
  ].filter(Boolean)) {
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

  page.drawText('TO :', {
    x: MARGIN_X,
    y,
    size: META,
    font: bold,
    color: INK,
  });
  const title = 'DELIVERY ORDER';
  page.drawText(title, {
    x: PAGE_W - MARGIN_X - measure(bold, title, TITLE_SIZE),
    y: y - 2,
    size: TITLE_SIZE,
    font: bold,
    color: INK,
  });
  y -= 14;
  if (model.toParty) {
    for (const line of wrapText(font, model.toParty, BODY, halfW - 10, 3)) {
      page.drawText(line, {
        x: MARGIN_X + 28,
        y,
        size: BODY,
        font,
        color: INK,
      });
      y -= LINE_H;
    }
  } else {
    y -= LINE_H;
  }

  const doMetaY = y + (model.toParty ? LINE_H * 2 : 0);
  page.drawText(`DO Date  ${model.doDate}`, {
    x: MARGIN_X + halfW + 20,
    y: doMetaY,
    size: BODY,
    font,
    color: INK,
  });
  page.drawText(`DO No  ${model.doNo}`, {
    x: MARGIN_X + halfW + 160,
    y: doMetaY,
    size: BODY,
    font,
    color: INK,
  });
  y -= 12;

  // Pick Up From | Deliver To
  page.drawText('Pick Up From', {
    x: MARGIN_X,
    y,
    size: BODY,
    font: bold,
    color: INK,
  });
  page.drawText('Deliver To', {
    x: MARGIN_X + halfW + 10,
    y,
    size: BODY,
    font: bold,
    color: INK,
  });
  y -= 11;
  const pickLines = wrapText(font, model.pickUpFrom, BODY, halfW - 8, 4);
  const delLines = wrapText(font, model.deliverTo, BODY, halfW - 8, 4);
  const partyH = Math.max(pickLines.length, delLines.length, 2) * LINE_H;
  pickLines.forEach((line, i) => {
    page.drawText(line, {
      x: MARGIN_X,
      y: y - i * LINE_H,
      size: BODY,
      font,
      color: INK,
    });
  });
  delLines.forEach((line, i) => {
    page.drawText(line, {
      x: MARGIN_X + halfW + 10,
      y: y - i * LINE_H,
      size: BODY,
      font,
      color: INK,
    });
  });
  y -= partyH + 8;

  page.drawText(`PO #  ${model.poNo}`, {
    x: MARGIN_X + halfW + 10,
    y,
    size: BODY,
    font,
    color: INK,
  });
  page.drawText(`per Ref #  ${model.perRef}`, {
    x: MARGIN_X + halfW + 100,
    y,
    size: BODY,
    font,
    color: INK,
  });
  page.drawText(`Delivery Date  ${model.deliveryDate}`, {
    x: MARGIN_X + halfW + 220,
    y,
    size: BODY,
    font,
    color: INK,
  });
  y -= 14;

  // Cargo table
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

  const cells = [
    model.marks,
    model.weight,
    model.unitMeasure,
    model.pkgs,
    model.amount,
  ];
  const wrapped = cells.map((cell, i) =>
    wrapText(font, cell, BODY, cargoW[i]! - PAD_X * 2, 4),
  );
  const rowH = PAD_Y * 2 + Math.max(1, ...wrapped.map((l) => l.length || 1)) * (BODY + 1.2);
  const heights = [headerH, rowH];
  {
    let cy = y - headerH;
    cells.forEach((cell, i) => {
      if (!cell) return;
      const lines = wrapText(font, cell, BODY, cargoW[i]! - PAD_X * 2, 4);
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

  for (const line of wrapText(font, model.commodity, BODY, contentW, 4)) {
    page.drawText(line, {
      x: MARGIN_X,
      y,
      size: BODY,
      font,
      color: INK,
    });
    y -= LINE_H;
  }
  y -= 8;

  page.drawText('PLEASE SCHEDULE APPOINTMENT :', {
    x: MARGIN_X,
    y,
    size: BODY,
    font: bold,
    color: INK,
  });
  y -= 12;
  page.drawText('Customs Clearence :', {
    x: MARGIN_X,
    y,
    size: BODY,
    font,
    color: INK,
  });
  page.drawText('Freight Release :', {
    x: MARGIN_X + halfW + 10,
    y,
    size: BODY,
    font,
    color: INK,
  });
  y -= 16;

  const flightLabelW = 70;
  const metaPairs: Array<[string, string]> = [
    ['Flight No.', model.flightNo],
    ['HAWB No.', model.hawb],
    ['MAWB No.', model.mawb],
    ['Forwarder', ''],
    ['Airline', model.airline],
  ];
  for (const [label, value] of metaPairs) {
    page.drawText(label, {
      x: MARGIN_X,
      y,
      size: BODY,
      font: bold,
      color: INK,
    });
    const lines = wrapText(font, value, BODY, contentW - flightLabelW - 8, 3);
    lines.forEach((line, li) => {
      page.drawText(line, {
        x: MARGIN_X + flightLabelW,
        y: y - li * LINE_H,
        size: BODY,
        font,
        color: INK,
      });
    });
    y -= Math.max(1, lines.length) * LINE_H + 2;
  }

  const footerY = BORDER + 8;
  const left = `Printed By : ${model.printedBy || '—'}`;
  const mid = `Printed Date : ${model.printedDate}`;
  const powered = 'Powered by KingFisher Wings';
  page.drawText(truncateToWidth(font, left, 7, contentW * 0.32), {
    x: MARGIN_X,
    y: footerY,
    size: 7,
    font,
    color: MUTED,
  });
  page.drawText(truncateToWidth(font, mid, 7, contentW * 0.3), {
    x: MARGIN_X + contentW * 0.32,
    y: footerY,
    size: 7,
    font,
    color: MUTED,
  });
  page.drawText(truncateToWidth(font, powered, 7, contentW * 0.38), {
    x: PAGE_W - MARGIN_X - measure(font, powered, 7),
    y: footerY,
    size: 7,
    font,
    color: MUTED,
  });
}
