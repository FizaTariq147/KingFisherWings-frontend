import { PDFDocument, StandardFonts, rgb, type PDFFont } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { resolveCommercialPdfLogoUrl } from '../constants/reportBranding.constants';
import { getOtherReportsFormatUiLayout } from '../data/otherReportsFormatUiLayouts';
import { resolveReportOrgChrome } from './resolveReportOrgChrome';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const BOOKING_CONFIRMATION_AIR_CODE = 'BOOKING_CONFIRMATION_AIR_REPORT_FORMAT';

/** Portrait A4 matching Fresa booking-confirmation-air sample UI/colors. */
const PAGE_W = 594;
const PAGE_H = 842;
/** Sample outer rule ~13.1 → 577.3 */
const BORDER_INSET = 13;
const MARGIN_X = 22;
/** Title/table fills from measured face RGB(153,214,255). */
const CYAN = rgb(153 / 255, 214 / 255, 255 / 255);
const PANEL = rgb(0.93, 0.97, 0.99);
const NAVY = rgb(14 / 255, 77 / 255, 149 / 255);
const ORANGE = rgb(246 / 255, 162 / 255, 27 / 255);
const RED = rgb(222 / 255, 31 / 255, 37 / 255);
const INK = rgb(0.08, 0.08, 0.08);
const MUTED = rgb(0.35, 0.35, 0.35);
const RULE = rgb(101 / 255, 101 / 255, 101 / 255);
const WHITE = rgb(1, 1, 1);
const FOOTER_H = 18;
const ELLIPSIS = '...';
const BODY = 8;
const META = 8;
const HDR = 8;
const TITLE_SIZE = 11.5;
const LINE_H = 10.5;
const PAD_X = 4;
const PAD_Y = 5;
const MAX_LINES = 14;
const LOGO_MAX_H = 42;
const LOGO_MAX_W = 100;
const LABEL_W = 88;

const COL_HEADERS = ['Description', 'No of Pcs', 'Gross Weight', 'Volume Weight'] as const;
const COL_SHARES = [0.36, 0.2, 0.22, 0.22] as const;

const TERMS_LINES = [
  'We are pleased to confirm your booking with the above details',
  'This is only a booking information and subsequent process will be updated.',
] as const;

export function isBookingConfirmationAirCode(code: string): boolean {
  const needle = code.trim().toUpperCase();
  if (!needle) return false;
  if (needle === BOOKING_CONFIRMATION_AIR_CODE) return true;
  const twenty = needle.match(/^(.*_REPORT)_(\d+)FORMAT$/);
  if (twenty && `${twenty[1]}_FORMAT` === BOOKING_CONFIRMATION_AIR_CODE) return true;
  return needle.replace(/_20FORMAT$/, '_FORMAT') === BOOKING_CONFIRMATION_AIR_CODE;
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
 * Dynamic Booking Confirmation Air — same UI/colors as the Fresa sample,
 * with growing party/meta/table cells so title and consignments are not truncated.
 */
export async function generateBookingConfirmationAirPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isBookingConfirmationAirCode(code)) return null;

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

  const jobDate = safePdfText(data.invoiceDate || data.etd || '', '');
  const shipmentNo = pickField(
    data,
    demoGrid,
    [/Shipment|Booking/i],
    data.shipmentNumber || data.bookingNo || data.referenceNo,
  );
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

  const flight =
    pickField(data, demoGrid, [/Flight|Vessel/i], data.vesselFlight) ||
    (!data.entityBound ? 'EK9876' : '');
  const flightParts = flight.split(/\s*\/\s*/).filter(Boolean);

  /** Paired rows matching reference left|right field order. */
  const pairedRows: Array<[[string, string], [string, string]]> = [
    [
      ['Shipper', shipper],
      ['Consignee', consignee],
    ],
    [
      [
        'Shipment No',
        withDate(shipmentNo, jobDate || (!data.entityBound ? '18-FEB-19' : '')),
      ],
      [
        'Job No',
        withDate(
          pickField(data, demoGrid, [/Job/i], data.jobNumber),
          jobDate || (!data.entityBound ? '20-FEB-19' : ''),
        ),
      ],
    ],
    [
      [
        'MAWB No',
        withDate(
          pickField(data, demoGrid, [/MAWB|MBL/i], data.mawbNo),
          jobDate || (!data.entityBound ? '18-FEB-19' : ''),
        ),
      ],
      [
        'HAWB No',
        withDate(
          pickField(data, demoGrid, [/HAWB|HBL/i], data.hawbNo || data.hblNo),
          jobDate || (!data.entityBound ? '18-FEB-19' : ''),
        ),
      ],
    ],
    [
      [
        'Place of Receipt',
        pickField(data, demoGrid, [/Place of Receipt|POR/i], data.placeOfReceipt || data.pol) ||
          (!data.entityBound ? 'CHENNAI' : ''),
      ],
      [
        'Port of Departure',
        pickField(
          data,
          demoGrid,
          [/Port of Departure|Port of Loading|POL/i],
          data.pol || data.portOfLoading,
        ) || (!data.entityBound ? 'CHENNAI, INDIA' : ''),
      ],
    ],
    [
      [
        'Port of Arrival',
        pickField(
          data,
          demoGrid,
          [/Port of Arrival|Port of Discharge|POD/i],
          data.pod || data.portOfDischarge,
        ) || (!data.entityBound ? 'DUBAI INTERNATIONAL AIRPORT, UNITED ARAB EMIRATES' : ''),
      ],
      [
        'Place of Delivery',
        pickField(
          data,
          demoGrid,
          [/Place of Delivery/i],
          data.placeOfDelivery || data.pod,
        ) || (!data.entityBound ? 'DUBAI' : ''),
      ],
    ],
    [
      [
        'ETD',
        pickField(data, demoGrid, [/^ETD$/i], data.etd) || (!data.entityBound ? '20-FEB-19' : ''),
      ],
      ['Flight Name', flightParts[0] || flight],
    ],
    [
      [
        'ETA',
        pickField(data, demoGrid, [/^ETA$/i], data.eta) || (!data.entityBound ? '20-FEB-19' : ''),
      ],
      ['Flight No', flightParts[1] || flightParts[0] || flight],
    ],
    [
      ['Movement Type', !data.entityBound ? 'AIR' : ''],
      [
        'PP/CC',
        pickField(data, demoGrid, [/PP\/CC|Prepaid/i], data.freightTermsNote || data.incoterm) ||
          (!data.entityBound ? 'PREPAID' : ''),
      ],
    ],
  ];

  const goodsDesc = buildCommodity(data);
  const pcs = safePdfText(data.pieces || '', data.entityBound ? '' : '100');
  const pcsBooking = pcs ? `${pcs} PACKAGES` : '';
  const gWeight = safePdfText(
    data.grossWeight || '',
    data.entityBound ? '' : '1,250.000 K',
  );
  const vWeight = safePdfText(
    data.measurement || data.grossWeight || '',
    data.entityBound ? '' : '1,250.000 KGS',
  );
  const gWeightActual = safePdfText(
    data.grossWeight || '',
    data.entityBound ? '' : '1,250.00',
  );
  const vWeightActual = safePdfText(
    data.measurement || data.grossWeight || '',
    data.entityBound ? '' : '1,250.00',
  );

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const logo = await embedOrganizationPdfLogo(pdf, logoUrl, {
    maxHeight: LOGO_MAX_H,
    allowProductFallback: true,
  });

  const contentW = PAGE_W - MARGIN_X * 2;
  const colW = contentW / 2;
  const colWidths = COL_SHARES.map((s) => contentW * s);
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
        timeZoneName: 'short',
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
    const nameSize = 14;
    const name = truncateToWidth(bold, companyName.toUpperCase(), nameSize, companyMaxW);
    page.drawText(name, {
      x: right - measure(bold, name, nameSize),
      y: ry - nameSize,
      size: nameSize,
      font: bold,
      color: NAVY,
    });
    ry -= nameSize + 3;
  }
  for (const line of wrapText(
    font,
    [companyAddress, companyWeb ? `WEB : ${companyWeb}` : ''].filter(Boolean).join('\n'),
    8,
    companyMaxW,
    4,
  )) {
    page.drawText(line, {
      x: right - measure(font, line, 8),
      y: ry - 8,
      size: 8,
      font,
      color: MUTED,
    });
    ry -= 10;
  }
  for (const raw of [
    companyPhone ? `PHONE: ${companyPhone}` : '',
    companyEmail ? `EMAIL: ${companyEmail}` : '',
  ].filter(Boolean)) {
    const line = truncateToWidth(font, raw, 8, companyMaxW);
    page.drawText(line, {
      x: right - measure(font, line, 8),
      y: ry - 8,
      size: 8,
      font,
      color: MUTED,
    });
    ry -= 10;
  }
  y = Math.min(y - (logo.image ? logoDrawH : 0), ry) - 8;

  // Cyan title bar + dark title text (reference measured fill)
  const titleH = 22;
  page.drawRectangle({
    x: MARGIN_X,
    y: y - titleH,
    width: contentW,
    height: titleH,
    color: CYAN,
  });
  page.drawRectangle({
    x: MARGIN_X,
    y: y - titleH,
    width: contentW,
    height: titleH,
    borderColor: RULE,
    borderWidth: 0.7,
  });
  const title = shipmentNo
    ? `BOOKING CONFIRMATION - Shipment No - ${shipmentNo}`
    : 'BOOKING CONFIRMATION - Shipment No';
  const titleLines = wrapText(bold, title, TITLE_SIZE, contentW - 16, 2);
  const titleBlockH = titleLines.length * (TITLE_SIZE + 1);
  const titleBase = y - (titleH + titleBlockH) / 2;
  titleLines.forEach((line, i) => {
    const tw = measure(bold, line, TITLE_SIZE);
    page.drawText(line, {
      x: MARGIN_X + (contentW - tw) / 2,
      y: titleBase - i * (TITLE_SIZE + 1),
      size: TITLE_SIZE,
      font: bold,
      color: INK,
    });
  });
  y -= titleH;

  const valueW = colW - LABEL_W - 12;
  const rowHeights = pairedRows.map(([left, rightField]) => {
    const leftN = Math.max(1, wrapText(font, left[1], META, valueW, 8).length);
    const rightN = Math.max(1, wrapText(font, rightField[1], META, valueW, 8).length);
    return META + 2 + Math.max(leftN, rightN) * (META + 1.5) + 4;
  });
  const metaH = rowHeights.reduce((a, b) => a + b, 0) + 10;

  // Single light panel with vertical divider (reference meta grid)
  page.drawRectangle({
    x: MARGIN_X,
    y: y - metaH,
    width: contentW,
    height: metaH,
    color: PANEL,
  });
  page.drawRectangle({
    x: MARGIN_X,
    y: y - metaH,
    width: contentW,
    height: metaH,
    borderColor: RULE,
    borderWidth: 0.75,
  });
  page.drawLine({
    start: { x: MARGIN_X + colW, y: y - metaH },
    end: { x: MARGIN_X + colW, y },
    thickness: 0.65,
    color: RULE,
  });

  const paintPairedField = (
    field: [string, string],
    x: number,
    top: number,
  ): number => {
    const [label, value] = field;
    const labelText = `${label} :`;
    const labelTw = measure(bold, labelText, META);
    page.drawText(labelText, {
      x: x + LABEL_W - labelTw,
      y: top,
      size: META,
      font: bold,
      color: INK,
    });
    const lines = wrapText(font, value, META, valueW, 8);
    lines.forEach((line, i) => {
      page.drawText(line, {
        x: x + LABEL_W + 4,
        y: top - i * (META + 1.5),
        size: META,
        font,
        color: INK,
      });
    });
    return Math.max(1, lines.length);
  };

  let cy = y - 10;
  pairedRows.forEach((pair, idx) => {
    paintPairedField(pair[0], MARGIN_X, cy);
    paintPairedField(pair[1], MARGIN_X + colW, cy);
    cy -= rowHeights[idx]!;
  });
  y -= metaH + 12;

  const paintSectionLabel = (label: string) => {
    page.drawText(label, {
      x: MARGIN_X,
      y: y - 10,
      size: 9,
      font: bold,
      color: NAVY,
    });
    const tw = measure(bold, label, 9);
    page.drawLine({
      start: { x: MARGIN_X, y: y - 12 },
      end: { x: MARGIN_X + tw, y: y - 12 },
      thickness: 0.7,
      color: NAVY,
    });
    y -= 16;
  };

  const paintTable = (cells: string[]) => {
    const headerH = 14;
    page.drawRectangle({
      x: MARGIN_X,
      y: y - headerH,
      width: contentW,
      height: headerH,
      color: CYAN,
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
    COL_HEADERS.forEach((label, i) => {
      const w = colWidths[i]!;
      if (i > 0) {
        page.drawLine({
          start: { x, y: y - headerH },
          end: { x, y },
          thickness: 0.45,
          color: RULE,
        });
      }
      const tw = measure(bold, label, HDR);
      // Description left; numeric headers centered like reference
      const tx = i === 0 ? x + PAD_X : x + Math.max(PAD_X, (w - tw) / 2);
      page.drawText(label, {
        x: tx,
        y: y - 10,
        size: HDR,
        font: bold,
        color: INK,
      });
      x += w;
    });
    y -= headerH;

    const cellLines = cells.map((cell, i) =>
      wrapText(font, cell, BODY, colWidths[i]! - PAD_X * 2, MAX_LINES),
    );
    const lineCount = Math.max(1, ...cellLines.map((l) => l.length || 1));
    const rowH = Math.max(PAD_Y * 2 + lineCount * LINE_H, 22);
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
      const w = colWidths[i]!;
      if (i > 0) {
        page.drawLine({
          start: { x, y: rowBottom },
          end: { x, y },
          thickness: 0.45,
          color: RULE,
        });
      }
      lines.forEach((line, li) => {
        const tw = measure(font, line, BODY);
        const tx = i === 0 ? x + PAD_X : x + Math.max(PAD_X, w - PAD_X - tw);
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
    y = rowBottom - 12;
  };

  paintSectionLabel('Booking Consignment');
  paintTable([goodsDesc, pcsBooking || pcs, gWeight, vWeight]);

  paintSectionLabel('Actual Consignment');
  paintTable([goodsDesc, pcs, gWeightActual, vWeightActual]);

  page.drawText('Terms and Conditions', {
    x: MARGIN_X,
    y,
    size: META,
    font: bold,
    color: NAVY,
  });
  const termsTw = measure(bold, 'Terms and Conditions', META);
  page.drawLine({
    start: { x: MARGIN_X, y: y - 2 },
    end: { x: MARGIN_X + termsTw, y: y - 2 },
    thickness: 0.7,
    color: NAVY,
  });
  y -= 14;
  for (const para of TERMS_LINES) {
    for (const line of wrapText(font, para, 8, contentW, 3)) {
      page.drawText(line, {
        x: MARGIN_X,
        y,
        size: 8,
        font,
        color: INK,
      });
      y -= 11;
    }
    y -= 4;
  }

  // Colorful footer (same palette as sample)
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
