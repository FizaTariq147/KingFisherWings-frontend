import {
  PDFDocument,
  StandardFonts,
  rgb,
  degrees,
  type PDFFont,
  type PDFPage,
} from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { resolveCommercialPdfLogoUrl } from '../constants/reportBranding.constants';
import { getDeliveryOrderFormatUiLayout } from '../data/deliveryOrderFormatUiLayouts';
import { resolveReportOrgChrome } from './resolveReportOrgChrome';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const DELIVERY_ORDER_AIR_JASPER_CODE = 'DELIVERY_ORDER_AIR_JASPER_REPORT_FORMAT';

/** Portrait A4 matching Fresa delivery-order-air-jasper sample UI/colors. */
const PAGE_W = 595;
const PAGE_H = 842;
const BORDER = 20;
const MARGIN_X = 28;
const NAVY = rgb(15 / 255, 77 / 255, 150 / 255);
const INK = rgb(0.06, 0.06, 0.06);
const MUTED = rgb(0.35, 0.35, 0.35);
const RULE = rgb(0, 0, 0);
const WATERMARK = rgb(0.72, 0.72, 0.72);
const ELLIPSIS = '...';
const BODY = 8;
const META = 8.5;
const HDR = 7.5;
const LINE_H = 10;
const PAD_X = 4;
const PAD_Y = 4;
const MAX_LINES = 14;
const LOGO_MAX_H = 42;
const LOGO_MAX_W = 100;
const FOOTER_H = 22;
const TITLE_SIZE = 14;

const FLIGHT_HEADERS = [
  'IGM NO',
  'FLIGHT NAME',
  'FLIGHT NO',
  'ETA DATE',
  'GROSS WEIGHT',
] as const;
const FLIGHT_SHARES = [0.18, 0.28, 0.16, 0.18, 0.2] as const;

export function isDeliveryOrderAirJasperCode(code: string): boolean {
  const needle = code.trim().toUpperCase();
  if (!needle) return false;
  if (needle === DELIVERY_ORDER_AIR_JASPER_CODE) return true;
  if (needle === 'FG_DELIVERY_ORDER_AIR_RPM_REF_377') return true;
  const twenty = needle.match(/^(.*_REPORT)_(\d+)FORMAT$/);
  if (twenty && `${twenty[1]}_FORMAT` === DELIVERY_ORDER_AIR_JASPER_CODE) return true;
  return needle.replace(/_20FORMAT$/, '_FORMAT') === DELIVERY_ORDER_AIR_JASPER_CODE;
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
          const piece = truncateToWidth(font, rest.slice(0, take), size, maxWidth);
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

function buildCommodity(data: InvoiceFormatPdfData): string {
  const raw = safePdfText(data.commodity || '', '').trim();
  if (!raw) {
    return data.entityBound
      ? ''
      : 'STC: VALVE MATERIALS FOR MACHINERY PARTS FREIGHT PREPAID ALL DESTINATION CHARGES ARE CONSIGNEE\'S ACCOUNT';
  }
  return /^STC:/i.test(raw) ? raw : `STC: ${raw}`;
}

function splitFlight(raw: string): { name: string; no: string } {
  const t = raw.trim();
  if (!t) return { name: '', no: '' };
  const m = t.match(/^(.+?)\s*\/\s*(.+)$/);
  if (m) return { name: m[1]!.trim(), no: m[2]!.trim() };
  const parts = t.split(/\s+/);
  if (parts.length >= 2) {
    return { name: parts[0]!, no: parts.slice(1).join(' ') };
  }
  return { name: t, no: '' };
}

type FaceModel = {
  companyName: string;
  companyAddress: string;
  companyPhone: string;
  companyEmail: string;
  companyWeb: string;
  attention: string;
  doNo: string;
  date: string;
  deliverTo: string;
  igmNo: string;
  flightName: string;
  flightNo: string;
  eta: string;
  grossWeight: string;
  hawbNo: string;
  mawbNo: string;
  packages: string;
  goods: string;
  remarks: string;
  printedBy: string;
  printedDate: string;
};

/**
 * Dynamic Delivery Order Air Jasper — same black-line UI as Fresa sample with
 * growing cells so parties/goods are not truncated. Two pages: ORIGINAL + DUPLICATE.
 */
export async function generateDeliveryOrderAirJasperPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isDeliveryOrderAirJasperCode(code)) return null;

  const layout = getDeliveryOrderFormatUiLayout(code);
  const demo = layout?.demo;
  const demoGrid = demo?.fieldGrid;

  let orgChrome: Awaited<ReturnType<typeof resolveReportOrgChrome>> | null = null;
  try {
    orgChrome = await resolveReportOrgChrome();
  } catch {
    orgChrome = null;
  }

  const companyName = safePdfText(
    data.companyName?.trim() || orgChrome?.company?.trim() || '',
    '',
  );
  const companyAddress = safePdfText(
    data.companyAddress?.trim() || orgChrome?.address?.trim() || '',
    '',
  );
  const companyPhone = safePdfText(
    data.companyPhone?.trim() || orgChrome?.phone?.trim() || '',
    '',
  );
  const companyEmail = safePdfText(
    data.companyEmail?.trim() || orgChrome?.email?.trim() || '',
    '',
  );
  const companyWeb = safePdfText(
    data.companyWeb?.trim() || orgChrome?.web?.trim() || '',
    '',
  );
  const logoUrl =
    options.logoUrl?.trim() ||
    data.logoUrl?.trim() ||
    orgChrome?.logoUrl?.trim() ||
    resolveCommercialPdfLogoUrl() ||
    undefined;

  const flightRaw =
    pickField(data, demoGrid, [/Flight/i], data.vesselFlight) ||
    (!data.entityBound ? 'EK / 176' : '');
  const flight = splitFlight(flightRaw);
  if (!flight.name && !data.entityBound) {
    flight.name = pickField(data, demoGrid, [/Carrier|Airline|Flight Name/i], data.carrier) || 'EK';
  }
  if (!flight.no && !data.entityBound) flight.no = '176';

  const deliverTo =
    safePdfText(data.billToName || '', '').trim() ||
    (data.consigneeLines || []).map((l) => safePdfText(l, '').trim()).filter(Boolean)[0] ||
    (data.entityBound ? '' : 'BABU SECTOR PTLTD');

  const pcs = safePdfText(data.pieces || '', '');
  const packages = pcs
    ? /\bPACKAGES?\b/i.test(pcs)
      ? pcs
      : `${pcs} PACKAGES`
    : data.entityBound
      ? ''
      : '5 PACKAGES';

  const model: FaceModel = {
    companyName,
    companyAddress,
    companyPhone,
    companyEmail,
    companyWeb,
    attention: pickField(data, demoGrid, [/Attention/i]) || '',
    doNo:
      pickField(data, demoGrid, [/DO No|Delivery Order/i], data.invoiceNo || data.jobNumber) ||
      (!data.entityBound ? '1900003' : ''),
    date:
      pickField(data, demoGrid, [/^DATE$/i], data.invoiceDate || data.eta) ||
      (!data.entityBound ? '19-FEB-19' : ''),
    deliverTo,
    igmNo:
      pickField(data, demoGrid, [/IGM/i], data.igmNo) || (!data.entityBound ? '9876777' : ''),
    flightName:
      flight.name ||
      pickField(data, demoGrid, [/Flight Name|Carrier|Airline/i], data.carrier) ||
      (!data.entityBound ? 'EK' : ''),
    flightNo: flight.no || (!data.entityBound ? '176' : ''),
    eta:
      pickField(data, demoGrid, [/^ETA/i], data.eta) || (!data.entityBound ? '19-FEB-19' : ''),
    grossWeight:
      pickField(data, demoGrid, [/Gross Weight|Weight/i], data.grossWeight) ||
      (!data.entityBound ? '375.000' : ''),
    hawbNo:
      pickField(data, demoGrid, [/HAWB/i], data.hawbNo || data.hblNo) ||
      (!data.entityBound ? 'AWB91384768' : ''),
    mawbNo:
      pickField(data, demoGrid, [/MAWB|MBL/i], data.mawbNo) ||
      (!data.entityBound ? 'MAWB98777777' : ''),
    packages,
    goods: buildCommodity(data),
    remarks: safePdfText(data.remarks || '', '').trim() || (!data.entityBound ? 'VALVES' : ''),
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

  const copies = ['ORIGINAL', 'DUPLICATE'] as const;
  copies.forEach((copyLabel, pageIndex) => {
    paintPage(pdf.addPage([PAGE_W, PAGE_H]), {
      model,
      font,
      bold,
      logo,
      copyLabel,
      pageIndex,
      pageCount: copies.length,
    });
  });

  const bytes = await pdf.save();
  return new Blob([bytes], { type: 'application/pdf' });
}

function paintPage(
  page: PDFPage,
  args: {
    model: FaceModel;
    font: PDFFont;
    bold: PDFFont;
    logo: Awaited<ReturnType<typeof embedOrganizationPdfLogo>>;
    copyLabel: string;
    pageIndex: number;
    pageCount: number;
  },
) {
  const { model, font, bold, logo, copyLabel, pageIndex, pageCount } = args;
  const contentW = PAGE_W - MARGIN_X * 2;
  const flightW = FLIGHT_SHARES.map((s) => contentW * s);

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

  const companyMaxW = Math.min(270, contentW * 0.48);
  const right = PAGE_W - MARGIN_X;
  let ry = y - 2;
  if (model.companyName) {
    const name = truncateToWidth(bold, model.companyName.toUpperCase(), 11, companyMaxW);
    page.drawText(name, {
      x: right - measure(bold, name, 11),
      y: ry - 11,
      size: 11,
      font: bold,
      color: NAVY,
    });
    ry -= 13;
  }
  for (const line of wrapText(
    font,
    [model.companyAddress, model.companyWeb ? `WEB : ${model.companyWeb}` : '']
      .filter(Boolean)
      .join('\n'),
    7,
    companyMaxW,
    3,
  )) {
    page.drawText(line, {
      x: right - measure(font, line, 7),
      y: ry - 7,
      size: 7,
      font,
      color: MUTED,
    });
    ry -= 9;
  }
  for (const raw of [
    model.companyPhone ? `PHONE: ${model.companyPhone}` : '',
    model.companyEmail ? `EMAIL: ${model.companyEmail}` : '',
  ].filter(Boolean)) {
    const line = truncateToWidth(font, raw, 7, companyMaxW);
    page.drawText(line, {
      x: right - measure(font, line, 7),
      y: ry - 7,
      size: 7,
      font,
      color: MUTED,
    });
    ry -= 9;
  }
  y = Math.min(y - (logo.image ? logoDrawH : 0), ry) - 8;

  // Title box
  const titleH = 22;
  page.drawRectangle({
    x: MARGIN_X,
    y: y - titleH,
    width: contentW,
    height: titleH,
    borderColor: RULE,
    borderWidth: 1,
  });
  const title = 'DELIVERY ORDER';
  page.drawText(title, {
    x: MARGIN_X + (contentW - measure(bold, title, TITLE_SIZE)) / 2,
    y: y - titleH + (titleH - TITLE_SIZE) / 2,
    size: TITLE_SIZE,
    font: bold,
    color: INK,
  });
  y -= titleH + 14;

  // Attention | DO NO / DATE
  const leftCol = MARGIN_X;
  const rightMetaX = MARGIN_X + contentW * 0.58;
  page.drawText('ATTENTION', {
    x: leftCol,
    y,
    size: META,
    font: bold,
    color: INK,
  });
  page.drawText(':', {
    x: leftCol + 78,
    y,
    size: META,
    font: bold,
    color: INK,
  });
  if (model.attention) {
    const attLines = wrapText(font, model.attention, META, contentW * 0.4, 2);
    attLines.forEach((line, i) => {
      page.drawText(line, {
        x: leftCol + 90,
        y: y - i * (META + 1),
        size: META,
        font,
        color: INK,
      });
    });
  }

  page.drawText('DO NO', {
    x: rightMetaX,
    y,
    size: META,
    font: bold,
    color: INK,
  });
  page.drawText(':', {
    x: rightMetaX + 48,
    y,
    size: META,
    font: bold,
    color: INK,
  });
  page.drawText(truncateToWidth(font, model.doNo, META, contentW * 0.28), {
    x: rightMetaX + 58,
    y,
    size: META,
    font,
    color: INK,
  });
  y -= META + 6;
  page.drawText('DATE', {
    x: rightMetaX,
    y,
    size: META,
    font: bold,
    color: INK,
  });
  page.drawText(':', {
    x: rightMetaX + 48,
    y,
    size: META,
    font: bold,
    color: INK,
  });
  page.drawText(truncateToWidth(font, model.date, META, contentW * 0.28), {
    x: rightMetaX + 58,
    y,
    size: META,
    font,
    color: INK,
  });
  y -= 22;

  const deliverLabel = 'DELIVER TO MESSERS : ';
  page.drawText(deliverLabel, {
    x: MARGIN_X,
    y,
    size: META,
    font: bold,
    color: INK,
  });
  const deliverLines = wrapText(
    font,
    model.deliverTo,
    META,
    contentW - measure(bold, deliverLabel, META) - 4,
    4,
  );
  deliverLines.forEach((line, i) => {
    page.drawText(line, {
      x: MARGIN_X + measure(bold, deliverLabel, META),
      y: y - i * (META + 2),
      size: META,
      font,
      color: INK,
    });
  });
  y -= Math.max(1, deliverLines.length) * (META + 2) + 10;

  const instr = 'OR ORDER THE FULL PACKAGE WHICH ARRIVED ON THE BELOW FLIGHT:';
  page.drawText(instr, {
    x: MARGIN_X,
    y,
    size: BODY,
    font,
    color: INK,
  });
  y -= 16;

  // Flight table
  const paintHeader = (headers: readonly string[], widths: number[], headerH: number) => {
    page.drawRectangle({
      x: MARGIN_X,
      y: y - headerH,
      width: contentW,
      height: headerH,
      borderColor: RULE,
      borderWidth: 0.85,
    });
    let x = MARGIN_X;
    headers.forEach((label, i) => {
      const w = widths[i]!;
      if (i > 0) {
        page.drawLine({
          start: { x, y: y - headerH },
          end: { x, y },
          thickness: 0.7,
          color: RULE,
        });
      }
      const tw = measure(bold, label, HDR);
      page.drawText(label, {
        x: x + Math.max(PAD_X, (w - tw) / 2),
        y: y - headerH + (headerH - HDR) / 2,
        size: HDR,
        font: bold,
        color: INK,
      });
      x += w;
    });
    y -= headerH;
  };

  const paintDataRow = (
    cells: string[],
    widths: number[],
    opts: { alignCenter?: boolean; boldLast?: boolean } = {},
  ) => {
    const cellLines = cells.map((cell, i) =>
      wrapText(font, cell, BODY, widths[i]! - PAD_X * 2, MAX_LINES),
    );
    const lineCount = Math.max(1, ...cellLines.map((l) => l.length || 1));
    const rowH = Math.max(PAD_Y * 2 + lineCount * LINE_H, 18);
    const bottom = y - rowH;
    page.drawRectangle({
      x: MARGIN_X,
      y: bottom,
      width: contentW,
      height: rowH,
      borderColor: RULE,
      borderWidth: 0.85,
    });
    let x = MARGIN_X;
    cellLines.forEach((lines, i) => {
      const w = widths[i]!;
      if (i > 0) {
        page.drawLine({
          start: { x, y: bottom },
          end: { x, y },
          thickness: 0.7,
          color: RULE,
        });
      }
      lines.forEach((line, li) => {
        const tw = measure(font, line, BODY);
        const tx = opts.alignCenter
          ? x + Math.max(PAD_X, (w - tw) / 2)
          : x + PAD_X;
        page.drawText(line, {
          x: tx,
          y: y - PAD_Y - BODY - li * LINE_H,
          size: BODY,
          font,
          color: INK,
        });
      });
      x += w;
    });
    y = bottom;
  };

  paintHeader(FLIGHT_HEADERS, flightW, 16);
  paintDataRow(
    [
      model.igmNo,
      model.flightName,
      model.flightNo,
      model.eta,
      model.grossWeight,
    ],
    flightW,
    { alignCenter: true },
  );
  y -= 12;

  // Vertical ORIGINAL / DUPLICATE watermark along left of body tables
  const wmSize = 22;
  const wm = copyLabel;
  page.drawText(wm, {
    x: MARGIN_X - 6,
    y: y - 40,
    size: wmSize,
    font: bold,
    color: WATERMARK,
    rotate: degrees(90),
  });

  // HAWB / MAWB / PCS block
  const labelW = contentW * 0.18;
  const valueW = contentW * 0.5;
  const pcsLabelW = contentW * 0.16;
  const pcsValueW = contentW - labelW - valueW - pcsLabelW;

  const hawbLines = wrapText(font, model.hawbNo, BODY, valueW - PAD_X * 2, 4);
  const mawbLines = wrapText(font, model.mawbNo, BODY, valueW - PAD_X * 2, 4);
  const pcsLines = wrapText(font, model.packages, BODY, pcsValueW - PAD_X * 2, 4);
  const hawbH = Math.max(18, PAD_Y * 2 + Math.max(1, hawbLines.length) * LINE_H);
  const mawbH = Math.max(18, PAD_Y * 2 + Math.max(1, mawbLines.length) * LINE_H);
  const pcsH = hawbH + mawbH;
  const blockTop = y;
  const blockBottom = y - pcsH;

  page.drawRectangle({
    x: MARGIN_X,
    y: blockBottom,
    width: contentW,
    height: pcsH,
    borderColor: RULE,
    borderWidth: 0.85,
  });
  // horizontal mid
  page.drawLine({
    start: { x: MARGIN_X, y: blockTop - hawbH },
    end: { x: MARGIN_X + labelW + valueW, y: blockTop - hawbH },
    thickness: 0.7,
    color: RULE,
  });
  // verticals
  let vx = MARGIN_X + labelW;
  page.drawLine({
    start: { x: vx, y: blockBottom },
    end: { x: vx, y: blockTop },
    thickness: 0.7,
    color: RULE,
  });
  vx += valueW;
  page.drawLine({
    start: { x: vx, y: blockBottom },
    end: { x: vx, y: blockTop },
    thickness: 0.7,
    color: RULE,
  });
  vx += pcsLabelW;
  page.drawLine({
    start: { x: vx, y: blockBottom },
    end: { x: vx, y: blockTop },
    thickness: 0.7,
    color: RULE,
  });

  const paintLabelCell = (label: string, top: number, h: number) => {
    page.drawText(label, {
      x: MARGIN_X + PAD_X,
      y: top - PAD_Y - BODY,
      size: BODY,
      font: bold,
      color: INK,
    });
    void h;
  };
  paintLabelCell('HAWB NO', blockTop, hawbH);
  hawbLines.forEach((line, i) => {
    page.drawText(line, {
      x: MARGIN_X + labelW + PAD_X,
      y: blockTop - PAD_Y - BODY - i * LINE_H,
      size: BODY,
      font,
      color: INK,
    });
  });
  paintLabelCell('MAWB NO', blockTop - hawbH, mawbH);
  mawbLines.forEach((line, i) => {
    page.drawText(line, {
      x: MARGIN_X + labelW + PAD_X,
      y: blockTop - hawbH - PAD_Y - BODY - i * LINE_H,
      size: BODY,
      font,
      color: INK,
    });
  });

  page.drawText('NO OF PCS', {
    x: MARGIN_X + labelW + valueW + PAD_X,
    y: blockTop - PAD_Y - BODY,
    size: BODY,
    font: bold,
    color: INK,
  });
  pcsLines.forEach((line, i) => {
    page.drawText(line, {
      x: MARGIN_X + labelW + valueW + pcsLabelW + PAD_X,
      y: blockTop - PAD_Y - BODY - i * LINE_H,
      size: BODY,
      font,
      color: INK,
    });
  });
  y = blockBottom - 12;

  // Description + Remarks as labeled growing rows
  const paintLabeledRow = (label: string, value: string) => {
    const labelCol = contentW * 0.28;
    const valCol = contentW - labelCol;
    const lines = wrapText(font, value, BODY, valCol - PAD_X * 2, MAX_LINES);
    const rowH = Math.max(22, PAD_Y * 2 + Math.max(1, lines.length) * LINE_H);
    const bottom = y - rowH;
    page.drawRectangle({
      x: MARGIN_X,
      y: bottom,
      width: contentW,
      height: rowH,
      borderColor: RULE,
      borderWidth: 0.85,
    });
    page.drawLine({
      start: { x: MARGIN_X + labelCol, y: bottom },
      end: { x: MARGIN_X + labelCol, y },
      thickness: 0.7,
      color: RULE,
    });
    page.drawText(label, {
      x: MARGIN_X + PAD_X,
      y: y - PAD_Y - BODY,
      size: BODY,
      font: bold,
      color: INK,
    });
    lines.forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN_X + labelCol + PAD_X,
        y: y - PAD_Y - BODY - i * LINE_H,
        size: BODY,
        font,
        color: INK,
      });
    });
    y = bottom;
  };

  paintLabeledRow('DESCRIPTION OF GOODS', model.goods);
  paintLabeledRow('REMARKS', model.remarks);
  y -= 28;

  const forLine = model.companyName
    ? `For ${model.companyName}`
    : 'For the Company';
  page.drawText(forLine, {
    x: MARGIN_X,
    y,
    size: META,
    font: bold,
    color: INK,
  });
  y -= 40;

  page.drawText('Import Manager', {
    x: MARGIN_X,
    y,
    size: BODY,
    font,
    color: INK,
  });
  page.drawText('Receiver Signature', {
    x: PAGE_W - MARGIN_X - measure(font, 'Receiver Signature', BODY),
    y,
    size: BODY,
    font,
    color: INK,
  });
  y -= 12;
  page.drawText('As Agent Only', {
    x: MARGIN_X,
    y,
    size: BODY,
    font,
    color: MUTED,
  });

  // Footer
  const footerY = BORDER + 6;
  const footerParts = [
    `Printed By : ${model.printedBy || '—'}`,
    `Printed Date : ${model.printedDate || '—'}`,
    'Powered By : KingFisher Wings',
    `Page ${pageIndex + 1} of ${pageCount}`,
  ];
  const gap = contentW / footerParts.length;
  footerParts.forEach((part, i) => {
    const text = truncateToWidth(font, part, 6.5, gap - 6);
    page.drawText(text, {
      x: MARGIN_X + i * gap,
      y: footerY,
      size: 6.5,
      font,
      color: MUTED,
    });
  });
}
