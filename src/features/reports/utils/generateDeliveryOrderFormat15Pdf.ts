import { PDFDocument, StandardFonts, rgb, type PDFFont } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { resolveCommercialPdfLogoUrl } from '../constants/reportBranding.constants';
import { getDeliveryOrderFormatUiLayout } from '../data/deliveryOrderFormatUiLayouts';
import { resolveReportOrgChrome } from './resolveReportOrgChrome';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const DELIVERY_ORDER_FORMAT_15_CODE = 'DELIVERY_ORDER_REPORT_FORMAT_15';

/** Portrait A4 matching Fresa fg_delivery_order_format15 sample UI/colors. */
const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN_X = 36;
const NAVY = rgb(15 / 255, 77 / 255, 150 / 255);
const INK = rgb(0.06, 0.06, 0.06);
const MUTED = rgb(0.35, 0.35, 0.35);
const RULE = rgb(0, 0, 0);
const ELLIPSIS = '...';
const BODY = 8;
const META = 8.5;
const HDR = 8;
const LINE_H = 10;
const PAD_X = 4;
const PAD_Y = 5;
const MAX_LINES = 16;
const LOGO_MAX_H = 42;
const LOGO_MAX_W = 100;
const TITLE_SIZE = 14;
const LABEL_W = 110;

const TABLE_HEADERS = ['Marks & Numbers', 'Packages', 'Cargo Description'] as const;
const TABLE_SHARES = [0.28, 0.22, 0.5] as const;

export function isDeliveryOrderFormat15Code(code: string): boolean {
  const needle = code.trim().toUpperCase();
  if (!needle) return false;
  if (needle === DELIVERY_ORDER_FORMAT_15_CODE) return true;
  if (needle === 'FG_DELIVERY_ORDER_FORMAT15_RPM_REF_1089') return true;
  if (needle === 'FG_DELIVERY_ORDER_FORMAT_15') return true;
  const twenty = needle.match(/^(.*_REPORT)_(\d+)FORMAT$/);
  if (twenty && `${twenty[1]}_FORMAT` === DELIVERY_ORDER_FORMAT_15_CODE) return true;
  return needle.replace(/_20FORMAT$/, '_FORMAT') === DELIVERY_ORDER_FORMAT_15_CODE;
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

function partyFirstLine(lines: string[] | undefined): string {
  return (lines || []).map((l) => safePdfText(l, '').trim()).filter(Boolean)[0] || '';
}

function splitVessel(raw: string): { vessel: string; voy: string } {
  const t = raw.trim();
  if (!t) return { vessel: '', voy: '' };
  const m = t.match(/^(.+?)\s*\/\s*(.+)$/);
  if (m) return { vessel: m[1]!.trim(), voy: m[2]!.trim() };
  return { vessel: t, voy: '' };
}

function buildCargoDescription(data: InvoiceFormatPdfData): string {
  const parts: string[] = [];
  const commodity = safePdfText(data.commodity || '', '').trim();
  if (commodity) {
    parts.push(/^STC:/i.test(commodity) ? commodity : `STC: ${commodity}`);
  } else if (!data.entityBound) {
    parts.push(
      'STC: VALVE MATERIALS FOR MACHINERY PARTS FREIGHT PREPAID ALL DESTINATION CHARGES ARE CONSIGNEE\'S ACCOUNT',
    );
  }
  const gw = safePdfText(data.grossWeight || '', '').trim();
  if (gw) parts.push(`Gross weight: ${gw}`);
  else if (!data.entityBound) parts.push('Gross weight: 18000');
  const cbm = safePdfText(data.measurement || '', '').trim();
  if (cbm) parts.push(/^CBM/i.test(cbm) ? cbm : `CBM${cbm}`);
  else if (!data.entityBound) parts.push('CBM24');
  return parts.join('\n');
}

function buildMarks(data: InvoiceFormatPdfData): string {
  const marks = safePdfText(data.marks || '', '').trim();
  const container = safePdfText(data.containerNo || '', '').trim();
  if (marks || container) {
    return [container, marks].filter(Boolean).join('\n');
  }
  if (data.entityBound) return '';
  return "ABCU9877666 / 20' DC\nNIL MARKS";
}

/**
 * Dynamic Delivery Order Format-15 — same black-line UI as Fresa sample with
 * growing marks/packages/description cells so text is not truncated.
 */
export async function generateDeliveryOrderFormat15Pdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isDeliveryOrderFormat15Code(code)) return null;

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

  const vesselRaw =
    pickField(data, demoGrid, [/Vessel|Voyage/i], data.vesselFlight) ||
    (!data.entityBound ? 'EVERGREEN MARINE / 9887' : '');
  const { vessel, voy } = splitVessel(vesselRaw);

  const toName =
    safePdfText(data.billToName || '', '').trim() ||
    partyFirstLine(data.consigneeLines) ||
    (data.entityBound ? '' : 'AL NASER TRADING COMPANY LLC');

  const pcs = safePdfText(data.pieces || '', '');
  const packages = pcs
    ? /\bPACKAGES?\b/i.test(pcs)
      ? pcs
      : `${pcs} PACKAGES`
    : data.entityBound
      ? ''
      : '125 PACKAGES';

  const date =
    pickField(data, demoGrid, [/^Date$/i], data.invoiceDate || data.eta) ||
    (!data.entityBound ? '' : '');
  const doNo =
    pickField(data, demoGrid, [/No\.|DO No|Delivery Order/i], data.invoiceNo || data.jobNumber) ||
    (!data.entityBound ? '' : '');

  const metaRows: Array<[string, string]> = [
    [
      'VESSEL DETAILS',
      vessel ||
        pickField(data, demoGrid, [/Carrier|Vessel/i], data.carrier) ||
        (!data.entityBound ? 'EVERGREEN MARINE' : ''),
    ],
    [
      'VOY',
      voy ||
        pickField(data, demoGrid, [/Voy/i], data.voyageNo) ||
        (!data.entityBound ? '9887' : ''),
    ],
    [
      'POL',
      pickField(data, demoGrid, [/Port of Loading|POL/i], data.pol || data.portOfLoading) ||
        (!data.entityBound ? 'CHENNAI (EX MADRAS), INDIA' : ''),
    ],
    [
      'ETA',
      pickField(data, demoGrid, [/^ETA/i], data.eta) || (!data.entityBound ? '07-FEB-19' : ''),
    ],
    [
      'MBL No.',
      pickField(data, demoGrid, [/MBL|MAWB/i], data.mawbNo) ||
        (!data.entityBound ? 'MBLCOPY87667888' : ''),
    ],
    [
      'HBL',
      pickField(data, demoGrid, [/HBL|HAWB/i], data.hblNo || data.hawbNo) ||
        (!data.entityBound ? 'PLMAAJEA00081' : ''),
    ],
    [
      'STATUS',
      pickField(data, demoGrid, [/STATUS|Shipment Type|FCL|LCL/i], data.incoterm) ||
        (!data.entityBound ? 'FCL' : ''),
    ],
  ];

  const marks = buildMarks(data);
  const cargo = buildCargoDescription(data);
  const remarks = safePdfText(data.remarks || '', '').trim();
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

  const page = pdf.addPage([PAGE_W, PAGE_H]);
  const contentW = PAGE_W - MARGIN_X * 2;
  const tableW = TABLE_SHARES.map((s) => contentW * s);

  let y = PAGE_H - 28;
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

  const companyMaxW = Math.min(280, contentW * 0.5);
  const right = PAGE_W - MARGIN_X;
  let ry = y - 2;
  if (companyName) {
    const name = truncateToWidth(bold, companyName.toUpperCase(), 11, companyMaxW);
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
    [companyAddress, companyWeb ? `WEB : ${companyWeb}` : ''].filter(Boolean).join('\n'),
    7,
    companyMaxW,
    4,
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
    companyPhone ? `PHONE: ${companyPhone}` : '',
    companyEmail ? `EMAIL: ${companyEmail}` : '',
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
  y = Math.min(y - (logo.image ? logoDrawH : 0), ry) - 14;

  const title = 'DELIVERY ORDER';
  page.drawText(title, {
    x: MARGIN_X + (contentW - measure(bold, title, TITLE_SIZE)) / 2,
    y,
    size: TITLE_SIZE,
    font: bold,
    color: INK,
  });
  y -= 22;

  page.drawText('Date', { x: MARGIN_X, y, size: META, font, color: INK });
  page.drawText(':', { x: MARGIN_X + 42, y, size: META, font, color: INK });
  if (date) {
    page.drawText(truncateToWidth(font, date, META, 140), {
      x: MARGIN_X + 52,
      y,
      size: META,
      font,
      color: INK,
    });
  }
  const noX = MARGIN_X + contentW * 0.62;
  page.drawText('No', { x: noX, y, size: META, font, color: INK });
  page.drawText(':', { x: noX + 28, y, size: META, font, color: INK });
  if (doNo) {
    page.drawText(truncateToWidth(font, doNo, META, contentW * 0.3), {
      x: noX + 38,
      y,
      size: META,
      font,
      color: INK,
    });
  }
  y -= 20;

  const toLabel = 'TO :   ';
  page.drawText(toLabel, { x: MARGIN_X, y, size: META, font: bold, color: INK });
  const toLines = wrapText(font, toName, META, contentW - measure(bold, toLabel, META), 3);
  toLines.forEach((line, i) => {
    page.drawText(line, {
      x: MARGIN_X + measure(bold, toLabel, META),
      y: y - i * (META + 2),
      size: META,
      font,
      color: INK,
    });
  });
  y -= Math.max(1, toLines.length) * (META + 2) + 14;

  page.drawText('You are hereby authorized to release the undermentioned cargo to:', {
    x: MARGIN_X,
    y,
    size: BODY,
    font,
    color: INK,
  });
  y -= 14;
  // Dotted release line
  page.drawLine({
    start: { x: MARGIN_X + 24, y: y + 2 },
    end: { x: PAGE_W - MARGIN_X - 24, y: y + 2 },
    thickness: 0.6,
    color: RULE,
    dashArray: [1.5, 2],
  });
  y -= 18;

  for (const [label, value] of metaRows) {
    const labelText = label;
    const labelTw = measure(bold, labelText, META);
    page.drawText(labelText, {
      x: MARGIN_X + LABEL_W - labelTw,
      y,
      size: META,
      font: bold,
      color: INK,
    });
    const valLines = wrapText(font, value, META, contentW - LABEL_W - 12, 3);
    valLines.forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN_X + LABEL_W + 10,
        y: y - i * (META + 1.5),
        size: META,
        font,
        color: INK,
      });
    });
    y -= Math.max(1, valLines.length) * (META + 1.5) + 4;
  }
  y -= 8;

  // Cargo table
  const headerH = 18;
  page.drawRectangle({
    x: MARGIN_X,
    y: y - headerH,
    width: contentW,
    height: headerH,
    borderColor: RULE,
    borderWidth: 0.9,
  });
  let hx = MARGIN_X;
  TABLE_HEADERS.forEach((label, i) => {
    const w = tableW[i]!;
    if (i > 0) {
      page.drawLine({
        start: { x: hx, y: y - headerH },
        end: { x: hx, y },
        thickness: 0.7,
        color: RULE,
      });
    }
    const tw = measure(bold, label, HDR);
    page.drawText(label, {
      x: hx + Math.max(PAD_X, (w - tw) / 2),
      y: y - headerH + (headerH - HDR) / 2,
      size: HDR,
      font: bold,
      color: INK,
    });
    hx += w;
  });
  y -= headerH;

  const cargoBody = remarks ? `${cargo}\n${remarks}` : cargo;
  const cellTexts = [marks, packages, cargoBody];
  const cellLines = cellTexts.map((cell, i) =>
    wrapText(font, cell, BODY, tableW[i]! - PAD_X * 2, MAX_LINES),
  );
  const lineCount = Math.max(1, ...cellLines.map((l) => l.length || 1));
  const rowH = Math.max(PAD_Y * 2 + lineCount * LINE_H, 56);
  const bottom = y - rowH;
  page.drawRectangle({
    x: MARGIN_X,
    y: bottom,
    width: contentW,
    height: rowH,
    borderColor: RULE,
    borderWidth: 0.9,
  });
  let dx = MARGIN_X;
  cellLines.forEach((lines, i) => {
    const w = tableW[i]!;
    if (i > 0) {
      page.drawLine({
        start: { x: dx, y: bottom },
        end: { x: dx, y },
        thickness: 0.7,
        color: RULE,
      });
    }
    lines.forEach((line, li) => {
      const tw = measure(font, line, BODY);
      const tx = i === 1 ? dx + Math.max(PAD_X, (w - tw) / 2) : dx + PAD_X;
      page.drawText(line, {
        x: tx,
        y: y - PAD_Y - BODY - li * LINE_H,
        size: BODY,
        font,
        color: INK,
      });
    });
    dx += w;
  });
  y = bottom - 16;

  const note =
    'NOTE : This Delivery Order is subject to all the conditions and exceptions Of the relative Bill of Lading';
  for (const line of wrapText(font, note, BODY, contentW, 3)) {
    page.drawText(line, {
      x: MARGIN_X,
      y,
      size: BODY,
      font: bold,
      color: INK,
    });
    y -= BODY + 3;
  }
  y -= 28;

  page.drawText('RELEASED TO:', {
    x: MARGIN_X,
    y,
    size: META,
    font: bold,
    color: INK,
  });

  const rightBlockX = MARGIN_X + contentW * 0.48;
  const rightBlockW = contentW * 0.52;
  const rightLines = [
    "Subject to vessel's safe arrival",
    'Landing charges to be collected before delivery',
    '',
    companyName ? `${companyName} As Agents Only` : 'As Agents Only',
    '',
    '',
    'AUTHORISED SIGNATORY',
  ];
  let ry2 = y;
  rightLines.forEach((line) => {
    if (!line) {
      ry2 -= 10;
      return;
    }
    const useBold = /As Agents Only|AUTHORISED/i.test(line);
    const f = useBold ? bold : font;
    const wrapped = wrapText(f, line, BODY, rightBlockW, 2);
    wrapped.forEach((wline) => {
      page.drawText(wline, {
        x: rightBlockX + (rightBlockW - measure(f, wline, BODY)) / 2,
        y: ry2,
        size: BODY,
        font: f,
        color: INK,
      });
      ry2 -= BODY + 3;
    });
  });

  // Footer
  const footerY = 28;
  const footerParts = [
    `Printed By : ${printedBy || '—'}`,
    `Printed Date : ${printedDate || '—'}`,
    'Powered By : KingFisher Wings',
    'Page 1 of 1',
  ];
  const gap = contentW / footerParts.length;
  footerParts.forEach((part, i) => {
    const text = truncateToWidth(font, part, 6.5, gap - 4);
    page.drawText(text, {
      x: MARGIN_X + i * gap,
      y: footerY,
      size: 6.5,
      font,
      color: MUTED,
    });
  });

  const bytes = await pdf.save();
  return new Blob([bytes], { type: 'application/pdf' });
}
