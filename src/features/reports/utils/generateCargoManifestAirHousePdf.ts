import { PDFDocument, StandardFonts, rgb, type PDFFont } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { resolveCommercialPdfLogoUrl } from '../constants/reportBranding.constants';
import { getOtherReportsFormatUiLayout } from '../data/otherReportsFormatUiLayouts';
import { resolveReportOrgChrome } from './resolveReportOrgChrome';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const CARGO_MANIFEST_AIR_HOUSE_CODE = 'CARGO_MANIFEST_AIR_HOUSE_REPORT_FORMAT';

/** Portrait A4 matching Fresa cargo-manifest-air-house sample. */
const PAGE_W = 594;
const PAGE_H = 841.9;
const BORDER_INSET = 14;
const MARGIN_X = 28;
const NAVY = rgb(0.055, 0.302, 0.584);
const TITLE_BLUE = rgb(0.12, 0.42, 0.7);
const HEADER_BLUE = rgb(0.55, 0.78, 0.95);
const ORANGE = rgb(0.965, 0.635, 0.106);
const RED = rgb(0.871, 0.122, 0.145);
const INK = rgb(0.08, 0.08, 0.08);
const MUTED = rgb(0.35, 0.35, 0.35);
const RULE = rgb(0.12, 0.12, 0.12);
const WHITE = rgb(1, 1, 1);
const FOOTER_H = 18;
const ELLIPSIS = '...';
const BODY = 8;
const META = 8;
const HDR = 7.5;
const LINE_H = 10;
const PAD_X = 4;
const PAD_Y = 4;
const MAX_LINES = 14;
const LOGO_MAX_H = 42;
const LOGO_MAX_W = 100;

const GOODS_HEADERS = ['Goods Description', 'No of Pkgs', 'G.Weight', 'V.Weight'] as const;
const GOODS_SHARES = [0.52, 0.14, 0.17, 0.17] as const;

const TERMS =
  'Please send the report to POL office/agent within 24 hours of unpacking the cargo.';

export function isCargoManifestAirHouseCode(code: string): boolean {
  const needle = code.trim().toUpperCase();
  if (!needle) return false;
  if (needle === CARGO_MANIFEST_AIR_HOUSE_CODE) return true;
  const twenty = needle.match(/^(.*_REPORT)_(\d+)FORMAT$/);
  if (twenty && `${twenty[1]}_FORMAT` === CARGO_MANIFEST_AIR_HOUSE_CODE) return true;
  return needle.replace(/_20FORMAT$/, '_FORMAT') === CARGO_MANIFEST_AIR_HOUSE_CODE;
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

function partyLines(lines: string[] | undefined): string {
  return (lines || []).map((l) => safePdfText(l, '').trim()).filter(Boolean).join('\n');
}

function withDate(value: string, date: string): string {
  const v = value.trim();
  const d = date.trim();
  if (v && d) return `${v} / ${d}`;
  return v || d;
}

function buildCommodity(data: InvoiceFormatPdfData): string {
  const raw = safePdfText(data.commodity || '', '').trim();
  if (!raw) return data.entityBound ? '' : 'STC: PAPER CUPS';
  return /^STC:/i.test(raw) ? raw : `STC: ${raw}`;
}

/**
 * Dynamic Cargo Manifest Air House:
 * blue HAWB title, party + meta grids with growing cells, goods table,
 * remarks/terms, colorful footer — no measured clip/overlap.
 */
export async function generateCargoManifestAirHousePdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isCargoManifestAirHouseCode(code)) return null;

  const layout = getOtherReportsFormatUiLayout(code);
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

  const hawb = pickField(
    data,
    demoGrid,
    [/HAWB|HBL/i],
    data.hawbNo || data.hblNo || data.jobNumber,
  );
  const jobDate = safePdfText(data.invoiceDate || data.etd || '', '');
  const shipper =
    partyLines(data.shipperLines) ||
    (data.entityBound
      ? ''
      : (demo?.partyLeft?.lines || []).join('\n') ||
        'BABU SECTOR PTLTD\n144/78B GKM TOWERS\nMUTHUSAMY STREET, NEAR A2B SIGNAL, NEELANKARAI\nCHENNAI TAMILNADU INDIA');
  const consignee =
    partyLines(data.consigneeLines) ||
    (data.entityBound
      ? ''
      : (demo?.partyMid?.lines || []).join('\n') ||
        'AL NASER TRADING COMPANY LLC\n30 AL MAKTHOOM BUILDING\nNEAR MUBARAK CENTRE ROUND ABOUT\nAL NABHA SHARJAH\nUNITED ARAB EMIRATES');
  const notify =
    partyLines(data.notifyLines) ||
    (data.entityBound ? '' : consignee);
  const deliveryAgent = [companyName, companyAddress, companyPhone ? `PHONE: ${companyPhone}` : '']
    .filter(Boolean)
    .join('\n');

  const meta = {
    booking: withDate(
      pickField(data, demoGrid, [/Booking|Shipment/i], data.bookingNo || data.shipmentNumber || data.referenceNo),
      jobDate || (!data.entityBound ? '18-FEB-19' : ''),
    ),
    hawb: withDate(hawb, jobDate || (!data.entityBound ? '18-FEB-19' : '')),
    job: withDate(
      pickField(data, demoGrid, [/Job/i], data.jobNumber),
      jobDate || (!data.entityBound ? '20-FEB-19' : ''),
    ),
    mawb: withDate(
      pickField(data, demoGrid, [/MAWB|MBL/i], data.mawbNo || data.bookingNo),
      jobDate || (!data.entityBound ? '18-FEB-19' : ''),
    ),
    por: pickField(data, demoGrid, [/Place of Receipt|POR/i], data.placeOfReceipt || data.pol),
    pod: pickField(
      data,
      demoGrid,
      [/Port of Arrival|Port of Discharge|POD/i],
      data.pod || data.portOfDischarge,
    ),
    pol: pickField(
      data,
      demoGrid,
      [/Port of Departure|Port of Loading|POL/i],
      data.pol || data.portOfLoading,
    ),
    podel: pickField(
      data,
      demoGrid,
      [/Place of Delivery/i],
      data.placeOfDelivery || data.pod,
    ),
    etd: pickField(data, demoGrid, [/^ETD$/i], data.etd),
    eta: pickField(data, demoGrid, [/^ETA$/i], data.eta),
    airline: pickField(data, demoGrid, [/Airline|Carrier/i], data.carrier),
    flight: pickField(data, demoGrid, [/Flight|Vessel/i], data.vesselFlight),
    ppcc:
      pickField(data, demoGrid, [/PP\/CC|Prepaid/i], data.incoterm || data.freightTermsNote) ||
      (!data.entityBound ? 'PREPAID' : ''),
  };

  const goodsDesc = buildCommodity(data);
  const pcs = safePdfText(data.pieces || '', data.entityBound ? '' : '100');
  const gWeight = safePdfText(data.grossWeight || '', data.entityBound ? '' : '1,250.00');
  const vWeight = safePdfText(
    data.measurement || data.grossWeight || '',
    data.entityBound ? '' : '1,250.00',
  );
  const remarks =
    safePdfText(data.remarks || '', '').trim() ||
    (!data.entityBound ? 'DAILY FLIGHT TO DXB' : '');

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const logo = await embedOrganizationPdfLogo(pdf, logoUrl, {
    maxHeight: LOGO_MAX_H,
    allowProductFallback: true,
  });

  const contentW = PAGE_W - MARGIN_X * 2;
  const colW = contentW / 2;
  const goodsW = GOODS_SHARES.map((s) => contentW * s);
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

  const page = pdf.addPage([PAGE_W, PAGE_H]);
  page.drawRectangle({
    x: BORDER_INSET,
    y: BORDER_INSET,
    width: PAGE_W - BORDER_INSET * 2,
    height: PAGE_H - BORDER_INSET * 2,
    borderColor: RULE,
    borderWidth: 1.1,
  });

  // Letterhead
  let y = PAGE_H - BORDER_INSET - 10;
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
  const companyMaxW = Math.min(270, contentW * 0.46);
  const right = PAGE_W - MARGIN_X;
  let ry = y - 2;
  if (companyName) {
    const name = truncateToWidth(bold, companyName.toUpperCase(), 12, companyMaxW);
    page.drawText(name, {
      x: right - measure(bold, name, 12),
      y: ry - 12,
      size: 12,
      font: bold,
      color: NAVY,
    });
    ry -= 15;
  }
  for (const line of wrapText(
    font,
    [companyAddress, companyWeb ? `WEB : ${companyWeb}` : ''].filter(Boolean).join('\n'),
    7.5,
    companyMaxW,
    4,
  )) {
    page.drawText(line, {
      x: right - measure(font, line, 7.5),
      y: ry - 7.5,
      size: 7.5,
      font,
      color: MUTED,
    });
    ry -= 10;
  }
  for (const raw of [
    companyPhone ? `PHONE: ${companyPhone}` : '',
    companyEmail ? `EMAIL: ${companyEmail}` : '',
  ].filter(Boolean)) {
    const line = truncateToWidth(font, raw, 7.5, companyMaxW);
    page.drawText(line, {
      x: right - measure(font, line, 7.5),
      y: ry - 7.5,
      size: 7.5,
      font,
      color: MUTED,
    });
    ry -= 10;
  }
  y = Math.min(y - (logo.image ? logoDrawH : 0), ry) - 10;

  // Title
  const titleH = 24;
  page.drawRectangle({
    x: MARGIN_X,
    y: y - titleH,
    width: contentW,
    height: titleH,
    color: TITLE_BLUE,
  });
  page.drawRectangle({
    x: MARGIN_X,
    y: y - titleH,
    width: contentW,
    height: titleH,
    borderColor: RULE,
    borderWidth: 0.7,
  });
  const title = `AIR CARGO MANIFEST / HAWB NO - ${hawb || '—'}`;
  const titleLines = wrapText(bold, title, 10, contentW - 16, 2);
  titleLines.forEach((line, i) => {
    const tw = measure(bold, line, 10);
    page.drawText(line, {
      x: MARGIN_X + (contentW - tw) / 2,
      y: y - 10 - i * 11,
      size: 10,
      font: bold,
      color: WHITE,
    });
  });
  y -= titleH;

  const labelW = 92;
  const valueW = colW - labelW - 10;

  const measureBlock = (fields: Array<[string, string]>) => {
    let h = 0;
    for (const [, value] of fields) {
      const n = Math.max(1, wrapText(font, value, META, valueW, 6).length);
      h += META + 2 + n * (META + 1.5) + 4;
    }
    return h;
  };

  const paintBlock = (
    fields: Array<[string, string]>,
    x: number,
    top: number,
    height: number,
  ) => {
    page.drawRectangle({
      x,
      y: top - height,
      width: colW,
      height,
      borderColor: RULE,
      borderWidth: 0.65,
    });
    let cy = top - 8;
    for (const [label, value] of fields) {
      page.drawText(`${label} :`, {
        x: x + PAD_X,
        y: cy,
        size: META,
        font: bold,
        color: INK,
      });
      const lines = wrapText(font, value, META, valueW, 6);
      lines.forEach((line, i) => {
        page.drawText(line, {
          x: x + PAD_X + labelW,
          y: cy - i * (META + 1.5),
          size: META,
          font,
          color: INK,
        });
      });
      cy -= META + 2 + Math.max(1, lines.length) * (META + 1.5) + 4;
    }
  };

  // Parties row
  const leftParties: Array<[string, string]> = [
    ['Shipper', shipper],
    ['Consignee', consignee],
  ];
  const rightParties: Array<[string, string]> = [
    ['Delivery Agent', deliveryAgent],
    ['Notify', notify],
  ];
  const partyH = Math.max(measureBlock(leftParties), measureBlock(rightParties)) + 8;
  paintBlock(leftParties, MARGIN_X, y, partyH);
  paintBlock(rightParties, MARGIN_X + colW, y, partyH);
  y -= partyH;

  // Meta row
  const leftMeta: Array<[string, string]> = [
    ['Booking No.', meta.booking],
    ['HAWB No.', meta.hawb],
    ['Place of Receipt', meta.por || (!data.entityBound ? 'CHENNAI' : '')],
    [
      'Port of Arrival',
      meta.pod || (!data.entityBound ? 'DUBAI INTERNATIONAL AIRPORT, UNITED ARAB EMIRATES' : ''),
    ],
    ['ETD', meta.etd || (!data.entityBound ? '20-FEB-19' : '')],
    ['Airline', meta.airline || (!data.entityBound ? 'EMIRATES' : '')],
    ['PP/CC', meta.ppcc],
  ];
  const rightMeta: Array<[string, string]> = [
    ['Job No.', meta.job],
    ['MAWB No.', meta.mawb],
    ['Port of Departure', meta.pol || (!data.entityBound ? 'CHENNAI, INDIA' : '')],
    ['Place of Delivery', meta.podel || (!data.entityBound ? 'DUBAI' : '')],
    ['ETA', meta.eta || (!data.entityBound ? '20-FEB-19' : '')],
    ['Flight Name / No.', meta.flight || (!data.entityBound ? 'EK9876 / EK9876' : '')],
  ];
  const metaH = Math.max(measureBlock(leftMeta), measureBlock(rightMeta)) + 8;
  paintBlock(leftMeta, MARGIN_X, y, metaH);
  paintBlock(rightMeta, MARGIN_X + colW, y, metaH);
  y -= metaH + 8;

  // Goods table
  const headerH = 16;
  page.drawRectangle({
    x: MARGIN_X,
    y: y - headerH,
    width: contentW,
    height: headerH,
    color: HEADER_BLUE,
  });
  page.drawRectangle({
    x: MARGIN_X,
    y: y - headerH,
    width: contentW,
    height: headerH,
    borderColor: RULE,
    borderWidth: 0.65,
  });
  let x = MARGIN_X;
  GOODS_HEADERS.forEach((label, i) => {
    const w = goodsW[i]!;
    if (i > 0) {
      page.drawLine({
        start: { x, y: y - headerH },
        end: { x, y },
        thickness: 0.45,
        color: RULE,
      });
    }
    page.drawText(label, {
      x: x + PAD_X,
      y: y - 11,
      size: HDR,
      font: bold,
      color: INK,
    });
    x += w;
  });
  y -= headerH;

  const goodsCells = [goodsDesc, pcs, gWeight, vWeight];
  const cellLines = goodsCells.map((cell, i) =>
    wrapText(font, cell, BODY, goodsW[i]! - PAD_X * 2, MAX_LINES),
  );
  const lineCount = Math.max(1, ...cellLines.map((l) => l.length || 1));
  const rowH = Math.max(PAD_Y * 2 + lineCount * LINE_H, 28);
  const rowBottom = y - rowH;
  page.drawRectangle({
    x: MARGIN_X,
    y: rowBottom,
    width: contentW,
    height: rowH,
    borderColor: RULE,
    borderWidth: 0.6,
  });
  x = MARGIN_X;
  cellLines.forEach((lines, i) => {
    const w = goodsW[i]!;
    if (i > 0) {
      page.drawLine({
        start: { x, y: rowBottom },
        end: { x, y },
        thickness: 0.45,
        color: RULE,
      });
    }
    lines.forEach((line, li) => {
      page.drawText(line, {
        x: x + PAD_X,
        y: y - PAD_Y - BODY - li * LINE_H,
        size: BODY,
        font,
        color: INK,
      });
    });
    x += w;
  });
  y = rowBottom - 12;

  if (remarks) {
    page.drawText('Remarks :', {
      x: MARGIN_X,
      y,
      size: META,
      font: bold,
      color: INK,
    });
    const remLines = wrapText(font, remarks, META, contentW - 70, 3);
    remLines.forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN_X + 62,
        y: y - i * (META + 2),
        size: META,
        font,
        color: INK,
      });
    });
    y -= Math.max(1, remLines.length) * (META + 2) + 10;
  }

  page.drawText('Terms and Conditions', {
    x: MARGIN_X,
    y,
    size: META,
    font: bold,
    color: NAVY,
  });
  y -= 12;
  for (const line of wrapText(font, TERMS, 7.5, contentW, 3)) {
    page.drawText(line, {
      x: MARGIN_X,
      y,
      size: 7.5,
      font,
      color: MUTED,
    });
    y -= 10;
  }

  // Colorful footer
  const footerY = BORDER_INSET + 6;
  const navyW = contentW * 0.4;
  const orangeW = contentW * 0.3;
  const redW = contentW - navyW - orangeW;
  const textY = footerY + 5.5;
  const size = 7;
  page.drawRectangle({
    x: MARGIN_X,
    y: footerY,
    width: navyW,
    height: FOOTER_H,
    color: NAVY,
  });
  page.drawRectangle({
    x: MARGIN_X + navyW,
    y: footerY,
    width: orangeW,
    height: FOOTER_H,
    color: ORANGE,
  });
  page.drawRectangle({
    x: MARGIN_X + navyW + orangeW,
    y: footerY,
    width: redW,
    height: FOOTER_H,
    color: RED,
  });
  const left = `User : ${printedBy || '—'}`;
  const mid = printedDate;
  const powered = 'Powered By : KingFisher Wings';
  const pageLabel = 'Page 1 of 1';
  page.drawText(truncateToWidth(font, left, size, navyW - 10), {
    x: MARGIN_X + 5,
    y: textY,
    size,
    font,
    color: WHITE,
  });
  const midText = truncateToWidth(font, mid, size, orangeW - 10);
  page.drawText(midText, {
    x: MARGIN_X + navyW + (orangeW - measure(font, midText, size)) / 2,
    y: textY,
    size,
    font,
    color: WHITE,
  });
  page.drawText(
    truncateToWidth(font, powered, size, redW - measure(bold, pageLabel, size) - 16),
    {
      x: MARGIN_X + navyW + orangeW + 5,
      y: textY,
      size,
      font,
      color: WHITE,
    },
  );
  page.drawText(pageLabel, {
    x: MARGIN_X + contentW - measure(bold, pageLabel, size) - 6,
    y: textY,
    size,
    font: bold,
    color: WHITE,
  });

  const bytes = await pdf.save();
  return new Blob([bytes], { type: 'application/pdf' });
}
