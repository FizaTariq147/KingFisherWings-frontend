import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { resolveCommercialPdfLogoUrl } from '../constants/reportBranding.constants';
import { getOtherReportsFormatUiLayout } from '../data/otherReportsFormatUiLayouts';
import { resolveReportOrgChrome } from './resolveReportOrgChrome';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const SHIPMENT_FREIGHT_MANIFEST_CODE = 'SHIPMENT_FREIGHT_MANIFEST_REPORT_FORMAT';

/** Landscape face matching the Fresa shipment-freight-manifest sample (~791×611). */
const PAGE_W = 791.04;
const PAGE_H = 611.04;
const BORDER_INSET = 14;
const MARGIN_X = 26;
const NAVY = rgb(0.055, 0.302, 0.584);
const TITLE_BLUE = rgb(0.12, 0.42, 0.7);
const CHARGE_HEADER = rgb(0.55, 0.78, 0.95);
const ORANGE = rgb(0.965, 0.635, 0.106);
const RED = rgb(0.871, 0.122, 0.145);
const INK = rgb(0.08, 0.08, 0.08);
const MUTED = rgb(0.35, 0.35, 0.35);
const RULE = rgb(0.12, 0.12, 0.12);
const WHITE = rgb(1, 1, 1);
const FOOTER_H = 18;
const ELLIPSIS = '...';
const BODY_SIZE = 7.5;
const META_SIZE = 8;
const HEADER_SIZE = 7;
const LINE_H = 9;
const CELL_PAD_X = 4;
const CELL_PAD_Y = 4;
const MAX_CELL_LINES = 28;
const LOGO_MAX_H = 44;

/**
 * Pin columns:
 * BL No | Shipper / Consignee / Notify | Marks and Nos | Description of Goods |
 * Container No | No of Pkgs | G.Weight (KGS) | Volume (CBM)
 */
const COL_HEADERS = [
  'BL No',
  'Shipper / Consignee / Notify',
  'Marks and Nos',
  'Description of Goods',
  'Container No',
  'No of Pkgs',
  'G.Weight (KGS)',
  'Volume (CBM)',
] as const;

const COL_SHARES = [
  0.11, // BL
  0.32, // Parties — wide so addresses wrap instead of clipping
  0.09, // Marks
  0.14, // Goods
  0.1, // Container
  0.07, // Pkgs
  0.09, // Weight
  0.08, // Volume
] as const;

const CHARGE_HEADERS = ['Charge', 'Currency', 'FCY Amount'] as const;
const CHARGE_SHARES = [0.55, 0.2, 0.25] as const;

export function isShipmentFreightManifestCode(code: string): boolean {
  return code.trim().toUpperCase() === SHIPMENT_FREIGHT_MANIFEST_CODE;
}

type ManifestRow = {
  cells: string[];
  pcs?: number;
  weight?: number;
  volume?: number;
};

type ChargeRow = { charge: string; currency: string; amount: string; amountNum: number };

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
  maxLines = MAX_CELL_LINES,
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

function parseNum(raw: string | undefined): number {
  if (!raw) return 0;
  const n = Number(String(raw).replace(/,/g, '').replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

function formatNum(n: number, digits = 2): string {
  if (!n) return '';
  return n.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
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

function joinParty(prefix: string, lines: string[] | undefined): string {
  const cleaned = (lines || []).map((l) => safePdfText(l, '').trim()).filter(Boolean);
  if (!cleaned.length) return '';
  return [`(${prefix})${cleaned[0]}`, ...cleaned.slice(1)].join('\n');
}

function buildPartyBlock(data: InvoiceFormatPdfData): string {
  return [joinParty('SH', data.shipperLines), joinParty('CO', data.consigneeLines), joinParty('NO', data.notifyLines)]
    .filter(Boolean)
    .join('\n');
}

function buildCommodity(data: InvoiceFormatPdfData): string {
  const raw = safePdfText(data.commodity || '', '').trim();
  if (!raw) return data.entityBound ? '' : 'STC: PAPER CUPS';
  return /^STC:/i.test(raw) ? raw : `STC: ${raw}`;
}

function buildMarks(data: InvoiceFormatPdfData): string {
  const raw = safePdfText(data.marks || data.hblTotals?.marks || '', '').trim();
  if (raw) return raw;
  return data.entityBound ? '' : 'CTN - 1-20';
}

function buildRows(data: InvoiceFormatPdfData): ManifestRow[] {
  if (data.tableRows?.length) {
    return data.tableRows.map((row) => {
      const cells = row.map((c) => safePdfText(c || '', ''));
      while (cells.length < 8) cells.push('');
      return {
        cells: cells.slice(0, 8),
        pcs: parseNum(cells[5]),
        weight: parseNum(cells[6]),
        volume: parseNum(cells[7]),
      };
    });
  }

  const bl = safePdfText(
    data.hblNo || data.jobNumber || data.referenceNo || '',
    '',
  ).trim();
  const parties = buildPartyBlock(data);
  const marks = buildMarks(data);
  const goods = buildCommodity(data);
  const container = safePdfText(data.containerNo || '', data.entityBound ? '' : 'PACKAGES');
  const pcs = safePdfText(data.pieces || '', data.entityBound ? '' : '100');
  const weight = safePdfText(data.grossWeight || '', data.entityBound ? '' : '1,250.00');
  const volume = safePdfText(data.measurement || '', data.entityBound ? '' : '1.00');

  const hasAny = bl || parties || marks || goods || pcs;
  if (!hasAny && data.entityBound) return [];

  return [
    {
      pcs: parseNum(pcs),
      weight: parseNum(weight),
      volume: parseNum(volume),
      cells: [
        bl || (data.entityBound ? '' : 'MAA/DXB/1900014'),
        parties ||
          (data.entityBound
            ? ''
            : '(SH) BABU SECTOR PTLTD\n144/78B GKM TOWERS\nMUTHUSAMY STREET, NEAR A2B SIGNAL, NEELANKARAI\nCHENNAI TAMILNADU INDIA\n(CO) AL NASER TRADING COMPANY LLC\n30 AL MAKTHOOM BUILDING\nNEAR MUBARAK CENTRE ROUND ABOUT\nAL NABHA SHARJAH\nUNITED ARAB EMIRATES\n(NO) AL NASER TRADING COMPANY LLC\n30 AL MAKTHOOM BUILDING\nNEAR MUBARAK CENTRE ROUND ABOUT\nAL NABHA SHARJAH\nUNITED ARAB EMIRATES'),
        marks,
        goods,
        container,
        pcs,
        weight,
        volume,
      ],
    },
  ];
}

function buildChargeRows(data: InvoiceFormatPdfData): ChargeRow[] {
  const currency = safePdfText(data.currencyCode || 'USD', 'USD').trim() || 'USD';
  const fromLines = (data.lines || [])
    .map((line) => {
      const charge = safePdfText(line.description || '', '').trim();
      const amount = safePdfText(line.amount || '', '').trim();
      const cur = safePdfText(line.currency || currency, currency).trim();
      if (!charge && !amount) return null;
      return {
        charge: charge || '—',
        currency: cur,
        amount: amount || '0.00',
        amountNum: parseNum(amount),
      };
    })
    .filter((r): r is ChargeRow => Boolean(r));

  if (fromLines.length) return fromLines;
  if (data.entityBound) return [];
  return [
    {
      charge: 'FREIGHT CHARGE',
      currency: 'USD',
      amount: '2,500.00',
      amountNum: 2500,
    },
  ];
}

function buildColWidths(contentW: number, shares: readonly number[]): number[] {
  return shares.map((share) => contentW * share);
}

function drawCentered(
  page: PDFPage,
  text: string,
  x: number,
  width: number,
  y: number,
  size: number,
  font: PDFFont,
  color = WHITE,
) {
  const w = measure(font, text, size);
  page.drawText(text, {
    x: x + Math.max(0, (width - w) / 2),
    y,
    size,
    font,
    color,
  });
}

function drawPageBorder(page: PDFPage) {
  page.drawRectangle({
    x: BORDER_INSET,
    y: BORDER_INSET,
    width: PAGE_W - BORDER_INSET * 2,
    height: PAGE_H - BORDER_INSET * 2,
    borderColor: RULE,
    borderWidth: 1.1,
  });
}

function drawLabelValue(
  page: PDFPage,
  label: string,
  value: string,
  x: number,
  y: number,
  labelW: number,
  valueW: number,
  font: PDFFont,
  bold: PDFFont,
): number {
  page.drawText(`${label} :`, { x, y, size: META_SIZE, font: bold, color: INK });
  const lines = wrapText(font, value, META_SIZE, valueW, 5);
  lines.forEach((line, i) => {
    page.drawText(line, {
      x: x + labelW,
      y: y - i * (META_SIZE + 1.5),
      size: META_SIZE,
      font,
      color: INK,
    });
  });
  return Math.max(1, lines.length) * (META_SIZE + 1.5) + 3;
}

/**
 * Dynamic Shipment Freight Manifest:
 * page border, blue BL title, meta grid, cargo table with growing rows,
 * charges table, navy|orange|red footer — no fixed-slot clip/overlap.
 */
export async function generateShipmentFreightManifestPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isShipmentFreightManifestCode(code)) return null;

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

  const blNo = pickField(
    data,
    demoGrid,
    [/^BL\b|HBL|HAWB|AWB/i],
    data.hblNo || data.jobNumber || data.referenceNo,
  );
  const meta = {
    job: pickField(data, demoGrid, [/Job/i], data.jobNumber),
    mbl: pickField(data, demoGrid, [/MBL|MAWB/i], data.referenceNo || data.bookingNo),
    pol: pickField(data, demoGrid, [/Port of Loading|POL/i], data.pol || data.portOfLoading),
    pofd: pickField(
      data,
      demoGrid,
      [/Final Dest|Place of Delivery/i],
      data.placeOfDelivery || data.pod,
    ),
    pod: pickField(
      data,
      demoGrid,
      [/Port of Discharge|POD/i],
      data.pod || data.portOfDischarge,
    ),
    podel: pickField(
      data,
      demoGrid,
      [/Place of Delivery/i],
      data.placeOfDelivery || data.pod,
    ),
    etd: pickField(data, demoGrid, [/^ETD$/i], data.etd),
    eta: pickField(data, demoGrid, [/^ETA$/i], data.eta),
    carrier: pickField(data, demoGrid, [/^Carrier$/i], data.carrier),
    vessel: pickField(data, demoGrid, [/Vessel|Flight/i], data.vesselFlight),
    service:
      pickField(data, demoGrid, [/Service/i], data.loadType) ||
      (!data.entityBound ? 'AIR' : ''),
    ppcc:
      pickField(data, demoGrid, [/PP\/CC|Prepaid/i], data.incoterm || data.freightTermsNote) ||
      (!data.entityBound ? 'PREPAID' : ''),
  };

  const hydrated: InvoiceFormatPdfData = {
    ...data,
    shipperLines:
      data.shipperLines?.length
        ? data.shipperLines
        : data.entityBound
          ? undefined
          : demo?.partyLeft?.lines,
    consigneeLines:
      data.consigneeLines?.length
        ? data.consigneeLines
        : data.entityBound
          ? undefined
          : demo?.partyMid?.lines,
    notifyLines:
      data.notifyLines?.length
        ? data.notifyLines
        : data.entityBound
          ? undefined
          : demo?.partyNotify?.lines,
  };

  const rows = buildRows(hydrated);
  const chargeRows = buildChargeRows(data);

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const logo = await embedOrganizationPdfLogo(pdf, logoUrl, {
    maxHeight: LOGO_MAX_H,
    allowProductFallback: true,
  });

  const contentW = PAGE_W - MARGIN_X * 2;
  const colWidths = buildColWidths(contentW, COL_SHARES);
  const chargeWidths = buildColWidths(contentW, CHARGE_SHARES);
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

  const totalPcs = rows.reduce((s, r) => s + (r.pcs || 0), 0);
  const totalWeight = rows.reduce((s, r) => s + (r.weight || 0), 0);
  const totalVolume = rows.reduce((s, r) => s + (r.volume || 0), 0);
  const chargeTotal = chargeRows.reduce((s, r) => s + r.amountNum, 0);

  const drawLetterhead = (page: PDFPage): number => {
    let y = PAGE_H - BORDER_INSET - 8;
    let logoDrawW = logo.width;
    let logoDrawH = logo.height;
    if (logo.image && logoDrawW > 100) {
      const scale = 100 / logoDrawW;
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
      const size = 11;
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
    wrapText(font, addrBits, 7, 240, 4).forEach((line) => {
      page.drawText(line, {
        x: right - measure(font, line, 7),
        y: ry - 7,
        size: 7,
        font,
        color: MUTED,
      });
      ry -= 9;
    });
    const contact = [
      companyPhone ? `PHONE: ${companyPhone}` : '',
      companyEmail ? `EMAIL: ${companyEmail}` : '',
    ]
      .filter(Boolean)
      .join('  ');
    if (contact) {
      wrapText(font, contact, 7, 260, 2).forEach((line) => {
        page.drawText(line, {
          x: right - measure(font, line, 7),
          y: ry - 7,
          size: 7,
          font,
          color: MUTED,
        });
        ry -= 9;
      });
    }

    return Math.min(y - (logo.image ? logoDrawH : 0), ry) - 8;
  };

  const drawPage1Header = (page: PDFPage): number => {
    let y = drawLetterhead(page);

    const titleH = 20;
    page.drawRectangle({
      x: MARGIN_X,
      y: y - titleH,
      width: contentW,
      height: titleH,
      color: TITLE_BLUE,
    });
    const title = `FREIGHT MANIFEST / BL No - ${blNo || '—'}`;
    drawCentered(page, title, MARGIN_X, contentW, y - titleH + 5.5, 12, bold, WHITE);
    y -= titleH + 10;

    const leftX = MARGIN_X;
    const rightX = MARGIN_X + contentW * 0.52;
    const labelW = 118;
    const leftValueW = contentW * 0.48 - labelW - 8;
    const rightValueW = contentW * 0.48 - labelW - 8;

    const leftFields: Array<[string, string]> = [
      ['Job No', meta.job],
      ['Port of Loading', meta.pol],
      ['Port of Final Destination', meta.pofd],
      ['ETD', meta.etd],
      ['Carrier', meta.carrier],
      ['Service Type', meta.service],
    ];
    const rightFields: Array<[string, string]> = [
      ['MBL No', meta.mbl],
      ['Port of Discharge', meta.pod],
      ['Place of Delivery', meta.podel],
      ['ETA', meta.eta],
      ['Vessel / Voyage', meta.vessel],
      ['PP/CC', meta.ppcc],
    ];

    let leftY = y;
    for (const [label, value] of leftFields) {
      leftY -= drawLabelValue(page, label, value, leftX, leftY, labelW, leftValueW, font, bold);
    }
    let rightY = y;
    for (const [label, value] of rightFields) {
      rightY -= drawLabelValue(
        page,
        label,
        value,
        rightX,
        rightY,
        labelW,
        rightValueW,
        font,
        bold,
      );
    }
    return Math.min(leftY, rightY) - 8;
  };

  const drawContinuationHeader = (page: PDFPage): number => {
    let y = PAGE_H - BORDER_INSET - 8;
    if (companyName) {
      page.drawText(companyName.toUpperCase(), {
        x: MARGIN_X,
        y: y - 10,
        size: 9,
        font: bold,
        color: NAVY,
      });
    }
    const cont = `FREIGHT MANIFEST / BL No - ${blNo || '—'} (continued)`;
    page.drawText(cont, {
      x: PAGE_W - MARGIN_X - measure(bold, cont, 9),
      y: y - 10,
      size: 9,
      font: bold,
      color: INK,
    });
    y -= 16;
    page.drawLine({
      start: { x: MARGIN_X, y },
      end: { x: PAGE_W - MARGIN_X, y },
      thickness: 0.7,
      color: TITLE_BLUE,
    });
    return y - 8;
  };

  const drawFooter = (page: PDFPage, pageIndex: number, totalPages: number) => {
    const y = BORDER_INSET + 4;
    const navyW = contentW * 0.4;
    const orangeW = contentW * 0.3;
    const redW = contentW - navyW - orangeW;
    const textY = y + 5.5;
    const size = 6.5;

    page.drawRectangle({ x: MARGIN_X, y, width: navyW, height: FOOTER_H, color: NAVY });
    page.drawRectangle({
      x: MARGIN_X + navyW,
      y,
      width: orangeW,
      height: FOOTER_H,
      color: ORANGE,
    });
    page.drawRectangle({
      x: MARGIN_X + navyW + orangeW,
      y,
      width: redW,
      height: FOOTER_H,
      color: RED,
    });

    const left = `User : ${printedBy || '—'}`;
    const mid = printedDate;
    const powered = 'Powered By : KingFisher Wings';
    const right = `Page ${pageIndex + 1} of ${totalPages}`;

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
      truncateToWidth(font, powered, size, redW - measure(bold, right, size) - 16),
      {
        x: MARGIN_X + navyW + orangeW + 5,
        y: textY,
        size,
        font,
        color: WHITE,
      },
    );
    page.drawText(right, {
      x: MARGIN_X + contentW - measure(bold, right, size) - 6,
      y: textY,
      size,
      font: bold,
      color: WHITE,
    });
  };

  const drawTableHeader = (page: PDFPage, yTop: number): number => {
    const headerH = 22;
    const y = yTop - headerH;
    page.drawRectangle({
      x: MARGIN_X,
      y,
      width: contentW,
      height: headerH,
      color: TITLE_BLUE,
    });
    let x = MARGIN_X;
    COL_HEADERS.forEach((label, i) => {
      const w = colWidths[i]!;
      if (i > 0) {
        page.drawLine({
          start: { x, y },
          end: { x, y: y + headerH },
          thickness: 0.45,
          color: WHITE,
        });
      }
      const lines = wrapText(bold, label, HEADER_SIZE, w - CELL_PAD_X * 2, 2);
      lines.forEach((line, li) => {
        page.drawText(line, {
          x: x + CELL_PAD_X,
          y: y + headerH - 8 - li * 8,
          size: HEADER_SIZE,
          font: bold,
          color: WHITE,
        });
      });
      x += w;
    });
    return y;
  };

  type PreparedRow = { cellLines: string[][]; height: number };
  const prepared: PreparedRow[] = rows.map((row) => {
    const cellLines = row.cells.map((cell, i) =>
      wrapText(font, cell, BODY_SIZE, colWidths[i]! - CELL_PAD_X * 2, MAX_CELL_LINES),
    );
    const lineCount = Math.max(1, ...cellLines.map((lines) => lines.length || 1));
    return {
      cellLines,
      height: CELL_PAD_Y * 2 + lineCount * LINE_H,
    };
  });

  const paintRow = (page: PDFPage, y: number, row: PreparedRow): number => {
    const rowBottom = y - row.height;
    page.drawRectangle({
      x: MARGIN_X,
      y: rowBottom,
      width: contentW,
      height: row.height,
      borderColor: RULE,
      borderWidth: 0.55,
    });
    let x = MARGIN_X;
    row.cellLines.forEach((lines, i) => {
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
        page.drawText(line, {
          x: x + CELL_PAD_X,
          y: y - CELL_PAD_Y - 6 - li * LINE_H,
          size: BODY_SIZE,
          font,
          color: INK,
        });
      });
      x += w;
    });
    return rowBottom;
  };

  const drawCargoTotals = (page: PDFPage, y: number): number => {
    const totalsY = y - 14;
    const pkgsX =
      MARGIN_X + colWidths.slice(0, 5).reduce((s, w) => s + w, 0) + CELL_PAD_X;
    const weightX =
      MARGIN_X + colWidths.slice(0, 6).reduce((s, w) => s + w, 0) + CELL_PAD_X;
    const volX =
      MARGIN_X + colWidths.slice(0, 7).reduce((s, w) => s + w, 0) + CELL_PAD_X;
    page.drawText('Total :', {
      x: pkgsX - measure(bold, 'Total :', BODY_SIZE) - 6,
      y: totalsY,
      size: BODY_SIZE,
      font: bold,
      color: INK,
    });
    if (totalPcs) {
      page.drawText(String(totalPcs), {
        x: pkgsX,
        y: totalsY,
        size: BODY_SIZE,
        font: bold,
        color: INK,
      });
    }
    if (totalWeight) {
      page.drawText(formatNum(totalWeight), {
        x: weightX,
        y: totalsY,
        size: BODY_SIZE,
        font: bold,
        color: INK,
      });
    }
    if (totalVolume) {
      page.drawText(formatNum(totalVolume), {
        x: volX,
        y: totalsY,
        size: BODY_SIZE,
        font: bold,
        color: INK,
      });
    }
    return totalsY - 10;
  };

  const drawChargesTable = (page: PDFPage, yTop: number): number => {
    if (!chargeRows.length) return yTop;
    let y = yTop - 6;
    const headerH = 16;
    page.drawRectangle({
      x: MARGIN_X,
      y: y - headerH,
      width: contentW,
      height: headerH,
      color: CHARGE_HEADER,
    });
    page.drawRectangle({
      x: MARGIN_X,
      y: y - headerH,
      width: contentW,
      height: headerH,
      borderColor: RULE,
      borderWidth: 0.55,
    });
    let x = MARGIN_X;
    CHARGE_HEADERS.forEach((label, i) => {
      const w = chargeWidths[i]!;
      if (i > 0) {
        page.drawLine({
          start: { x, y: y - headerH },
          end: { x, y },
          thickness: 0.45,
          color: RULE,
        });
      }
      page.drawText(label, {
        x: x + CELL_PAD_X,
        y: y - 11,
        size: HEADER_SIZE,
        font: bold,
        color: INK,
      });
      x += w;
    });
    y -= headerH;

    for (const row of chargeRows) {
      const cells = [row.charge, row.currency, row.amount];
      const cellLines = cells.map((cell, i) =>
        wrapText(font, cell, BODY_SIZE, chargeWidths[i]! - CELL_PAD_X * 2, 4),
      );
      const lineCount = Math.max(1, ...cellLines.map((l) => l.length || 1));
      const rowH = CELL_PAD_Y * 2 + lineCount * LINE_H;
      const rowBottom = y - rowH;
      page.drawRectangle({
        x: MARGIN_X,
        y: rowBottom,
        width: contentW,
        height: rowH,
        borderColor: RULE,
        borderWidth: 0.55,
      });
      let cx = MARGIN_X;
      cellLines.forEach((lines, i) => {
        const w = chargeWidths[i]!;
        if (i > 0) {
          page.drawLine({
            start: { x: cx, y: rowBottom },
            end: { x: cx, y },
            thickness: 0.45,
            color: RULE,
          });
        }
        lines.forEach((line, li) => {
          const textX =
            i === 2
              ? cx + w - CELL_PAD_X - measure(font, line, BODY_SIZE)
              : cx + CELL_PAD_X;
          page.drawText(line, {
            x: textX,
            y: y - CELL_PAD_Y - 6 - li * LINE_H,
            size: BODY_SIZE,
            font,
            color: INK,
          });
        });
        cx += w;
      });
      y = rowBottom;
    }

    const totalsY = y - 12;
    const amountColX = MARGIN_X + chargeWidths[0]! + chargeWidths[1]!;
    page.drawText('Total :', {
      x: amountColX - measure(bold, 'Total :', BODY_SIZE) - 8,
      y: totalsY,
      size: BODY_SIZE,
      font: bold,
      color: INK,
    });
    if (chargeTotal) {
      const amt = formatNum(chargeTotal);
      page.drawText(amt, {
        x: amountColX + chargeWidths[2]! - CELL_PAD_X - measure(bold, amt, BODY_SIZE),
        y: totalsY,
        size: BODY_SIZE,
        font: bold,
        color: INK,
      });
    }
    return totalsY - 8;
  };

  // Incremental paint — page breaks use real remaining space (dynamic rows).
  type PagePaint = {
    page: PDFPage;
    yAfterCargo: number;
    isLastCargoPage: boolean;
  };
  const painted: PagePaint[] = [];
  let rowIndex = 0;
  const floor = BORDER_INSET + FOOTER_H + 12;

  do {
    const page = pdf.addPage([PAGE_W, PAGE_H]);
    drawPageBorder(page);
    const pageIndex = painted.length;
    let y =
      pageIndex === 0 ? drawPage1Header(page) : drawContinuationHeader(page);
    y = drawTableHeader(page, y);

    let placed = 0;
    while (rowIndex < prepared.length) {
      const row = prepared[rowIndex]!;
      if (placed > 0 && y - row.height < floor + 24) break;
      y = paintRow(page, y, row);
      rowIndex += 1;
      placed += 1;
    }

    painted.push({
      page,
      yAfterCargo: y,
      isLastCargoPage: rowIndex >= prepared.length,
    });
  } while (rowIndex < prepared.length);

  const last = painted[painted.length - 1]!;
  let y = last.yAfterCargo;
  if (rows.length) {
    y = drawCargoTotals(last.page, y);
  }

  // Charges + footer need room; spill to a new page if tight.
  const chargesNeed = chargeRows.length
    ? 16 + chargeRows.length * 22 + 24
    : 0;
  if (chargeRows.length && y - chargesNeed < floor) {
    const page = pdf.addPage([PAGE_W, PAGE_H]);
    drawPageBorder(page);
    y = drawContinuationHeader(page);
    painted.push({ page, yAfterCargo: y, isLastCargoPage: true });
    y = drawChargesTable(page, y);
  } else if (chargeRows.length) {
    y = drawChargesTable(last.page, y);
  }

  const pageCount = Math.max(1, painted.length);
  painted.forEach(({ page }, pageIndex) => {
    drawFooter(page, pageIndex, pageCount);
  });

  const bytes = await pdf.save();
  return new Blob([bytes], { type: 'application/pdf' });
}
