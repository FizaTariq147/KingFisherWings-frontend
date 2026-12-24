import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { resolveCommercialPdfLogoUrl } from '../constants/reportBranding.constants';
import { getArrivalNoticeFormatUiLayout } from '../data/arrivalNoticeFormatUiLayouts';
import { resolveReportOrgChrome } from './resolveReportOrgChrome';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';
import { liveTaxRate } from './arrivalNoticeLiveTax';

export const SEA_ARRIVAL_NOTICE_LCL_VIETNAM_CODE =
  'SEA_ARRIVAL_NOTICE_LCL_VIETNAM';

/** Portrait A4 matching sea_arrival_notice_lcl_vietnam_rpm_ref_422. */
const PAGE_W = 594;
const PAGE_H = 841.9;
const OUTER = 10;
const INNER = 13;
const MARGIN_X = 18;
const NAVY = rgb(15 / 255, 77 / 255, 150 / 255);
const HEADER_FILL = rgb(217 / 255, 234 / 255, 247 / 255);
const BLUE_RULE = rgb(34 / 255, 134 / 255, 200 / 255);
const INK = rgb(0.08, 0.08, 0.08);
const RULE = rgb(0.15, 0.15, 0.15);
const ELLIPSIS = '...';
const META = 8;
const HDR = 7;
const BODY = 7.5;
const PAD_X = 3;
const PAD_Y = 3;
const MAX_LINES = 14;
const LOGO_MAX_H = 42;
const LOGO_MAX_W = 100;
const LABEL_W = 118;
const COLON_GAP = 6;
const TITLE_SIZE = 12;
const TITLE_SUB = 11;

const CARGO_HEADERS = [
  'A PART OF CONT/SEAL',
  'PKG',
  'M3',
  'KGS',
  'COMM',
  'WAREHOUSE',
  "BILL'S STATUS",
] as const;
const CARGO_SHARES = [0.22, 0.08, 0.1, 0.1, 0.14, 0.16, 0.2] as const;

const CHARGE_HEADERS = [
  'NO.',
  'DESCRIPTION',
  'QTY',
  'UNIT',
  'CUR',
  'UNIT PRICE',
  'TAX',
  'TOTAL USD',
  'TOTAL VND',
] as const;
const CHARGE_SHARES = [0.05, 0.24, 0.06, 0.16, 0.06, 0.11, 0.08, 0.12, 0.12] as const;

export function isSeaArrivalNoticeLclVietnamCode(code: string): boolean {
  const needle = code.trim().toUpperCase();
  if (!needle) return false;
  if (needle === SEA_ARRIVAL_NOTICE_LCL_VIETNAM_CODE) return true;
  if (needle === 'SEA_ARRIVAL_NOTICE_LCL_VIETNAM_RPM_REF_422') return true;
  if (needle.includes('FCL')) return false;
  if (needle.includes('FORMAT_10')) return false;
  return (
    needle.includes('LCL') &&
    needle.includes('VIETNAM') &&
    needle.includes('ARRIVAL') &&
    needle.includes('SEA')
  );
}

async function loadFontBytes(url: string): Promise<Uint8Array | null> {
  try {
    const response = await fetch(url);
    if (response.ok) return new Uint8Array(await response.arrayBuffer());
  } catch {
    /* Node/vitest — fall through to public/ */
  }
  if (url.startsWith('/reports-fonts/')) {
    try {
      const { readFileSync } = await import('node:fs');
      const { resolve } = await import('node:path');
      return new Uint8Array(readFileSync(resolve(process.cwd(), `public${url}`)));
    } catch {
      return null;
    }
  }
  return null;
}

/** Preserve Unicode (Vietnamese labels); only normalize whitespace/dashes. */
function cleanText(value: string, fallback = ''): string {
  const cleaned = String(value || '')
    .replace(/\u2014/g, '-')
    .replace(/\u2013/g, '-')
    .replace(/\r\n/g, '\n')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return cleaned || fallback;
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
  const raw = cleanText(text);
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
          // Prefer hard wrap of long tokens over ellipsis truncation.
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
  const liveVal = cleanText(live || '');
  if (liveVal) return liveVal;
  if (data.entityBound) return '';
  for (const row of demoGrid || []) {
    if (keys.some((re) => re.test(row.k))) {
      const v = cleanText(row.v || '');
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
  const joined = (lines || []).map((l) => cleanText(l)).filter(Boolean).join('\n');
  if (joined) return joined;
  return entityBound ? '' : fallback;
}

function withDate(value: string, date: string): string {
  const v = value.trim();
  const d = date.trim();
  if (v && d && !v.includes(d)) return `${v} / ${d}`;
  return v || d;
}

function parseNum(raw: string): number {
  const n = Number(String(raw || '').replace(/,/g, '').replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

function formatMoney(n: number, digits = 3): string {
  if (!Number.isFinite(n)) return '';
  return n.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

type CargoRow = {
  contSeal: string;
  pkg: string;
  m3: string;
  kgs: string;
  comm: string;
  warehouse: string;
  status: string;
};

type ChargeRow = {
  no: string;
  description: string;
  qty: string;
  unit: string;
  cur: string;
  unitPrice: string;
  tax: string;
  totalUsd: string;
  totalVnd: string;
};

function buildCargoRows(data: InvoiceFormatPdfData): CargoRow[] {
  const fromTable = (data.tableRows || [])
    .map((row) => {
      const cells = row.map((c) => cleanText(c || ''));
      if (!cells.some(Boolean)) return null;
      return {
        contSeal: cells[0] || '',
        pkg: cells[1] || '',
        m3: cells[2] || '',
        kgs: cells[3] || '',
        comm: cells[4] || '',
        warehouse: cells[5] || '',
        status: cells[6] || '',
      } satisfies CargoRow;
    })
    .filter((r): r is CargoRow => Boolean(r));
  if (fromTable.length) return fromTable;

  const container = cleanText(data.containerNo || '');
  const seal = cleanText(data.sealNo || '');
  const pieces = cleanText(data.pieces || '');
  const m3 = cleanText(data.measurement || '');
  const kgs = cleanText(data.grossWeight || '');
  const commodity = cleanText(data.commodity || '');
  const warehouse = cleanText(
    String((data as { warehouse?: string }).warehouse || ''),
  );

  if (data.entityBound && !container && !pieces && !commodity && !m3) return [];

  const contSeal =
    container && seal
      ? `${container} / ${seal}`
      : container || (!data.entityBound ? '' : '');
  const pkg = pieces || (!data.entityBound ? '45' : '');

  return [
    {
      contSeal,
      pkg,
      m3: m3 || (!data.entityBound ? '400.000' : ''),
      kgs: kgs || '',
      comm: commodity || (!data.entityBound ? 'AS PER BILL' : ''),
      warehouse,
      status: data.entityBound ? '' : 'CREATED',
    },
  ];
}

function buildChargeRows(data: InvoiceFormatPdfData): ChargeRow[] {
  const currency = cleanText(data.currencyCode || 'INR', 'INR');
  const fromLines = (data.lines || [])
    .map((line, idx) => {
      const description = cleanText(line.description || '');
      const amount = cleanText(line.amount || '');
      if (!description && !amount) return null;
      const taxAmt = cleanText(line.taxAmount || '');
      const totalN = parseNum(amount) + parseNum(taxAmt);
      return {
        no: String(idx + 1),
        description: description || '—',
        qty: cleanText(line.qty || '1', '1'),
        unit: 'PER SHIPMENT',
        cur: currency,
        unitPrice: amount || '0.00',
        tax: liveTaxRate(amount, taxAmt),
        totalUsd: formatMoney(totalN || parseNum(amount)),
        totalVnd: '',
      } satisfies ChargeRow;
    })
    .filter((r): r is ChargeRow => Boolean(r));

  if (fromLines.length) return fromLines;
  // Reference sample shows an empty charges grid with TOTAL only.
  return [];
}

function drawTableGrid(
  page: PDFPage,
  x: number,
  top: number,
  width: number,
  heights: number[],
  colWidths: number[],
  borderColor = BLUE_RULE,
) {
  const totalH = heights.reduce((a, b) => a + b, 0);
  const bottom = top - totalH;
  page.drawRectangle({
    x,
    y: bottom,
    width,
    height: totalH,
    borderColor,
    borderWidth: 0.7,
  });
  let cy = top;
  for (let r = 0; r < heights.length - 1; r++) {
    cy -= heights[r]!;
    page.drawLine({
      start: { x, y: cy },
      end: { x: x + width, y: cy },
      thickness: 0.45,
      color: borderColor,
    });
  }
  let cx = x;
  for (let c = 0; c < colWidths.length - 1; c++) {
    cx += colWidths[c]!;
    page.drawLine({
      start: { x: cx, y: top },
      end: { x: cx, y: bottom },
      thickness: 0.45,
      color: borderColor,
    });
  }
}

/**
 * Dynamic SEA Arrival Notice LCL Vietnam — bilingual labels, cargo +
 * charges tables, growing wrap cells (no truncation).
 */
export async function generateSeaArrivalNoticeLclVietnamPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isSeaArrivalNoticeLclVietnamCode(code)) return null;

  const layout = getArrivalNoticeFormatUiLayout(code);
  const demo = layout?.demo;
  const demoGrid = demo?.fieldGrid as Array<{ k: string; v: string }> | undefined;

  let companyName = cleanText(data.companyName || '');
  let companyAddress = cleanText(data.companyAddress || '');
  let companyPhone = cleanText(data.companyPhone || '');
  let companyEmail = cleanText(data.companyEmail || '');
  let companyWeb = cleanText(data.companyWeb || '');
  let logoUrl = options.logoUrl || data.logoUrl || '';

  try {
    const org = await resolveReportOrgChrome();
    if (!companyName) companyName = cleanText(org.company || '');
    if (!companyAddress) companyAddress = cleanText(org.address || '');
    if (!companyPhone) companyPhone = cleanText(org.phone || '');
    if (!companyEmail) companyEmail = cleanText(org.email || '');
    if (!companyWeb) companyWeb = cleanText(org.web || '');
    if (!logoUrl) logoUrl = org.logoUrl || '';
  } catch {
    /* catalog preview may lack org */
  }
  if (!logoUrl) logoUrl = resolveCommercialPdfLogoUrl() || '';

  const consignee =
    partyBlock(data.consigneeLines, '', data.entityBound) ||
    partyBlock(
      undefined,
      [cleanText(data.billToName || ''), cleanText(data.billToAddress || '')]
        .filter(Boolean)
        .join('\n'),
      data.entityBound,
    );

  const shipper = partyBlock(data.shipperLines, '', data.entityBound);

  const attnLive = cleanText(
    String((data as { attn?: string }).attn || ''),
  );
  const attn = attnLive || (!data.entityBound ? 'Import Department' : '');

  const jobNo =
    pickField(data, demoGrid, [/^JOB$/i], data.jobNumber) ||
    (!data.entityBound ? 'CBOMEXP230787' : '');
  const jobDate =
    cleanText(data.invoiceDate || '') ||
    (!data.entityBound ? '18-MAY-23' : '');
  const jobValue =
    withDate(jobNo, jobDate) ||
    (!data.entityBound ? 'CBOMEXP230787 / 18-MAY-23' : '');

  const mbl = pickField(data, demoGrid, [/MBL|MAWB/i], data.mawbNo) || '';
  const hbl =
    pickField(data, demoGrid, [/HBL|HAWB/i], data.hblNo || data.hawbNo) ||
    (!data.entityBound ? 'BOMMAADXB0332' : '');
  const mblHbl = [mbl, hbl].filter(Boolean).join(' / ') ||
    (!data.entityBound ? '/ BOMMAADXB0332' : '');

  const pol =
    pickField(data, demoGrid, [/POL|CẢNG XẾP|Port of Loading/i], data.pol || data.portOfLoading) ||
    (!data.entityBound ? 'CHENNAI (EX MADRAS)' : '');
  const pod =
    pickField(
      data,
      demoGrid,
      [/POD|CẢNG DỠ|Port of Discharge/i],
      data.pod || data.portOfDischarge,
    ) || (!data.entityBound ? 'DUBAI' : '');
  const vessel =
    pickField(data, demoGrid, [/VESSEL|TÊN TÀU/i], data.vesselFlight) ||
    (!data.entityBound ? '/' : '');
  const eta =
    pickField(data, demoGrid, [/ETA|NGÀY VỀ/i], data.eta) ||
    (!data.entityBound ? '31-MAY-2023' : '');

  const cargoRows = buildCargoRows(data);
  const chargeRows = buildChargeRows(data);
  const totalUsd = chargeRows.reduce((s, r) => s + parseNum(r.totalUsd), 0);
  const totalVnd = chargeRows.reduce((s, r) => s + parseNum(r.totalVnd), 0);

  const printedBy = cleanText(data.printedBy || '');
  const printedDate = cleanText(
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
  );

  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const arimoBytes = await loadFontBytes('/reports-fonts/Arimo-Regular.ttf');
  const arimoBoldBytes = await loadFontBytes('/reports-fonts/Arimo-Bold.ttf');
  const font = arimoBytes
    ? await pdf.embedFont(arimoBytes, { subset: true })
    : await pdf.embedFont(StandardFonts.Helvetica);
  const bold = arimoBoldBytes
    ? await pdf.embedFont(arimoBoldBytes, { subset: true })
    : await pdf.embedFont(StandardFonts.HelveticaBold);

  const logo = await embedOrganizationPdfLogo(pdf, logoUrl, {
    maxHeight: LOGO_MAX_H,
    allowProductFallback: true,
  });

  const contentW = PAGE_W - MARGIN_X * 2;
  const cargoW = CARGO_SHARES.map((s) => contentW * s);
  const chargeW = CHARGE_SHARES.map((s) => contentW * s);
  const leftColW = contentW * 0.48;
  const rightColX = MARGIN_X + contentW * 0.48;
  const rightColW = contentW * 0.52;
  const valueWFull = contentW - LABEL_W - COLON_GAP - 8;
  const valueWLeft = leftColW - LABEL_W - COLON_GAP - 4;
  const valueWRight = rightColW - LABEL_W - COLON_GAP - 4;

  const page = pdf.addPage([PAGE_W, PAGE_H]);

  // Double border (outer dark, inner blue) matching sample.
  page.drawRectangle({
    x: OUTER,
    y: OUTER,
    width: PAGE_W - OUTER * 2,
    height: PAGE_H - OUTER * 2,
    borderColor: RULE,
    borderWidth: 0.6,
  });
  page.drawRectangle({
    x: INNER,
    y: INNER,
    width: PAGE_W - INNER * 2,
    height: PAGE_H - INNER * 2,
    borderColor: BLUE_RULE,
    borderWidth: 1.15,
  });

  let y = PAGE_H - INNER - 10;

  // Letterhead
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
  if (companyName) {
    const nameLines = wrapText(bold, companyName.toUpperCase(), 12, companyMaxW, 2);
    nameLines.forEach((line, i) => {
      page.drawText(line, {
        x: right - measure(bold, line, 12),
        y: ry - 12 - i * 13,
        size: 12,
        font: bold,
        color: NAVY,
      });
    });
    ry -= nameLines.length * 13 + 2;
  }
  const contactBits = [
    companyAddress,
    [companyPhone, companyEmail].filter(Boolean).join('  '),
    companyWeb ? `WEB : ${companyWeb}` : '',
  ].filter(Boolean);
  for (const raw of contactBits) {
    for (const line of wrapText(font, raw, 7, companyMaxW, 3)) {
      page.drawText(line, {
        x: right - measure(font, line, 7),
        y: ry - 8,
        size: 7,
        font,
        color: INK,
      });
      ry -= 10;
    }
  }
  y = Math.min(y - Math.max(logoDrawH, 36), ry) - 8;

  // Navy title band with white bilingual title (matches rpm_ref_422).
  const titleH = 36;
  page.drawRectangle({
    x: MARGIN_X,
    y: y - titleH,
    width: contentW,
    height: titleH,
    color: NAVY,
  });
  const title1 = 'ARRIVAL NOTICE';
  const title2 = '(THÔNG BÁO HÀNG ĐẾN)';
  page.drawText(title1, {
    x: MARGIN_X + (contentW - measure(bold, title1, TITLE_SIZE)) / 2,
    y: y - 15,
    size: TITLE_SIZE,
    font: bold,
    color: rgb(1, 1, 1),
  });
  page.drawText(title2, {
    x: MARGIN_X + (contentW - measure(bold, title2, TITLE_SUB)) / 2,
    y: y - 29,
    size: TITLE_SUB,
    font: bold,
    color: rgb(1, 1, 1),
  });
  y -= titleH + 10;

  const paintLabeled = (
    label: string,
    value: string,
    x: number,
    top: number,
    valueMaxW: number,
    labelWidth = LABEL_W,
  ): number => {
    const labelText = label;
    page.drawText(labelText, {
      x,
      y: top,
      size: META,
      font: bold,
      color: INK,
    });
    const colonX = x + labelWidth;
    page.drawText(':', {
      x: colonX,
      y: top,
      size: META,
      font: bold,
      color: INK,
    });
    const lines = wrapText(font, value, META, valueMaxW, 8);
    lines.forEach((line, i) => {
      page.drawText(line, {
        x: colonX + COLON_GAP,
        y: top - i * (META + 2),
        size: META,
        font,
        color: INK,
      });
    });
    return Math.max(1, lines.length) * (META + 2) + 4;
  };

  // Full-width: Messrs / Attn / Shipper
  y -= paintLabeled('Kính gửi: (Messrs)', consignee, MARGIN_X, y, valueWFull);
  y -= paintLabeled('Người liên hệ/Attn', attn, MARGIN_X, y, valueWFull);
  y -= paintLabeled('NGƯỜI GỬI/ SHIPPER', shipper, MARGIN_X, y, valueWFull);
  y -= 2;

  // Paired meta
  const paired: Array<[[string, string], [string, string]]> = [
    [
      ['CẢNG XẾP/POL', pol],
      ['TÊN TÀU/ VESSEL', vessel],
    ],
    [
      ['CẢNG DỠ/POD', pod],
      ['NGÀY VỀ/ETA', eta],
    ],
    [
      ['JOB', jobValue],
      ['SỐ MBL / HBL', mblHbl],
    ],
  ];
  for (const [left, rightField] of paired) {
    const hL = paintLabeled(left[0], left[1], MARGIN_X, y, valueWLeft);
    const hR = paintLabeled(
      rightField[0],
      rightField[1],
      rightColX,
      y,
      valueWRight,
    );
    y -= Math.max(hL, hR);
  }

  y -= 6;

  // Detail cargo section title band (mid-blue + white)
  const detailTitle = 'CHI TIẾT CỤ THỂ/DETAIL CARGO';
  const detailBandH = 16;
  page.drawRectangle({
    x: MARGIN_X,
    y: y - detailBandH,
    width: contentW,
    height: detailBandH,
    color: BLUE_RULE,
  });
  page.drawText(detailTitle, {
    x: MARGIN_X + (contentW - measure(bold, detailTitle, 9)) / 2,
    y: y - 12,
    size: 9,
    font: bold,
    color: rgb(1, 1, 1),
  });
  y -= detailBandH + 2;

  const paintHeaderRow = (
    headers: readonly string[],
    widths: number[],
    headerH: number,
  ) => {
    page.drawRectangle({
      x: MARGIN_X,
      y: y - headerH,
      width: contentW,
      height: headerH,
      color: HEADER_FILL,
    });
    let x = MARGIN_X;
    headers.forEach((label, i) => {
      const w = widths[i]!;
      const lines = wrapText(bold, label, HDR, w - PAD_X * 2, 2);
      lines.forEach((line, li) => {
        page.drawText(line, {
          x: x + PAD_X + (w - PAD_X * 2 - measure(bold, line, HDR)) / 2,
          y: y - 8 - li * 8,
          size: HDR,
          font: bold,
          color: NAVY,
        });
      });
      x += w;
    });
  };

  const cargoHeaderH = 20;
  paintHeaderRow(CARGO_HEADERS, cargoW, cargoHeaderH);
  const cargoRowHeights: number[] = [cargoHeaderH];
  const cargoCells: string[][] = [];
  for (const row of cargoRows) {
    const cells = [
      row.contSeal,
      row.pkg,
      row.m3,
      row.kgs,
      row.comm,
      row.warehouse,
      row.status,
    ];
    const wrapped = cells.map((cell, i) =>
      wrapText(font, cell, BODY, cargoW[i]! - PAD_X * 2, 5),
    );
    cargoCells.push(cells);
    const lineCount = Math.max(1, ...wrapped.map((l) => l.length || 1));
    cargoRowHeights.push(PAD_Y * 2 + lineCount * (BODY + 1.5));
  }
  if (cargoRows.length === 0) {
    cargoRowHeights.push(16);
    cargoCells.push(['', '', '', '', '', '', '']);
  }

  // Paint cargo body then grid
  {
    let cy = y - cargoHeaderH;
    cargoCells.forEach((cells, ri) => {
      const rh = cargoRowHeights[ri + 1]!;
      cells.forEach((cell, i) => {
        const lines = wrapText(font, cell, BODY, cargoW[i]! - PAD_X * 2, 5);
        const x =
          MARGIN_X + cargoW.slice(0, i).reduce((a, b) => a + b, 0) + PAD_X;
        lines.forEach((line, li) => {
          page.drawText(line, {
            x,
            y: cy - PAD_Y - BODY - li * (BODY + 1.5),
            size: BODY,
            font,
            color: INK,
          });
        });
      });
      cy -= rh;
    });
    drawTableGrid(page, MARGIN_X, y, contentW, cargoRowHeights, cargoW);
    y -= cargoRowHeights.reduce((a, b) => a + b, 0) + 12;
  }

  const chargeHeaderH = 14;
  paintHeaderRow(CHARGE_HEADERS, chargeW, chargeHeaderH);
  const chargeRowHeights: number[] = [chargeHeaderH];
  const chargeCellRows: string[][] = [];
  for (const row of chargeRows) {
    const cells = [
      row.no,
      row.description,
      row.qty,
      row.unit,
      row.cur,
      row.unitPrice,
      row.tax,
      row.totalUsd,
      row.totalVnd,
    ];
    const wrapped = cells.map((cell, i) =>
      wrapText(font, cell, BODY, chargeW[i]! - PAD_X * 2, 3),
    );
    chargeCellRows.push(cells);
    chargeRowHeights.push(PAD_Y * 2 + Math.max(1, ...wrapped.map((l) => l.length)) * (BODY + 1.2));
  }
  // TOTAL row (reference shows TOTAL even when charge lines are empty)
  const totalUsdText = totalUsd > 0 ? formatMoney(totalUsd) : '';
  const totalVndText =
    totalVnd > 0 ? Math.round(totalVnd).toLocaleString('en-US') : '';
  chargeCellRows.push([
    '',
    '',
    '',
    '',
    '',
    '',
    'TOTAL :',
    totalUsdText,
    totalVndText,
  ]);
  chargeRowHeights.push(14);

  {
    let cy = y - chargeHeaderH;
    chargeCellRows.forEach((cells, ri) => {
      const rh = chargeRowHeights[ri + 1]!;
      const isTotal = ri === chargeCellRows.length - 1;
      cells.forEach((cell, i) => {
        if (!cell) return;
        const useBold = isTotal || i === 0;
        const f = useBold ? bold : font;
        const lines = wrapText(f, cell, BODY, chargeW[i]! - PAD_X * 2, 3);
        const colX = MARGIN_X + chargeW.slice(0, i).reduce((a, b) => a + b, 0);
        lines.forEach((line, li) => {
          const tw = measure(f, line, BODY);
          const rightish = i >= 5 || i === 2;
          const x = rightish
            ? colX + chargeW[i]! - PAD_X - tw
            : colX + PAD_X;
          page.drawText(line, {
            x,
            y: cy - PAD_Y - BODY - li * (BODY + 1.2),
            size: BODY,
            font: f,
            color: INK,
          });
        });
      });
      cy -= rh;
    });
    drawTableGrid(page, MARGIN_X, y, contentW, chargeRowHeights, chargeW);
    y -= chargeRowHeights.reduce((a, b) => a + b, 0) + 8;
  }

  // Navy | orange | red footer matching rpm_ref_422
  const ORANGE = rgb(247 / 255, 162 / 255, 28 / 255);
  const RED = rgb(222 / 255, 31 / 255, 38 / 255);
  const footerH = 14;
  const footerY = INNER + 4;
  const segW = contentW / 3;
  const footerSegs = [
    { color: NAVY, text: `User : ${printedBy || '—'}` },
    { color: ORANGE, text: printedDate },
    { color: RED, text: 'Powered by KingFisher Wings' },
  ] as const;
  footerSegs.forEach((seg, i) => {
    const x = MARGIN_X + i * segW;
    page.drawRectangle({
      x,
      y: footerY,
      width: segW,
      height: footerH,
      color: seg.color,
    });
    const tw = measure(font, seg.text, 7);
    const maxW = segW - 8;
    const shown =
      tw <= maxW ? seg.text : truncateToWidth(font, seg.text, 7, maxW);
    page.drawText(shown, {
      x: x + (segW - measure(font, shown, 7)) / 2,
      y: footerY + 4,
      size: 7,
      font,
      color: rgb(1, 1, 1),
    });
  });

  const bytes = await pdf.save();
  return new Blob([bytes], { type: 'application/pdf' });
}
