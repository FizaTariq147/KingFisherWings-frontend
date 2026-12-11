import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { resolveCommercialPdfLogoUrl } from '../constants/reportBranding.constants';
import { getOtherReportsFormatUiLayout } from '../data/otherReportsFormatUiLayouts';
import { resolveReportOrgChrome } from './resolveReportOrgChrome';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const FREIGHT_MANIFEST_GROUPAGE_IMPORTS_CODE =
  'FREIGHT_MANIFEST_FOR_GROUPAGE_IMPORTS_LCL_REPORT_FORMAT';

/** Landscape face matching the Fresa groupage-imports sample (~791×611). */
const PAGE_W = 791.04;
const PAGE_H = 611.04;
/** Outer content inset — page border sits just inside the MediaBox. */
const BORDER_INSET = 14;
const MARGIN_X = 28;
const MARGIN_BOTTOM = 42;
const NAVY = rgb(0.055, 0.302, 0.584);
const TITLE_BLUE = rgb(0.12, 0.42, 0.7);
const ACCENT = rgb(0.133, 0.522, 0.784);
const CYAN = rgb(0.6, 0.839, 1);
const ORANGE = rgb(0.965, 0.635, 0.106);
const RED = rgb(0.871, 0.122, 0.145);
const PANEL = rgb(0.898, 0.945, 0.976);
const INK = rgb(0.08, 0.08, 0.08);
const MUTED = rgb(0.35, 0.35, 0.35);
const RULE = rgb(0.12, 0.12, 0.12);
const WHITE = rgb(1, 1, 1);
const FOOTER_H = 18;
const HEADER_ACCENT_H = 4;
const ELLIPSIS = '...';
const BODY_SIZE = 7.5;
const META_SIZE = 8;
const HEADER_SIZE = 7;
const LINE_H = 10;
const CELL_PAD_X = 4;
const CELL_PAD_Y = 4.5;
const MAX_CELL_LINES = 22;
const LOGO_MAX_H = 40;
const LOGO_MAX_W = 110;

/**
 * Pin columns:
 * BL No | Origin | Destination | Shipper / Consignee / Notify |
 * No of Pcs | Volume (CBM) | Weight | Charges (USD) | Remarks
 */
const COL_HEADERS = [
  'BL No',
  'Origin',
  'Destination',
  'Shipper / Consignee / Notify',
  'No of Pcs',
  'Volume (CBM)',
  'Weight',
  'Charges (USD)',
  'Remarks',
] as const;

const COL_SHARES = [
  0.095, // BL
  0.05, // Origin
  0.055, // Dest
  0.255, // Parties — wider so addresses wrap cleanly
  0.05, // Pcs
  0.065, // Volume
  0.07, // Weight
  0.24, // Charges — wider so charge lines don't collide
  0.12, // Remarks
] as const;

/** Canonical + measure-dupe aliases (…_REPORT_20FORMAT from URL encoding). */
export function isFreightManifestGroupageImportsCode(code: string): boolean {
  const needle = code.trim().toUpperCase();
  if (!needle) return false;
  if (needle === FREIGHT_MANIFEST_GROUPAGE_IMPORTS_CODE) return true;
  // FREIGHT_MANIFEST_FOR_GROUPAGE_IMPORTS_LCL_REPORT_20FORMAT → …_REPORT_FORMAT
  const twenty = needle.match(/^(.*_REPORT)_(\d+)FORMAT$/);
  if (twenty && `${twenty[1]}_FORMAT` === FREIGHT_MANIFEST_GROUPAGE_IMPORTS_CODE) {
    return true;
  }
  return needle.replace(/_20FORMAT$/, '_FORMAT') === FREIGHT_MANIFEST_GROUPAGE_IMPORTS_CODE;
}

type ManifestRow = {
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
  if (lines.length === maxLines) {
    const flat = raw.replace(/\s+/g, ' ');
    if (lines.join(' ').length < flat.length) {
      lines[maxLines - 1] = truncateToWidth(font, lines[maxLines - 1]!, size, maxWidth);
    }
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

function buildChargesText(data: InvoiceFormatPdfData): string {
  const currency = safePdfText(data.currencyCode || 'USD', 'USD').trim() || 'USD';
  const fromLines = (data.lines || [])
    .map((line) => {
      const desc = safePdfText(line.description || '', '').trim();
      const amount = safePdfText(line.amount || '', '').trim();
      const lineCur = safePdfText(line.currency || currency, currency).trim();
      if (!desc && !amount) return '';
      if (desc && amount) return `${desc} : ${amount}`;
      return desc || amount;
    })
    .filter(Boolean);
  if (fromLines.length) {
    const total = (data.lines || []).reduce((s, l) => s + parseNum(l.amount), 0);
    const head = total ? `Total Charges: ${formatNum(total)}` : '';
    return [head, ...fromLines].filter(Boolean).join('\n');
  }
  if (data.entityBound) return '';
  return 'Total Charges: 861.00\nDELIVERY ORDER CHARGES : 275.00\nCFS CHARGE : 100.00';
}

function joinParty(prefix: string, lines: string[] | undefined): string {
  const cleaned = (lines || []).map((l) => safePdfText(l, '').trim()).filter(Boolean);
  if (!cleaned.length) return '';
  return [`(${prefix})${cleaned[0]}`, ...cleaned.slice(1)].join('\n');
}

function buildPartyBlock(data: InvoiceFormatPdfData): string {
  const shipper = joinParty('SH', data.shipperLines);
  const consignee = joinParty('CO', data.consigneeLines);
  const notify = joinParty('NT', data.notifyLines);
  return [shipper, consignee, notify].filter(Boolean).join('\n');
}

/** Map 12-col LCL-exports consolidation rows → groupage 9-col rows. */
function mapExportsTableRowToGroupage(row: string[]): string[] {
  const cells = row.map((c) => safePdfText(c || '', ''));
  while (cells.length < 12) cells.push('');
  const parties = [cells[3], cells[4]].filter(Boolean).join('\n');
  return [
    cells[0] || '',
    cells[1] || '',
    cells[2] || '',
    parties,
    cells[7] || '',
    cells[9] || '',
    cells[8] || '',
    cells[10] || '',
    cells[11] || '',
  ];
}

function buildRows(data: InvoiceFormatPdfData): ManifestRow[] {
  if (data.tableRows?.length) {
    return data.tableRows.map((row) => {
      const mapped =
        row.length >= 12
          ? mapExportsTableRowToGroupage(row)
          : row.length >= 9
            ? row.map((c) => safePdfText(c || '', ''))
            : (() => {
                const cells = row.map((c) => safePdfText(c || '', ''));
                while (cells.length < 9) cells.push('');
                return cells.slice(0, 9);
              })();
      while (mapped.length < 9) mapped.push('');
      return {
        cells: mapped.slice(0, 9),
        pcs: parseNum(mapped[4]),
        volume: parseNum(mapped[5]),
        weight: parseNum(mapped[6]),
      };
    });
  }

  const bl = safePdfText(data.hblNo || data.jobNumber || data.referenceNo || '', '').trim();
  const origin = safePdfText(data.pol || data.portOfLoading || '', '').trim();
  const dest = safePdfText(data.pod || data.portOfDischarge || '', '').trim();
  const parties = buildPartyBlock(data);
  const charges = buildChargesText(data);
  const remarks = safePdfText(data.remarks || '', '').trim();
  const pcs = safePdfText(data.pieces || '', data.entityBound ? '' : '17');
  const volume = safePdfText(data.measurement || '', data.entityBound ? '' : '4.60');
  const weight = safePdfText(data.grossWeight || '', data.entityBound ? '' : '4,500.00');

  const hasAny = bl || parties || charges || pcs || origin || dest;
  if (!hasAny && data.entityBound) return [];

  return [
    {
      pcs: parseNum(pcs),
      volume: parseNum(volume),
      weight: parseNum(weight),
      cells: [
        bl || (data.entityBound ? '' : 'MAA/JEA/1800006'),
        origin || (data.entityBound ? '' : 'INMAA'),
        dest || (data.entityBound ? '' : 'AEJEA'),
        parties ||
          (data.entityBound
            ? ''
            : '(CO) MOONSTAR LOGISTICS DUBAI LLC\nDUBAI UNITED ARAB EMIRATES'),
        pcs,
        volume,
        weight,
        charges,
        remarks,
      ],
    },
  ];
}

function buildColWidths(contentW: number): number[] {
  return COL_SHARES.map((share) => contentW * share);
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
    borderColor: NAVY,
    borderWidth: 1.25,
  });
}

/** Thin cyan | navy | orange | red accent under the letterhead. */
function drawHeaderColorBar(page: PDFPage, x: number, y: number, width: number) {
  const colors = [CYAN, ACCENT, ORANGE, RED];
  const seg = width / colors.length;
  colors.forEach((color, i) => {
    page.drawRectangle({
      x: x + i * seg,
      y: y - HEADER_ACCENT_H,
      width: seg,
      height: HEADER_ACCENT_H,
      color,
    });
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
      y: y - i * (META_SIZE + 2),
      size: META_SIZE,
      font,
      color: INK,
    });
  });
  return Math.max(1, lines.length) * (META_SIZE + 2) + 4;
}

/**
 * Dynamic FREIGHT MANIFEST (Groupage Imports LCL):
 * blue title with MBL, meta grid, container strip, dynamic table rows
 * (Shipper/Consignee/Notify + Charges), clean borders, continuation pages.
 */
export async function generateFreightManifestGroupageImportsPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isFreightManifestGroupageImportsCode(code)) return null;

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

  const mbl = pickField(data, demoGrid, [/^MBL/i], data.referenceNo || data.bookingNo);
  const meta = {
    consignee: (data.consigneeLines || demo?.partyMid?.lines || []).join('\n'),
    deliveryAgent: [companyName, companyAddress].filter(Boolean).join('\n'),
    originAgent: pickField(data, demoGrid, [/Origin Agent/i], data.shipperLines?.[0]) ||
      (data.entityBound ? '' : (demo?.partyLeft?.lines || []).join('\n')),
    job: pickField(data, demoGrid, [/Job/i], data.jobNumber),
    hbl: pickField(data, demoGrid, [/^HBL/i], data.hblNo),
    mbl,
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
      [/Final Dest|Place of Delivery/i],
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
    vessel: pickField(data, demoGrid, [/Vessel/i], data.vesselFlight),
    service: pickField(data, demoGrid, [/Service/i], data.loadType) || (!data.entityBound ? 'LCL' : ''),
    ppcc: pickField(data, demoGrid, [/PP\/CC|Prepaid/i], data.incoterm || data.freightTermsNote) ||
      (!data.entityBound ? 'PREPAID' : ''),
    container: pickField(
      data,
      demoGrid,
      [/Container/i],
      [data.containerNo, data.containerType].filter(Boolean).join(' / ') || data.containerNo,
    ),
    containerType: pickField(data, demoGrid, [/^Type$/i], data.containerType) ||
      (!data.entityBound ? "20' STANDARD" : ''),
    seal: pickField(data, demoGrid, [/Seal/i], data.sealNo),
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
  if (!meta.consignee && hydrated.consigneeLines?.length) {
    meta.consignee = hydrated.consigneeLines.join('\n');
  }

  const rows = buildRows(hydrated);

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const logo = await embedOrganizationPdfLogo(pdf, logoUrl, {
    maxHeight: LOGO_MAX_H,
    allowProductFallback: true,
  });

  const contentW = PAGE_W - MARGIN_X * 2;
  const colWidths = buildColWidths(contentW);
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

  const drawLetterhead = (page: PDFPage): number => {
    let y = PAGE_H - BORDER_INSET - 8;
    let logoDrawW = logo.width;
    let logoDrawH = logo.height;
    if (logo.image) {
      if (logoDrawW > LOGO_MAX_W) {
        const scale = LOGO_MAX_W / logoDrawW;
        logoDrawW *= scale;
        logoDrawH *= scale;
      }
      if (logoDrawH > LOGO_MAX_H) {
        const scale = LOGO_MAX_H / logoDrawH;
        logoDrawW *= scale;
        logoDrawH *= scale;
      }
      page.drawImage(logo.image, {
        x: MARGIN_X,
        y: y - logoDrawH,
        width: logoDrawW,
        height: logoDrawH,
      });
    }

    // Company block stays in the right half so it never collides with the logo.
    const companyMaxW = Math.min(280, contentW * 0.42);
    const right = PAGE_W - MARGIN_X;
    let ry = y - 2;
    if (companyName) {
      const name = companyName.toUpperCase();
      const size = 11;
      const nameLine = truncateToWidth(bold, name, size, companyMaxW);
      page.drawText(nameLine, {
        x: right - measure(bold, nameLine, size),
        y: ry - size,
        size,
        font: bold,
        color: NAVY,
      });
      ry -= size + 3;
    }
    const addrBits = [companyAddress, companyWeb ? `WEB : ${companyWeb}` : '']
      .filter(Boolean)
      .join('\n');
    wrapText(font, addrBits, 7, companyMaxW, 3).forEach((line) => {
      page.drawText(line, {
        x: right - measure(font, line, 7),
        y: ry - 7,
        size: 7,
        font,
        color: MUTED,
      });
      ry -= 9.5;
    });
    const phoneLine = companyPhone ? `PHONE: ${companyPhone}` : '';
    const emailLine = companyEmail ? `EMAIL: ${companyEmail}` : '';
    for (const line of [phoneLine, emailLine].filter(Boolean)) {
      const drawn = truncateToWidth(font, line, 7, companyMaxW);
      page.drawText(drawn, {
        x: right - measure(font, drawn, 7),
        y: ry - 7,
        size: 7,
        font,
        color: MUTED,
      });
      ry -= 9.5;
    }

    return Math.min(y - (logo.image ? logoDrawH : 0), ry) - 8;
  };

  /** Full page-1 header: letterhead + color accent + blue title + meta + container strip. */
  const drawPage1Header = (page: PDFPage): number => {
    let y = drawLetterhead(page);

    drawHeaderColorBar(page, MARGIN_X, y, contentW);
    y -= HEADER_ACCENT_H + 4;

    const titleH = 20;
    page.drawRectangle({
      x: MARGIN_X,
      y: y - titleH,
      width: contentW,
      height: titleH,
      color: TITLE_BLUE,
    });
    // Colorful border around the title band (cyan left / orange right accents).
    page.drawRectangle({
      x: MARGIN_X,
      y: y - titleH,
      width: contentW,
      height: titleH,
      borderColor: ORANGE,
      borderWidth: 1.1,
    });
    page.drawRectangle({
      x: MARGIN_X,
      y: y - titleH,
      width: 4,
      height: titleH,
      color: CYAN,
    });
    page.drawRectangle({
      x: MARGIN_X + contentW - 4,
      y: y - titleH,
      width: 4,
      height: titleH,
      color: RED,
    });
    const title = `FREIGHT MANIFEST / MBL No - ${mbl || '—'}`;
    drawCentered(page, title, MARGIN_X, contentW, y - titleH + 5.5, 12, bold, WHITE);
    y -= titleH + 8;

    const leftX = MARGIN_X;
    const rightX = MARGIN_X + contentW * 0.52;
    const labelW = 108;
    const leftValueW = contentW * 0.48 - labelW - 8;
    const rightValueW = contentW * 0.48 - labelW - 8;

    const leftFields: Array<[string, string]> = [
      ['Consignee', meta.consignee],
      ['Delivery Agent', meta.deliveryAgent],
      ['Job No', meta.job],
      ['HBL No', meta.hbl],
      ['Port of Loading', meta.pol],
      ['Port of Final Destination', meta.pofd],
      ['ETD', meta.etd],
      ['Carrier', meta.carrier],
      ['Service Type', meta.service],
    ];
    const rightFields: Array<[string, string]> = [
      ['Origin Agent', meta.originAgent],
      ['MBL No', meta.mbl],
      ['Place of Receipt', meta.por],
      ['Port of Discharge', meta.pod],
      ['Place of Delivery', meta.podel],
      ['ETA', meta.eta],
      ['Vessel / Voyage', meta.vessel],
      ['PP/CC', meta.ppcc],
    ];

    let leftY = y;
    for (const [label, value] of leftFields) {
      leftY -= drawLabelValue(
        page,
        label,
        value,
        leftX,
        leftY,
        labelW,
        leftValueW,
        font,
        bold,
      );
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
    y = Math.min(leftY, rightY) - 6;

    // Container strip — header row + value row with intact borders
    const headH = 14;
    const valH = 16;
    const stripH = headH + valH;
    const colW = contentW / 3;
    page.drawRectangle({
      x: MARGIN_X,
      y: y - headH,
      width: contentW,
      height: headH,
      color: TITLE_BLUE,
    });
    page.drawRectangle({
      x: MARGIN_X,
      y: y - stripH,
      width: contentW,
      height: stripH,
      borderColor: RULE,
      borderWidth: 0.75,
    });
    page.drawLine({
      start: { x: MARGIN_X, y: y - headH },
      end: { x: MARGIN_X + contentW, y: y - headH },
      thickness: 0.55,
      color: RULE,
    });
    for (let i = 1; i < 3; i++) {
      page.drawLine({
        start: { x: MARGIN_X + i * colW, y: y - stripH },
        end: { x: MARGIN_X + i * colW, y },
        thickness: 0.55,
        color: RULE,
      });
    }
    const stripLabels = ['Container No', 'Type', 'Seal No'] as const;
    const stripValues = [
      meta.container || data.containerNo || '',
      meta.containerType,
      meta.seal,
    ];
    stripLabels.forEach((label, i) => {
      const x = MARGIN_X + i * colW + 5;
      page.drawText(label, {
        x,
        y: y - 10,
        size: 7,
        font: bold,
        color: WHITE,
      });
      page.drawText(
        truncateToWidth(font, safePdfText(stripValues[i] || '', ''), 8.5, colW - 10),
        {
          x,
          y: y - headH - 11,
          size: 8.5,
          font,
          color: INK,
        },
      );
    });
    y -= stripH + 8;
    return y;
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
    const cont = `FREIGHT MANIFEST / MBL No - ${mbl || '—'} (continued)`;
    page.drawText(cont, {
      x: PAGE_W - MARGIN_X - measure(bold, cont, 9),
      y: y - 10,
      size: 9,
      font: bold,
      color: INK,
    });
    y -= 16;
    drawHeaderColorBar(page, MARGIN_X, y, contentW);
    return y - HEADER_ACCENT_H - 6;
  };

  /** Navy | orange | red colorful footer bar (layout colorfulFooter). */
  const drawFooter = (page: PDFPage, pageIndex: number, totalPages: number) => {
    const y = BORDER_INSET + 4;
    const navyW = contentW * 0.4;
    const orangeW = contentW * 0.3;
    const redW = contentW - navyW - orangeW;
    const textY = y + 5.5;
    const size = 6.5;

    page.drawRectangle({
      x: MARGIN_X,
      y,
      width: navyW,
      height: FOOTER_H,
      color: NAVY,
    });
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
    page.drawRectangle({
      x: MARGIN_X,
      y,
      width: contentW,
      height: FOOTER_H,
      borderColor: NAVY,
      borderWidth: 0.7,
    });

    const left = `Printed By : ${printedBy || '—'}`;
    const mid = `Printed Date : ${printedDate}`;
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
    page.drawText(truncateToWidth(font, powered, size, redW - measure(bold, right, size) - 16), {
      x: MARGIN_X + navyW + orangeW + 5,
      y: textY,
      size,
      font,
      color: WHITE,
    });
    page.drawText(right, {
      x: MARGIN_X + contentW - measure(bold, right, size) - 6,
      y: textY,
      size,
      font: bold,
      color: WHITE,
    });
  };

  const drawTableHeader = (page: PDFPage, yTop: number): number => {
    const headerH = 20;
    const y = yTop - headerH;
    page.drawRectangle({
      x: MARGIN_X,
      y,
      width: contentW,
      height: headerH,
      color: TITLE_BLUE,
    });
    page.drawRectangle({
      x: MARGIN_X,
      y,
      width: contentW,
      height: headerH,
      borderColor: ORANGE,
      borderWidth: 0.9,
    });
    let x = MARGIN_X;
    COL_HEADERS.forEach((label, i) => {
      const w = colWidths[i]!;
      page.drawLine({
        start: { x, y },
        end: { x, y: y + headerH },
        thickness: 0.45,
        color: WHITE,
      });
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
    page.drawLine({
      start: { x: MARGIN_X + contentW, y },
      end: { x: MARGIN_X + contentW, y: y + headerH },
      thickness: 0.45,
      color: WHITE,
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
    const rowH = row.height;
    const rowBottom = y - rowH;
    // Single outer rect + one vertical rule per column — avoids doubled borders.
    page.drawRectangle({
      x: MARGIN_X,
      y: rowBottom,
      width: contentW,
      height: rowH,
      borderColor: RULE,
      borderWidth: 0.6,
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
          y: y - CELL_PAD_Y - BODY_SIZE - li * LINE_H,
          size: BODY_SIZE,
          font,
          color: INK,
        });
      });
      x += w;
    });
    return rowBottom;
  };

  // Paint incrementally so page breaks use the real header height (dynamic rows).
  const paintedPages: Array<{ page: PDFPage; yAfterRows: number }> = [];
  let rowIndex = 0;
  const floor = BORDER_INSET + FOOTER_H + 14;
  const totalsReserve = rows.length ? 18 : 0;

  do {
    const page = pdf.addPage([PAGE_W, PAGE_H]);
    drawPageBorder(page);
    const pageIndex = paintedPages.length;
    let y =
      pageIndex === 0 ? drawPage1Header(page) : drawContinuationHeader(page);
    y = drawTableHeader(page, y);

    let placedOnPage = 0;
    while (rowIndex < prepared.length) {
      const row = prepared[rowIndex]!;
      const reserve =
        rowIndex === prepared.length - 1 ? totalsReserve : 0;
      if (placedOnPage > 0 && y - row.height - reserve < floor) break;
      // Oversized single row: still place it so pagination cannot stall.
      y = paintRow(page, y, row);
      rowIndex += 1;
      placedOnPage += 1;
    }

    paintedPages.push({ page, yAfterRows: y });
  } while (rowIndex < prepared.length);

  const pageCount = Math.max(1, paintedPages.length);
  const last = paintedPages[paintedPages.length - 1]!;
  if (rows.length) {
    const totalsY = last.yAfterRows - 14;
    const pcsX =
      MARGIN_X + colWidths.slice(0, 4).reduce((s, w) => s + w, 0) + CELL_PAD_X;
    const volX =
      MARGIN_X + colWidths.slice(0, 5).reduce((s, w) => s + w, 0) + CELL_PAD_X;
    const weightX =
      MARGIN_X + colWidths.slice(0, 6).reduce((s, w) => s + w, 0) + CELL_PAD_X;
    last.page.drawText('Total :', {
      x: pcsX - measure(bold, 'Total :', BODY_SIZE) - 6,
      y: totalsY,
      size: BODY_SIZE,
      font: bold,
      color: INK,
    });
    if (totalPcs) {
      last.page.drawText(String(totalPcs), {
        x: pcsX,
        y: totalsY,
        size: BODY_SIZE,
        font: bold,
        color: INK,
      });
    }
    if (totalVolume) {
      last.page.drawText(formatNum(totalVolume), {
        x: volX,
        y: totalsY,
        size: BODY_SIZE,
        font: bold,
        color: INK,
      });
    }
    if (totalWeight) {
      last.page.drawText(formatNum(totalWeight), {
        x: weightX,
        y: totalsY,
        size: BODY_SIZE,
        font: bold,
        color: INK,
      });
    }
  }

  paintedPages.forEach(({ page }, pageIndex) => {
    drawFooter(page, pageIndex, pageCount);
  });

  const bytes = await pdf.save();
  return new Blob([bytes], { type: 'application/pdf' });
}
