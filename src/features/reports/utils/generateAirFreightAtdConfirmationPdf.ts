import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { resolveCommercialPdfLogoUrl } from '../constants/reportBranding.constants';
import { getOtherReportsFormatUiLayout } from '../data/otherReportsFormatUiLayouts';
import { resolveReportOrgChrome } from './resolveReportOrgChrome';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const AIR_FREIGHT_ATD_CONFIRMATION_CODE =
  'AIR_FREIGHT_ATD_CONFIRMATION_REPORT_FORMAT';

/** Portrait A4 matching the Fresa air-freight-atd-confirmation sample. */
const PAGE_W = 594;
const PAGE_H = 841.9;
const BORDER_INSET = 14;
const MARGIN_X = 28;
const NAVY = rgb(0.059, 0.302, 0.588);
const TITLE_CYAN = rgb(0.604, 0.843, 1);
const ORANGE = rgb(0.965, 0.635, 0.106);
const RED = rgb(0.871, 0.122, 0.145);
const INK = rgb(0.08, 0.08, 0.08);
const MUTED = rgb(0.35, 0.35, 0.35);
const RULE = rgb(0.12, 0.12, 0.12);
const WHITE = rgb(1, 1, 1);
const FOOTER_H = 18;
const ELLIPSIS = '...';
const BODY_SIZE = 8;
const LABEL_SIZE = 8;
const LINE_H = 10;
const CELL_PAD_X = 5;
const CELL_PAD_Y = 5;
const MAX_LINES = 24;
const LOGO_MAX_H = 42;

export function isAirFreightAtdConfirmationCode(code: string): boolean {
  return code.trim().toUpperCase() === AIR_FREIGHT_ATD_CONFIRMATION_CODE;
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

function partyBlock(lines: string[] | undefined): string {
  return (lines || []).map((l) => safePdfText(l, '').trim()).filter(Boolean).join('\n');
}

function withDate(value: string, date: string): string {
  const v = value.trim();
  const d = date.trim();
  if (v && d) return `${v} / ${d}`;
  return v || d;
}

function buildClientLines(data: InvoiceFormatPdfData, demoLines?: string[]): string[] {
  if (data.billToName?.trim() || data.billToAddress?.trim()) {
    const lines = [
      data.billToName,
      ...(data.billToAddress || '').split(/\n/).map((s) => s.trim()),
      data.billToEmail ? `EMAIL: ${data.billToEmail}` : '',
      data.billToPhone ? `PHONE: ${data.billToPhone}` : '',
    ]
      .map((l) => safePdfText(l || '', '').trim())
      .filter(Boolean);
    if (lines.length) return lines;
  }
  if (data.entityBound) return [];
  return (demoLines || []).map((l) => safePdfText(l, '').trim()).filter(Boolean);
}

function buildCommodity(data: InvoiceFormatPdfData): string {
  const raw = safePdfText(data.commodity || '', '').trim();
  if (!raw) return data.entityBound ? '' : 'STC: PAPER CUPS';
  return /^STC:/i.test(raw) ? raw : `STC: ${raw}`;
}

type GridCell = {
  label: string;
  body: string;
  /** Extra body lines drawn under the first (e.g. Gross Weight under Measurement). */
  extra?: Array<{ label: string; body: string }>;
};

/**
 * Dynamic Air Freight ATD Confirmation:
 * page border, cyan title with shipment no, bordered 2-col grid with
 * growing party cells, navy|orange|red footer — no measured wipe/clip.
 */
export async function generateAirFreightAtdConfirmationPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isAirFreightAtdConfirmationCode(code)) return null;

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

  const shipmentNo = pickField(
    data,
    demoGrid,
    [/Shipment|Job \/ Shipment/i],
    data.shipmentNumber || data.invoiceNumber || data.referenceNo || data.jobNumber,
  );
  const jobDate = safePdfText(data.invoiceDate || data.etd || '', '');
  const jobNo = withDate(
    pickField(data, demoGrid, [/Job/i], data.jobNumber),
    jobDate || (!data.entityBound ? '20-FEB-19' : ''),
  );
  const hawb = withDate(
    pickField(data, demoGrid, [/HAWB|HBL/i], data.hawbNo || data.hblNo),
    jobDate || (!data.entityBound ? '18-FEB-19' : ''),
  );
  const mawb = withDate(
    pickField(data, demoGrid, [/MAWB|MBL/i], data.mawbNo || data.bookingNo || data.referenceNo),
    jobDate || (!data.entityBound ? '18-FEB-19' : ''),
  );
  const atd = pickField(data, demoGrid, [/^ATD$|^ETD$/i], data.etd) ||
    (!data.entityBound ? '20-FEB-19' : '');
  const pol = pickField(
    data,
    demoGrid,
    [/Port of Loading|POL/i],
    data.pol || data.portOfLoading,
  );
  const pod = pickField(
    data,
    demoGrid,
    [/Port of Discharge|POD/i],
    data.pod || data.portOfDischarge,
  );
  // When live shipment fields are present, skip demo fill for empty optionals.
  const hasLiveShipment = Boolean(
    data.entityBound ||
      data.jobNumber?.trim() ||
      data.hawbNo?.trim() ||
      data.hblNo?.trim() ||
      data.shipperLines?.length ||
      data.consigneeLines?.length,
  );
  const measurement = hasLiveShipment
    ? safePdfText(data.measurement || '', '').trim()
    : pickField(data, demoGrid, [/Measurement/i], data.measurement);
  const grossWeight = hasLiveShipment
    ? safePdfText(data.grossWeight || '', '').trim()
    : pickField(data, demoGrid, [/Gross Weight/i], data.grossWeight);
  const volumeWeightRaw = hasLiveShipment
    ? ''
    : pickField(data, demoGrid, [/Volume Weight|Chargeable/i], undefined);
  const volumeWeight =
    volumeWeightRaw ||
    (grossWeight
      ? /\b(kgs?|kg|k)\b/i.test(grossWeight)
        ? /kgs?\b/i.test(grossWeight)
          ? grossWeight
          : grossWeight.replace(/\bk\b/i, 'KGS')
        : `${grossWeight} KGS`
      : hasLiveShipment
        ? ''
        : '1250 KGS');
  const item = buildCommodity(data);

  const clientBody = buildClientLines(data, demo?.partyLeft?.lines).join('\n');
  const shipperBody =
    partyBlock(data.shipperLines) ||
    (data.entityBound
      ? ''
      : [
          'BABU SECTOR PTLTD',
          '144/78B GKM TOWERS',
          'MUTHUSAMY STREET, NEAR A2B SIGNAL, NEELANKARAI',
          'CHENNAI TAMILNADU INDIA',
        ].join('\n'));
  const consigneeBody =
    partyBlock(data.consigneeLines) ||
    (data.entityBound
      ? ''
      : (demo?.partyMid?.lines || []).join('\n') ||
        [
          'AL NASER TRADING COMPANY LLC',
          '30 AL MAKTHOOM BUILDING',
          'NEAR MUBARAK CENTRE ROUND ABOUT',
          'AL NABHA SHARJAH',
          'UNITED ARAB EMIRATES',
        ].join('\n'));

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const logo = await embedOrganizationPdfLogo(pdf, logoUrl, {
    maxHeight: LOGO_MAX_H,
    allowProductFallback: true,
  });

  const contentW = PAGE_W - MARGIN_X * 2;
  const colW = contentW / 2;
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

  // Page border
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
  if (logo.image && logoDrawW > 95) {
    const scale = 95 / logoDrawW;
    logoDrawW *= scale;
    logoDrawH *= scale;
  }
  if (logo.image) {
    page.drawImage(logo.image, {
      x: MARGIN_X,
      y: y - logoDrawH,
      width: logoDrawW,
      height: logoDrawH,
    });
  }

  const right = PAGE_W - MARGIN_X;
  let ry = y - 2;
  if (companyName) {
    const name = companyName.toUpperCase();
    const size = 12;
    page.drawText(name, {
      x: right - measure(bold, name, size),
      y: ry - size,
      size,
      font: bold,
      color: NAVY,
    });
    ry -= size + 2;
  }
  const addrBits = [companyAddress, companyWeb ? `WEB : ${companyWeb}` : '']
    .filter(Boolean)
    .join('\n');
  wrapText(font, addrBits, 7.5, 250, 4).forEach((line) => {
    page.drawText(line, {
      x: right - measure(font, line, 7.5),
      y: ry - 7.5,
      size: 7.5,
      font,
      color: MUTED,
    });
    ry -= 9.5;
  });
  const contact = [
    companyPhone ? `PHONE: ${companyPhone}` : '',
    companyEmail ? `EMAIL: ${companyEmail}` : '',
  ]
    .filter(Boolean)
    .join('  ');
  if (contact) {
    wrapText(font, contact, 7.5, 260, 2).forEach((line) => {
      page.drawText(line, {
        x: right - measure(font, line, 7.5),
        y: ry - 7.5,
        size: 7.5,
        font,
        color: MUTED,
      });
      ry -= 9.5;
    });
  }

  y = Math.min(y - (logo.image ? logoDrawH : 0), ry) - 10;

  // Cyan title bar — full shipment title, no branding wipe
  const titleH = 28;
  page.drawRectangle({
    x: MARGIN_X,
    y: y - titleH,
    width: contentW,
    height: titleH,
    color: TITLE_CYAN,
  });
  page.drawRectangle({
    x: MARGIN_X,
    y: y - titleH,
    width: contentW,
    height: titleH,
    borderColor: RULE,
    borderWidth: 0.7,
  });
  const title = `Air Freight ATD Confirmation - Shipment No - ${shipmentNo || '—'}`;
  const titleLines = wrapText(bold, title, 11, contentW - 16, 2);
  titleLines.forEach((line, i) => {
    page.drawText(line, {
      x: MARGIN_X + 8,
      y: y - 12 - i * 12,
      size: 11,
      font: bold,
      color: INK,
    });
  });
  y -= titleH;

  const labelW = 88;
  const valueW = colW - labelW - CELL_PAD_X * 2 - 4;

  const paintLabeledBody = (
    cellX: number,
    cellTop: number,
    cellH: number,
    label: string,
    body: string,
    extras?: Array<{ label: string; body: string }>,
  ) => {
    page.drawText(`${label} :`, {
      x: cellX + CELL_PAD_X,
      y: cellTop - CELL_PAD_Y - LABEL_SIZE,
      size: LABEL_SIZE,
      font: bold,
      color: INK,
    });
    const bodyLines = wrapText(font, body, BODY_SIZE, valueW, MAX_LINES);
    let ty = cellTop - CELL_PAD_Y - LABEL_SIZE;
    bodyLines.forEach((line, i) => {
      page.drawText(line, {
        x: cellX + CELL_PAD_X + labelW,
        y: ty - i * LINE_H,
        size: BODY_SIZE,
        font,
        color: INK,
      });
    });
    let used = Math.max(1, bodyLines.length) * LINE_H + LABEL_SIZE + CELL_PAD_Y;
    if (extras?.length) {
      let ey = cellTop - used - 4;
      for (const extra of extras) {
        page.drawText(`${extra.label} :`, {
          x: cellX + CELL_PAD_X,
          y: ey - LABEL_SIZE,
          size: LABEL_SIZE,
          font: bold,
          color: INK,
        });
        const extraLines = wrapText(font, extra.body, BODY_SIZE, valueW, 6);
        extraLines.forEach((line, i) => {
          page.drawText(line, {
            x: cellX + CELL_PAD_X + labelW,
            y: ey - LABEL_SIZE - i * LINE_H,
            size: BODY_SIZE,
            font,
            color: INK,
          });
        });
        ey -= Math.max(1, extraLines.length) * LINE_H + LABEL_SIZE + 4;
      }
    }
    void cellH;
  };

  const measureCellHeight = (
    body: string,
    extras?: Array<{ label: string; body: string }>,
  ): number => {
    const bodyLines = Math.max(1, wrapText(font, body, BODY_SIZE, valueW, MAX_LINES).length);
    let h = CELL_PAD_Y * 2 + LABEL_SIZE + bodyLines * LINE_H;
    for (const extra of extras || []) {
      const n = Math.max(1, wrapText(font, extra.body, BODY_SIZE, valueW, 6).length);
      h += 4 + LABEL_SIZE + n * LINE_H;
    }
    return Math.max(h, 28);
  };

  type RowSpec = { left: GridCell; right: GridCell };
  const rows: RowSpec[] = [
    {
      left: { label: 'Client', body: clientBody },
      right: { label: 'Shipper', body: shipperBody },
    },
    {
      left: { label: 'Consignee', body: consigneeBody },
      right: { label: 'Shipment No.', body: shipmentNo },
    },
    {
      left: { label: 'Job No.', body: jobNo },
      right: { label: 'MAWB No.', body: mawb },
    },
    {
      left: { label: 'HAWB No.', body: hawb },
      right: { label: 'Port of Loading', body: pol },
    },
    {
      left: { label: 'ATD', body: atd },
      right: { label: 'Port of Discharge', body: pod },
    },
    {
      left: {
        label: 'Measurement',
        body: measurement,
        extra: [
          {
            label: 'Gross Weight',
            body:
              grossWeight ||
              (data.entityBound ? '' : '1250 K'),
          },
        ],
      },
      right: {
        label: 'Volume Weight',
        body: volumeWeight,
        extra: [{ label: 'Item', body: item }],
      },
    },
  ];

  // Outer grid frame starts at title bottom
  const gridTop = y;
  let cursorY = y;

  for (const row of rows) {
    const leftH = measureCellHeight(row.left.body, row.left.extra);
    const rightH = measureCellHeight(row.right.body, row.right.extra);
    const rowH = Math.max(leftH, rightH);

    // Left cell
    page.drawRectangle({
      x: MARGIN_X,
      y: cursorY - rowH,
      width: colW,
      height: rowH,
      borderColor: RULE,
      borderWidth: 0.65,
    });
    // Right cell
    page.drawRectangle({
      x: MARGIN_X + colW,
      y: cursorY - rowH,
      width: colW,
      height: rowH,
      borderColor: RULE,
      borderWidth: 0.65,
    });

    paintLabeledBody(
      MARGIN_X,
      cursorY,
      rowH,
      row.left.label,
      row.left.body,
      row.left.extra,
    );
    paintLabeledBody(
      MARGIN_X + colW,
      cursorY,
      rowH,
      row.right.label,
      row.right.body,
      row.right.extra,
    );

    cursorY -= rowH;
  }

  // Ensure outer continuous border around whole grid (redraw outer edge)
  const gridH = gridTop - cursorY;
  page.drawRectangle({
    x: MARGIN_X,
    y: cursorY,
    width: contentW,
    height: gridH,
    borderColor: RULE,
    borderWidth: 0.9,
  });
  page.drawLine({
    start: { x: MARGIN_X + colW, y: cursorY },
    end: { x: MARGIN_X + colW, y: gridTop },
    thickness: 0.65,
    color: RULE,
  });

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
