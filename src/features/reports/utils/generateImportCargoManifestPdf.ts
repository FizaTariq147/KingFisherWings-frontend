import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { resolveCommercialPdfLogoUrl } from '../constants/reportBranding.constants';
import { getOtherReportsFormatUiLayout } from '../data/otherReportsFormatUiLayouts';
import { resolveReportOrgChrome } from './resolveReportOrgChrome';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const IMPORT_CARGO_MANIFEST_CODE = 'IMPORT_CARGO_MANIFEST_REPORT_FORMAT';

/** Landscape face matching Fresa import-cargo-manifest sample (~791×611). */
const PAGE_W = 791.04;
const PAGE_H = 611.04;
const BORDER_INSET = 14;
const MARGIN_X = 24;
const NAVY = rgb(0.055, 0.302, 0.584);
const TITLE_CYAN = rgb(0.604, 0.843, 1);
const HEADER_BLUE = rgb(0.55, 0.78, 0.95);
const ORANGE = rgb(0.965, 0.635, 0.106);
const RED = rgb(0.871, 0.122, 0.145);
const INK = rgb(0.08, 0.08, 0.08);
const MUTED = rgb(0.35, 0.35, 0.35);
const RULE = rgb(0.12, 0.12, 0.12);
const WHITE = rgb(1, 1, 1);
const FOOTER_H = 18;
const ELLIPSIS = '...';
const BODY = 7;
const META = 7.5;
const HDR = 6.5;
const LINE_H = 9;
const PAD_X = 3.5;
const PAD_Y = 3.5;
const MAX_LINES = 18;
const LOGO_MAX_H = 38;
const LOGO_MAX_W = 100;

const CARGO_HEADERS = [
  'BL No',
  'AMS No.',
  'Place of Delivery',
  'Shipper / Consignee / Notify',
  'Commodity Description',
  'Marks & Nos',
  'No of Pcs',
  'G.Weight',
  'Volume (CBM)',
  'Remarks',
] as const;

const CARGO_SHARES = [0.09, 0.06, 0.08, 0.2, 0.18, 0.08, 0.055, 0.08, 0.075, 0.1] as const;

const ROUTE_HEADERS = [
  'Line No',
  'Sea / Air / Road',
  'POL',
  'ETD',
  'POD',
  'ETA',
  'Vessel / Flight Name',
  'Status',
  'Remarks',
] as const;

const ROUTE_SHARES = [0.07, 0.1, 0.12, 0.09, 0.14, 0.09, 0.16, 0.1, 0.13] as const;

const CTR_HEADERS = [
  'Container No',
  'Actual Seal No.',
  'Custom Seal No.',
  'Type',
  'Description',
] as const;

const CTR_SHARES = [0.18, 0.16, 0.16, 0.12, 0.38] as const;

export function isImportCargoManifestCode(code: string): boolean {
  const needle = code.trim().toUpperCase();
  if (!needle) return false;
  if (needle === IMPORT_CARGO_MANIFEST_CODE) return true;
  const twenty = needle.match(/^(.*_REPORT)_(\d+)FORMAT$/);
  if (twenty && `${twenty[1]}_FORMAT` === IMPORT_CARGO_MANIFEST_CODE) return true;
  return needle.replace(/_20FORMAT$/, '_FORMAT') === IMPORT_CARGO_MANIFEST_CODE;
}

type CargoRow = {
  cells: string[];
  pcs?: number;
  weight?: number;
  volume?: number;
};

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

function parseNum(raw: string | undefined): number {
  if (!raw) return 0;
  const n = Number(String(raw).replace(/,/g, '').replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

function formatNum(n: number, digits = 3): string {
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

function partyBlock(prefix: string, lines: string[] | undefined): string {
  const cleaned = (lines || []).map((l) => safePdfText(l, '').trim()).filter(Boolean);
  if (!cleaned.length) return '';
  return [`(${prefix}) ${cleaned[0]}`, ...cleaned.slice(1)].join('\n');
}

function buildPartyCell(data: InvoiceFormatPdfData): string {
  return [
    partyBlock('Shipper', data.shipperLines),
    partyBlock('Consignee', data.consigneeLines),
    partyBlock('Notify', data.notifyLines),
  ]
    .filter(Boolean)
    .join('\n');
}

function buildCommodity(data: InvoiceFormatPdfData): string {
  const raw = safePdfText(data.commodity || '', '').trim();
  const freight = safePdfText(data.freightTermsNote || '', '').trim();
  const stc = raw
    ? /^STC:/i.test(raw)
      ? raw
      : `STC: ${raw}`
    : data.entityBound
      ? ''
      : 'STC: BINDING MATERIALS';
  const terms =
    freight ||
    (data.entityBound ? '' : "FREIGHT PREPAID ALL CHARGES ARE CONSIGNEE'S ACCOUNT");
  return [stc, terms].filter(Boolean).join('\n');
}

function buildCargoRows(data: InvoiceFormatPdfData): CargoRow[] {
  if (data.tableRows?.length) {
    return data.tableRows.map((row) => {
      const cells = row.map((c) => safePdfText(c || '', ''));
      while (cells.length < 10) cells.push('');
      return {
        cells: cells.slice(0, 10),
        pcs: parseNum(cells[6]),
        weight: parseNum(cells[7]),
        volume: parseNum(cells[8]),
      };
    });
  }

  const bl = safePdfText(data.hblNo || data.hawbNo || data.jobNumber || '', '').trim();
  const delivery = safePdfText(
    data.placeOfDelivery || data.pod || data.portOfDischarge || '',
    '',
  ).trim();
  const parties = buildPartyCell(data);
  const commodity = buildCommodity(data);
  const marks = safePdfText(data.marks || '', data.entityBound ? '' : 'MARKS');
  const pcs = safePdfText(data.pieces || '', data.entityBound ? '' : '20');
  const weight = safePdfText(data.grossWeight || '', data.entityBound ? '' : '4,500.000');
  const volume = safePdfText(data.measurement || '', data.entityBound ? '' : '4.560');
  const remarks = safePdfText(data.remarks || '', '');

  if (!bl && !parties && data.entityBound) return [];

  return [
    {
      pcs: parseNum(pcs),
      weight: parseNum(weight),
      volume: parseNum(volume),
      cells: [
        bl || (data.entityBound ? '' : 'JEAMAA20190201'),
        '',
        delivery || (data.entityBound ? '' : 'CHENNAI'),
        parties ||
          (data.entityBound
            ? ''
            : '(Shipper) AL ANSARI LIGHTS AND DESIGN CO WLL\n(Consignee) 3M LOGISTICS SERVICE'),
        commodity,
        marks,
        pcs,
        weight,
        volume,
        remarks,
      ],
    },
  ];
}

function widths(contentW: number, shares: readonly number[]): number[] {
  return shares.map((s) => contentW * s);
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

function drawTableHeader(
  page: PDFPage,
  yTop: number,
  headers: readonly string[],
  colW: number[],
  font: PDFFont,
  bold: PDFFont,
  fill = HEADER_BLUE,
): number {
  const contentW = colW.reduce((s, w) => s + w, 0);
  const headerH = 18;
  const y = yTop - headerH;
  page.drawRectangle({
    x: MARGIN_X,
    y,
    width: contentW,
    height: headerH,
    color: fill,
  });
  page.drawRectangle({
    x: MARGIN_X,
    y,
    width: contentW,
    height: headerH,
    borderColor: RULE,
    borderWidth: 0.6,
  });
  let x = MARGIN_X;
  headers.forEach((label, i) => {
    const w = colW[i]!;
    if (i > 0) {
      page.drawLine({
        start: { x, y },
        end: { x, y: y + headerH },
        thickness: 0.4,
        color: RULE,
      });
    }
    const lines = wrapText(bold, label, HDR, w - PAD_X * 2, 2);
    lines.forEach((line, li) => {
      page.drawText(line, {
        x: x + PAD_X,
        y: y + headerH - 7 - li * 7.5,
        size: HDR,
        font: bold,
        color: INK,
      });
    });
    x += w;
  });
  void font;
  return y;
}

function paintCells(
  page: PDFPage,
  y: number,
  cellLines: string[][],
  colW: number[],
  height: number,
  font: PDFFont,
): number {
  const contentW = colW.reduce((s, w) => s + w, 0);
  const bottom = y - height;
  page.drawRectangle({
    x: MARGIN_X,
    y: bottom,
    width: contentW,
    height,
    borderColor: RULE,
    borderWidth: 0.55,
  });
  let x = MARGIN_X;
  cellLines.forEach((lines, i) => {
    const w = colW[i]!;
    if (i > 0) {
      page.drawLine({
        start: { x, y: bottom },
        end: { x, y },
        thickness: 0.4,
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
  return bottom;
}

/**
 * Dynamic Import Cargo Manifest:
 * cyan title, meta grid, routing + container strips, cargo table with
 * growing rows and whole-row page breaks (no mid-row slice / pin overlap).
 */
export async function generateImportCargoManifestPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isImportCargoManifestCode(code)) return null;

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

  const manifestNo = pickField(
    data,
    demoGrid,
    [/Job|Manifest|Shipment/i],
    data.jobNumber || data.shipmentNumber || data.referenceNo,
  );
  const jobDate = safePdfText(data.invoiceDate || data.etd || '', '');
  const meta = {
    deliveryAgent: [companyName, companyAddress, companyPhone ? `PHONE: ${companyPhone}` : '']
      .filter(Boolean)
      .join('\n'),
    terminal:
      pickField(data, demoGrid, [/Terminal/i], undefined) ||
      (!data.entityBound
        ? 'CHENNAI CONTAINER TERMINAL\nCHENNAI PORT AUTHORITY BUILDING'
        : ''),
    job: [manifestNo, jobDate].filter(Boolean).join(' / '),
    mbl: pickField(
      data,
      demoGrid,
      [/MBL|MAWB/i],
      data.mawbNo || data.bookingNo || data.referenceNo,
    ),
    por: pickField(data, demoGrid, [/Place of Receipt|POR/i], data.placeOfReceipt),
    pol: pickField(data, demoGrid, [/Port of Loading|POL/i], data.pol || data.portOfLoading),
    pod: pickField(
      data,
      demoGrid,
      [/Port of Discharge|POD/i],
      data.pod || data.portOfDischarge,
    ),
    pofd: pickField(
      data,
      demoGrid,
      [/Final Dest/i],
      data.placeOfDelivery || data.pod,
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
      (!data.entityBound ? 'LCL' : ''),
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

  const cargoRows = buildCargoRows(hydrated);
  const routeCells = [
    '10',
    'SEA',
    meta.pod || (!data.entityBound ? 'JEBEL ALI' : ''),
    meta.etd || (!data.entityBound ? '01-FEB-19' : ''),
    meta.pol || (!data.entityBound ? 'CHENNAI (EX MADRAS)' : ''),
    meta.eta || (!data.entityBound ? '08-FEB-19' : ''),
    meta.vessel || (!data.entityBound ? 'MSC MARINA / 982W' : ''),
    data.entityBound ? '' : 'CONFIRMED',
    data.entityBound ? '' : 'VESSEL SAILED',
  ];
  const containerCells = [
    safePdfText(data.containerNo || '', data.entityBound ? '' : 'TTNU1982735'),
    safePdfText(data.sealNo || '', data.entityBound ? '' : 'SL9878999'),
    safePdfText(data.sealNo || '', data.entityBound ? '' : 'SL9878999'),
    safePdfText(data.containerType || '', data.entityBound ? '' : "20' DC"),
    data.entityBound ? '' : 'CONSOLE CONTAINER 1X20',
  ];

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const logo = await embedOrganizationPdfLogo(pdf, logoUrl, {
    maxHeight: LOGO_MAX_H,
    allowProductFallback: true,
  });

  const contentW = PAGE_W - MARGIN_X * 2;
  const cargoW = widths(contentW, CARGO_SHARES);
  const routeW = widths(contentW, ROUTE_SHARES);
  const ctrW = widths(contentW, CTR_SHARES);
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

  const totalPcs = cargoRows.reduce((s, r) => s + (r.pcs || 0), 0);
  const totalWeight = cargoRows.reduce((s, r) => s + (r.weight || 0), 0);
  const totalVolume = cargoRows.reduce((s, r) => s + (r.volume || 0), 0);

  type Prep = { cellLines: string[][]; height: number };
  const preparedCargo: Prep[] = cargoRows.map((row) => {
    const cellLines = row.cells.map((cell, i) =>
      wrapText(font, cell, BODY, cargoW[i]! - PAD_X * 2, MAX_LINES),
    );
    const lineCount = Math.max(1, ...cellLines.map((l) => l.length || 1));
    return { cellLines, height: PAD_Y * 2 + lineCount * LINE_H };
  });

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

  const drawLetterhead = (page: PDFPage): number => {
    let y = PAGE_H - BORDER_INSET - 8;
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
    const companyMaxW = Math.min(260, contentW * 0.4);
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
      ry -= 14;
    }
    for (const line of wrapText(
      font,
      [companyAddress, companyWeb ? `WEB : ${companyWeb}` : ''].filter(Boolean).join('\n'),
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
    return Math.min(y - (logo.image ? logoDrawH : 0), ry) - 6;
  };

  const drawTitle = (page: PDFPage, y: number): number => {
    const titleH = 22;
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
    const title = `CARGO MANIFEST NO - ${manifestNo || '—'}`;
    const tw = measure(bold, title, 11);
    page.drawText(title, {
      x: MARGIN_X + (contentW - tw) / 2,
      y: y - titleH + 6.5,
      size: 11,
      font: bold,
      color: INK,
    });
    return y - titleH - 6;
  };

  const drawMeta = (page: PDFPage, yTop: number): number => {
    const labelW = 108;
    const colW = contentW / 2;
    const valueW = colW - labelW - 12;
    const leftFields: Array<[string, string]> = [
      ['Delivery Agent', meta.deliveryAgent],
      ['Job No', meta.job],
      ['Place of Receipt', meta.por],
      ['Port of Discharge', meta.pod],
      ['Place of Delivery', meta.podel],
      ['ETA', meta.eta],
      ['Vessel / Voyage', meta.vessel],
    ];
    const rightFields: Array<[string, string]> = [
      ['Terminal', meta.terminal],
      ['MBL No', meta.mbl],
      ['Port of Loading', meta.pol],
      ['Port of Final Destination', meta.pofd],
      ['ETD', meta.etd],
      ['Carrier', meta.carrier],
      ['Service Type', meta.service],
    ];

    const measureCol = (fields: Array<[string, string]>) => {
      let h = 0;
      for (const [, value] of fields) {
        const n = Math.max(1, wrapText(font, value, META, valueW, 5).length);
        h += n * (META + 2) + 3;
      }
      return h;
    };
    const blockH = Math.max(measureCol(leftFields), measureCol(rightFields)) + 8;
    const bottom = yTop - blockH;
    page.drawRectangle({
      x: MARGIN_X,
      y: bottom,
      width: contentW,
      height: blockH,
      borderColor: RULE,
      borderWidth: 0.7,
    });
    page.drawLine({
      start: { x: MARGIN_X + colW, y: bottom },
      end: { x: MARGIN_X + colW, y: yTop },
      thickness: 0.55,
      color: RULE,
    });

    const paintCol = (fields: Array<[string, string]>, x: number) => {
      let y = yTop - 8;
      for (const [label, value] of fields) {
        page.drawText(`${label} :`, {
          x: x + 4,
          y,
          size: META,
          font: bold,
          color: INK,
        });
        const lines = wrapText(font, value, META, valueW, 5);
        lines.forEach((line, i) => {
          page.drawText(line, {
            x: x + 4 + labelW,
            y: y - i * (META + 2),
            size: META,
            font,
            color: INK,
          });
        });
        y -= Math.max(1, lines.length) * (META + 2) + 3;
      }
    };
    paintCol(leftFields, MARGIN_X);
    paintCol(rightFields, MARGIN_X + colW);
    return bottom - 6;
  };

  const drawSectionTitle = (page: PDFPage, y: number, text: string): number => {
    page.drawText(text, {
      x: MARGIN_X,
      y: y - 10,
      size: 8,
      font: bold,
      color: NAVY,
    });
    return y - 14;
  };

  const drawSimpleTable = (
    page: PDFPage,
    yTop: number,
    headers: readonly string[],
    colW: number[],
    rows: string[][],
  ): number => {
    let y = drawTableHeader(page, yTop, headers, colW, font, bold);
    for (const row of rows) {
      const cellLines = row.map((cell, i) =>
        wrapText(font, cell, BODY, colW[i]! - PAD_X * 2, 4),
      );
      const lineCount = Math.max(1, ...cellLines.map((l) => l.length || 1));
      const h = PAD_Y * 2 + lineCount * LINE_H;
      y = paintCells(page, y, cellLines, colW, h, font);
    }
    return y - 6;
  };

  const floor = BORDER_INSET + FOOTER_H + 14;
  const pages: PDFPage[] = [];
  let cargoIndex = 0;

  // Page 1: header + routing + container + start of cargo
  {
    const page = pdf.addPage([PAGE_W, PAGE_H]);
    pages.push(page);
    drawPageBorder(page);
    let y = drawLetterhead(page);
    y = drawTitle(page, y);
    y = drawMeta(page, y);
    y = drawSectionTitle(page, y, 'Routing Details');
    y = drawSimpleTable(page, y, ROUTE_HEADERS, routeW, [
      data.entityBound && !meta.vessel && !meta.pol ? routeCells.map(() => '') : routeCells,
    ]);
    y = drawSectionTitle(page, y, 'Container Details');
    y = drawSimpleTable(page, y, CTR_HEADERS, ctrW, [
      containerCells.every((c) => !c) ? containerCells : containerCells,
    ]);
    y = drawTableHeader(page, y, CARGO_HEADERS, cargoW, font, bold, TITLE_CYAN);

    while (cargoIndex < preparedCargo.length) {
      const row = preparedCargo[cargoIndex]!;
      if (y - row.height < floor + 30) break;
      y = paintCells(page, y, row.cellLines, cargoW, row.height, font);
      cargoIndex += 1;
    }

    (page as PDFPage & { __y?: number }).__y = y;
  }

  // Continuation pages for remaining cargo (header + table only)
  while (cargoIndex < preparedCargo.length) {
    const page = pdf.addPage([PAGE_W, PAGE_H]);
    pages.push(page);
    drawPageBorder(page);
    let y = PAGE_H - BORDER_INSET - 12;
    if (companyName) {
      page.drawText(companyName.toUpperCase(), {
        x: MARGIN_X,
        y: y - 9,
        size: 9,
        font: bold,
        color: NAVY,
      });
    }
    const cont = `CARGO MANIFEST NO - ${manifestNo || '—'} (continued)`;
    page.drawText(cont, {
      x: PAGE_W - MARGIN_X - measure(bold, cont, 9),
      y: y - 9,
      size: 9,
      font: bold,
      color: INK,
    });
    y -= 16;
    page.drawLine({
      start: { x: MARGIN_X, y },
      end: { x: PAGE_W - MARGIN_X, y },
      thickness: 0.7,
      color: TITLE_CYAN,
    });
    y -= 8;
    y = drawTableHeader(page, y, CARGO_HEADERS, cargoW, font, bold, TITLE_CYAN);

    while (cargoIndex < preparedCargo.length) {
      const row = preparedCargo[cargoIndex]!;
      if (y - row.height < floor + 30) break;
      y = paintCells(page, y, row.cellLines, cargoW, row.height, font);
      cargoIndex += 1;
    }
    (page as PDFPage & { __y?: number }).__y = y;
  }

  const last = pages[pages.length - 1]!;
  let y = (last as PDFPage & { __y?: number }).__y ?? floor + 40;
  if (cargoRows.length) {
    const totalsY = y - 12;
    const pcsX = MARGIN_X + cargoW.slice(0, 6).reduce((s, w) => s + w, 0) + PAD_X;
    const weightX = MARGIN_X + cargoW.slice(0, 7).reduce((s, w) => s + w, 0) + PAD_X;
    const volX = MARGIN_X + cargoW.slice(0, 8).reduce((s, w) => s + w, 0) + PAD_X;
    last.drawText('Total', {
      x: pcsX - measure(bold, 'Total', BODY) - 8,
      y: totalsY,
      size: BODY,
      font: bold,
      color: INK,
    });
    if (totalPcs) {
      last.drawText(String(totalPcs), {
        x: pcsX,
        y: totalsY,
        size: BODY,
        font: bold,
        color: INK,
      });
    }
    if (totalWeight) {
      last.drawText(formatNum(totalWeight), {
        x: weightX,
        y: totalsY,
        size: BODY,
        font: bold,
        color: INK,
      });
    }
    if (totalVolume) {
      last.drawText(formatNum(totalVolume), {
        x: volX,
        y: totalsY,
        size: BODY,
        font: bold,
        color: INK,
      });
    }
    y = totalsY - 14;
  }

  const remarks =
    safePdfText(data.remarks || '', '').trim() ||
    (!data.entityBound ? '1X20 CONSOLE CONTAINERS' : '');
  if (remarks) {
    last.drawText(`Remarks : ${truncateToWidth(font, remarks, BODY, contentW - 60)}`, {
      x: MARGIN_X,
      y: Math.max(y, floor + 8),
      size: BODY,
      font,
      color: INK,
    });
  }

  pages.forEach((page, i) => drawFooter(page, i, pages.length));

  const bytes = await pdf.save();
  return new Blob([bytes], { type: 'application/pdf' });
}
