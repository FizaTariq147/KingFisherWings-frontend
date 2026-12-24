import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { resolveCommercialPdfLogoUrl } from '../constants/reportBranding.constants';
import { getArrivalNoticeFormatUiLayout } from '../data/arrivalNoticeFormatUiLayouts';
import { resolveReportOrgChrome } from './resolveReportOrgChrome';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';
import { liveTaxRate } from './arrivalNoticeLiveTax';

export const CARGO_ARRIVAL_NOTICE_SEA_FORMAT1_CODE =
  'CARGO_ARRIVAL_NOTICE_SEA_FORMAT_1';

/** Portrait A4 matching cargo_arrival_notice_sea_format1_rpm_ref_446. */
const PAGE_W = 594;
const PAGE_H = 841.9;
const BORDER_INSET = 12;
const MARGIN_X = 16;
const NAVY = rgb(15 / 255, 77 / 255, 150 / 255);
const CYAN = rgb(154 / 255, 215 / 255, 255 / 255);
const INK = rgb(0.08, 0.08, 0.08);
const MUTED = rgb(0.28, 0.28, 0.28);
const RULE = rgb(0.12, 0.12, 0.12);
const WHITE = rgb(1, 1, 1);
const ELLIPSIS = '...';
const BODY = 7;
const META = 7.5;
const HDR = 6;
const LINE_H = 8.5;
const PAD_X = 2;
const PAD_Y = 3;
const MAX_LINES = 14;
const LOGO_MAX_H = 40;
const LOGO_MAX_W = 95;
const LABEL_W = 108;
const TITLE_SIZE = 11;

const GOODS_HEADERS = [
  'Container',
  'Type',
  'Goods Description',
  'No. of Pkgs',
  'Volume',
  'Net Weight',
  'Gross Weight',
  'Volume Weight',
] as const;
const GOODS_SHARES = [0.12, 0.09, 0.26, 0.1, 0.1, 0.11, 0.12, 0.1] as const;

const CHARGE_HEADERS = [
  'Charge',
  'Unit',
  'Qty',
  'Currency',
  'Ex.Rate',
  'Amount/Qty',
  'Currency Amount',
  'Taxable Amount',
  'Tax',
  'Tax Amount',
  'Total Amount',
] as const;
const CHARGE_SHARES = [0.14, 0.08, 0.05, 0.08, 0.08, 0.1, 0.12, 0.11, 0.06, 0.09, 0.09] as const;

export function isCargoArrivalNoticeSeaFormat1Code(code: string): boolean {
  const needle = code.trim().toUpperCase();
  if (!needle) return false;
  if (needle === CARGO_ARRIVAL_NOTICE_SEA_FORMAT1_CODE) return true;
  // Exact Format-1 only — exclude WITHOUT_CHARGES_FORMAT_1, FORMAT_10+, Format-3, etc.
  if (needle.includes('WITHOUT_CHARGES')) return false;
  if (needle.includes('ARRIVAL_NOTICE_REPORT_FORMAT_')) return false;
  if (
    needle.includes('CARGO_ARRIVAL_NOTICE_SEA') &&
    (needle.endsWith('FORMAT_1') || needle.endsWith('FORMAT1')) &&
    !needle.includes('FORMAT_10') &&
    !needle.includes('FORMAT_11') &&
    !needle.includes('FORMAT_12') &&
    !needle.includes('FORMAT_13') &&
    !needle.includes('FORMAT_14') &&
    !needle.includes('FORMAT_15') &&
    !needle.includes('FORMAT_16') &&
    !needle.includes('FORMAT_17') &&
    !needle.includes('FORMAT_18') &&
    !needle.includes('FORMAT_19')
  ) {
    return true;
  }
  return false;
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

function withDate(value: string, date: string): string {
  const v = value.trim();
  const d = date.trim();
  if (v && d && !v.includes(d) && v !== '/') return `${v} / ${d}`;
  if (v && d && v.endsWith('/')) return `${v} ${d}`.trim();
  return v || d;
}

function parseNum(raw: string): number {
  const n = Number(String(raw || '').replace(/,/g, '').replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

function formatMoney(n: number): string {
  if (!Number.isFinite(n)) return '';
  return n.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

type GoodsRow = {
  container: string;
  type: string;
  goods: string;
  pkgs: string;
  volume: string;
  netWeight: string;
  grossWeight: string;
  volumeWeight: string;
};

type ChargeRow = {
  charge: string;
  unit: string;
  qty: string;
  currency: string;
  exRate: string;
  amountQty: string;
  currencyAmount: string;
  taxable: string;
  tax: string;
  taxAmount: string;
  total: string;
};

function buildGoodsRows(data: InvoiceFormatPdfData): GoodsRow[] {
  const fromTable = (data.tableRows || [])
    .map((row) => {
      const cells = row.map((c) => safePdfText(c || '', '').trim());
      if (!cells.some(Boolean)) return null;
      return {
        container: cells[0] || '',
        type: cells[1] || '',
        goods: cells[2] || '',
        pkgs: cells[3] || '',
        volume: cells[4] || '',
        netWeight: cells[5] || '',
        grossWeight: cells[6] || '',
        volumeWeight: cells[7] || '',
      } satisfies GoodsRow;
    })
    .filter((r): r is GoodsRow => Boolean(r));
  if (fromTable.length) return fromTable;

  const commodity = safePdfText(data.commodity || '', '').trim();
  const goods = commodity
    ? /^STC:/i.test(commodity)
      ? commodity
      : `STC: ${commodity}`
    : '';

  // Sample rpm_ref_446: empty parties/container; pkgs/volume/gross filled.
  if (data.entityBound && !goods && !data.containerNo && !data.pieces && !data.measurement) {
    return [];
  }

  return [
    {
      container: safePdfText(data.containerNo || '', ''),
      type: safePdfText(data.containerType || '', ''),
      goods,
      pkgs: safePdfText(data.pieces || '', data.entityBound ? '' : '45'),
      volume: safePdfText(data.measurement || '', data.entityBound ? '' : '400.00'),
      netWeight: safePdfText(data.netWeight || '', ''),
      grossWeight: safePdfText(data.grossWeight || '', data.entityBound ? '' : '500.00'),
      volumeWeight: '',
    },
  ];
}

function buildChargeRows(data: InvoiceFormatPdfData): ChargeRow[] {
  const currency = safePdfText(data.currencyCode || 'INR', 'INR').trim() || 'INR';
  const fromLines = (data.lines || [])
    .map((line) => {
      const charge = safePdfText(line.description || '', '').trim();
      const amount = safePdfText(line.amount || '', '').trim();
      if (!charge && !amount) return null;
      const taxAmt = safePdfText(line.taxAmount || '', '').trim();
      const totalN = parseNum(amount) + parseNum(taxAmt);
      return {
        charge: charge || '—',
        unit: 'PER SHIPMENT',
        qty: safePdfText(line.qty || '1', '1'),
        currency,
        exRate: '1.00000',
        amountQty: amount || '0.00',
        currencyAmount: amount || '0.00',
        taxable: amount || '0.00',
        tax: liveTaxRate(amount, taxAmt),
        taxAmount: taxAmt || '0.00',
        total: formatMoney(totalN || parseNum(amount)),
      } satisfies ChargeRow;
    })
    .filter((r): r is ChargeRow => Boolean(r));
  if (fromLines.length) return fromLines;
  // Sample has empty charge body + TOTAL only.
  return [];
}

function drawPlainFooter(
  page: PDFPage,
  font: PDFFont,
  printedBy: string,
  printedDate: string,
  contentW: number,
) {
  const y = BORDER_INSET + 8;
  const left = `User : ${printedBy || '—'}`;
  const mid = printedDate;
  const powered = 'Powered by KingFisher Wings';
  page.drawText(truncateToWidth(font, left, 7, contentW * 0.32), {
    x: MARGIN_X,
    y,
    size: 7,
    font,
    color: INK,
  });
  const midTw = measure(font, mid, 7);
  page.drawText(truncateToWidth(font, mid, 7, contentW * 0.36), {
    x: MARGIN_X + (contentW - midTw) / 2,
    y,
    size: 7,
    font,
    color: INK,
  });
  page.drawText(truncateToWidth(font, powered, 7, contentW * 0.32), {
    x: PAGE_W - MARGIN_X - measure(font, powered, 7),
    y,
    size: 7,
    font,
    color: INK,
  });
}

/**
 * Dynamic Cargo Arrival Notice SEA Format-1 — navy title, Shipper|Consignee +
 * Notify1, goods + charges, short terms, growing wrap cells.
 */
export async function generateCargoArrivalNoticeSeaFormat1Pdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isCargoArrivalNoticeSeaFormat1Code(code)) return null;

  const layout = getArrivalNoticeFormatUiLayout(CARGO_ARRIVAL_NOTICE_SEA_FORMAT1_CODE) ||
    getArrivalNoticeFormatUiLayout(code);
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

  // Sample parties are blank; only fill from live lines / bound data.
  const shipper = partyBlock(data.shipperLines, '', data.entityBound);
  const consignee = partyBlock(data.consigneeLines, '', data.entityBound);
  const notify = partyBlock(data.notifyLines, '', data.entityBound);

  const jobDate =
    safePdfText(data.invoiceDate || '', '') || (!data.entityBound ? '18-MAY-23' : '');
  const pairedRows: Array<[[string, string], [string, string]]> = [
    [
      ['Shipper', shipper],
      ['Consignee', consignee],
    ],
    [
      ['Notify1', notify],
      ['', ''],
    ],
    [
      [
        'Job No.',
        withDate(
          pickField(data, demoGrid, [/Job/i], data.jobNumber),
          jobDate,
        ) || (!data.entityBound ? 'CBOMEXP230787 / 18-MAY-23' : ''),
      ],
      [
        'MBL No.',
        pickField(data, demoGrid, [/MBL|MAWB/i], data.mawbNo) ||
          (!data.entityBound ? '/' : ''),
      ],
    ],
    [
      [
        'HBL No.',
        withDate(
          pickField(data, demoGrid, [/HBL|HAWB/i], data.hblNo || data.hawbNo),
          '',
        ) || (!data.entityBound ? 'BOMMAADXB0332 /' : ''),
      ],
      [
        'Place of Receipt',
        pickField(data, demoGrid, [/Place of Receipt/i], data.placeOfReceipt),
      ],
    ],
    [
      [
        'Port of Loading',
        pickField(
          data,
          demoGrid,
          [/Port of Loading|POL/i],
          data.pol || data.portOfLoading,
        ) || (!data.entityBound ? 'CHENNAI (EX MADRAS)' : ''),
      ],
      [
        'Port of Discharge',
        pickField(
          data,
          demoGrid,
          [/Port of Discharge|POD/i],
          data.pod || data.portOfDischarge,
        ) || (!data.entityBound ? 'DUBAI' : ''),
      ],
    ],
    [
      [
        'Port of Final Destination',
        pickField(data, demoGrid, [/Final Destination/i], data.pod) ||
          (!data.entityBound ? 'DUBAI' : ''),
      ],
      [
        'Place of Delivery',
        pickField(data, demoGrid, [/Place of Delivery/i], data.placeOfDelivery) ||
          (!data.entityBound ? 'DUBAI' : ''),
      ],
    ],
    [
      [
        'ETD',
        pickField(data, demoGrid, [/^ETD$/i], data.etd) ||
          (!data.entityBound ? '18-MAY-23' : ''),
      ],
      [
        'ETA',
        pickField(data, demoGrid, [/^ETA$/i], data.eta) ||
          (!data.entityBound ? '31-MAY-23' : ''),
      ],
    ],
    [
      [
        'Carrier',
        pickField(data, demoGrid, [/Carrier/i], data.carrier),
      ],
      [
        'Vessel / Voyage',
        pickField(data, demoGrid, [/Vessel|Voyage/i], data.vesselFlight) ||
          (!data.entityBound ? '/' : ''),
      ],
    ],
    [
      [
        'Service Type',
        pickField(data, demoGrid, [/Service Type|FCL|LCL/i], data.incoterm || data.loadType),
      ],
      [
        'Freight',
        pickField(data, demoGrid, [/Freight|Prepaid/i], data.freightTermsNote),
      ],
    ],
    [
      [
        'IGM No.',
        withDate(pickField(data, demoGrid, [/IGM/i], data.igmNo), '') ||
          (!data.entityBound ? '/' : ''),
      ],
      ['', ''],
    ],
  ];

  const goodsRows = buildGoodsRows(data);
  const chargeRows = buildChargeRows(data);
  const grandTotal = chargeRows.reduce((s, r) => s + parseNum(r.total), 0);
  const taxTotal = chargeRows.reduce((s, r) => s + parseNum(r.taxAmount), 0);
  const remarks = safePdfText(data.remarks || '', '').trim();

  const chequeName = companyName || 'the Company';
  const termsNote =
    'Note: Should you need our service to clear the cargoes on your behalf,please,do not hesitate to contact the undermentioned';
  const terms = (demo?.termsLines as string[] | undefined)?.length
    ? (demo!.termsLines as string[]).map((t) =>
        t.replace(/KingFisher Logistic|FRESA DEMO COMPANY/gi, chequeName),
      )
    : [
        '1. Kindly contact our Imports Department/Customer Service for Actual Arrival.',
        '2. D.O Counter Timings – 10.00am to 01.00pm & 02.00pm to 4.30pm.',
        `3. Cheque in favor of “${chequeName}”.`,
        '4. Partial Payments are not acceptable.',
        '5. Free Days FCL– 5 Days (NON-DG), 3 Days (DG or IMCO)/ LCL – 5 Days Free Days',
        '6. After Free days storage charges applicable',
      ];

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
  const chargeW = CHARGE_SHARES.map((s) => contentW * s);
  const valueW = colW - LABEL_W - 10;

  const page = pdf.addPage([PAGE_W, PAGE_H]);
  page.drawRectangle({
    x: BORDER_INSET,
    y: BORDER_INSET,
    width: PAGE_W - BORDER_INSET * 2,
    height: PAGE_H - BORDER_INSET * 2,
    borderColor: RULE,
    borderWidth: 1,
  });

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
  const companyMaxW = Math.min(260, contentW * 0.45);
  const rightEdge = PAGE_W - MARGIN_X;
  let ry = y - 2;
  if (companyName) {
    const nameLines = wrapText(bold, companyName.toUpperCase(), 12, companyMaxW, 2);
    nameLines.forEach((line, i) => {
      page.drawText(line, {
        x: rightEdge - measure(bold, line, 12),
        y: ry - 12 - i * 13,
        size: 12,
        font: bold,
        color: NAVY,
      });
    });
    ry -= nameLines.length * 13 + 2;
  }
  for (const raw of [
    companyAddress,
    companyWeb ? `WEB : ${companyWeb}` : '',
    companyPhone ? `PHONE: ${companyPhone}` : '',
    companyEmail ? `EMAIL: ${companyEmail}` : '',
  ].filter(Boolean)) {
    for (const line of wrapText(font, raw, 7, companyMaxW, 3)) {
      page.drawText(line, {
        x: rightEdge - measure(font, line, 7),
        y: ry - 7,
        size: 7,
        font,
        color: MUTED,
      });
      ry -= 9;
    }
  }
  y = Math.min(y - (logo.image ? logoDrawH : 0), ry) - 6;

  // Navy title — full CARGO ARRIVAL NOTICE in white
  const titleH = 18;
  page.drawRectangle({
    x: MARGIN_X,
    y: y - titleH,
    width: contentW,
    height: titleH,
    color: NAVY,
  });
  const title = 'CARGO ARRIVAL NOTICE';
  page.drawText(title, {
    x: MARGIN_X + (contentW - measure(bold, title, TITLE_SIZE)) / 2,
    y: y - titleH + (titleH - TITLE_SIZE) / 2,
    size: TITLE_SIZE,
    font: bold,
    color: WHITE,
  });
  y -= titleH + 4;

  const rowHeights = pairedRows.map(([left, rightField]) => {
    const leftN = Math.max(1, wrapText(font, left[1], META, valueW, 8).length);
    const rightN = rightField[0]
      ? Math.max(1, wrapText(font, rightField[1], META, valueW, 8).length)
      : leftN;
    // Notify1 / IGM single-side rows stay compact when empty.
    const emptyBoth = !left[1] && !rightField[1];
    return emptyBoth
      ? META + 6
      : META + 1 + Math.max(leftN, rightN) * (META + 1.2) + 2;
  });
  const metaH = rowHeights.reduce((a, b) => a + b, 0) + 6;
  page.drawRectangle({
    x: MARGIN_X,
    y: y - metaH,
    width: contentW,
    height: metaH,
    borderColor: RULE,
    borderWidth: 0.65,
  });

  const paintField = (field: [string, string], x: number, top: number) => {
    const [label, value] = field;
    if (!label && !value) return;
    if (label) {
      const labelText = `${label} :`;
      const labelTw = measure(bold, labelText, META);
      page.drawText(labelText, {
        x: x + LABEL_W - labelTw,
        y: top,
        size: META,
        font: bold,
        color: INK,
      });
    }
    wrapText(font, value, META, valueW, 8).forEach((line, i) => {
      page.drawText(line, {
        x: x + LABEL_W + 3,
        y: top - i * (META + 1.2),
        size: META,
        font,
        color: INK,
      });
    });
  };

  let cy = y - 8;
  pairedRows.forEach((pair, idx) => {
    paintField(pair[0], MARGIN_X, cy);
    paintField(pair[1], MARGIN_X + colW, cy);
    cy -= rowHeights[idx]!;
  });
  y -= metaH + 5;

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
      color: CYAN,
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
    headers.forEach((label, i) => {
      const w = widths[i]!;
      if (i > 0) {
        page.drawLine({
          start: { x, y: y - headerH },
          end: { x, y },
          thickness: 0.35,
          color: RULE,
        });
      }
      const lines = wrapText(bold, label, HDR, w - PAD_X * 2, 3);
      lines.forEach((line, li) => {
        page.drawText(line, {
          x: x + PAD_X,
          y: y - 7 - li * 7,
          size: HDR,
          font: bold,
          color: INK,
        });
      });
      x += w;
    });
    y -= headerH;
  };

  const paintDataRow = (
    cells: string[],
    widths: number[],
    opts: { alignRightFrom?: number; fontSize?: number } = {},
  ) => {
    const size = opts.fontSize ?? BODY;
    const alignRightFrom = opts.alignRightFrom ?? 3;
    const cellLines = cells.map((cell, i) =>
      wrapText(font, cell, size, widths[i]! - PAD_X * 2, MAX_LINES),
    );
    const lineCount = Math.max(1, ...cellLines.map((l) => l.length || 1));
    const rowH = Math.max(PAD_Y * 2 + lineCount * LINE_H, 14);
    const bottom = y - rowH;
    page.drawRectangle({
      x: MARGIN_X,
      y: bottom,
      width: contentW,
      height: rowH,
      borderColor: RULE,
      borderWidth: 0.5,
    });
    let x = MARGIN_X;
    cellLines.forEach((lines, i) => {
      const w = widths[i]!;
      if (i > 0) {
        page.drawLine({
          start: { x, y: bottom },
          end: { x, y },
          thickness: 0.35,
          color: RULE,
        });
      }
      lines.forEach((line, li) => {
        const tw = measure(font, line, size);
        const tx =
          i >= alignRightFrom ? x + Math.max(PAD_X, w - PAD_X - tw) : x + PAD_X;
        page.drawText(line, {
          x: tx,
          y: y - PAD_Y - size - li * LINE_H,
          size,
          font,
          color: INK,
        });
      });
      x += w;
    });
    y = bottom;
  };

  paintHeaderRow(GOODS_HEADERS, goodsW, 16);
  if (goodsRows.length === 0) {
    paintDataRow(['', '', '', '', '', '', '', ''], goodsW, { alignRightFrom: 3 });
  } else {
    for (const row of goodsRows) {
      paintDataRow(
        [
          row.container,
          row.type,
          row.goods,
          row.pkgs,
          row.volume,
          row.netWeight,
          row.grossWeight,
          row.volumeWeight,
        ],
        goodsW,
        { alignRightFrom: 3 },
      );
    }
  }
  y -= 6;

  paintHeaderRow(CHARGE_HEADERS, chargeW, 16);
  for (const row of chargeRows) {
    paintDataRow(
      [
        row.charge,
        row.unit,
        row.qty,
        row.currency,
        row.exRate,
        row.amountQty,
        row.currencyAmount,
        row.taxable,
        row.tax,
        row.taxAmount,
        row.total,
      ],
      chargeW,
      { alignRightFrom: 2, fontSize: 6.5 },
    );
  }
  paintDataRow(
    [
      '',
      '',
      '',
      '',
      'TOTAL :',
      '',
      '',
      '',
      '',
      '',
      grandTotal > 0 ? formatMoney(grandTotal) : '',
    ],
    chargeW,
    { alignRightFrom: 4, fontSize: 7 },
  );
  y -= 8;

  // Tax Total block (sample shows headers even when empty)
  page.drawText('Tax', {
    x: MARGIN_X + contentW - 120,
    y,
    size: META,
    font: bold,
    color: INK,
  });
  page.drawText('Amount', {
    x: MARGIN_X + contentW - 60,
    y,
    size: META,
    font: bold,
    color: INK,
  });
  y -= 11;
  if (taxTotal > 0) {
    page.drawText(data.entityBound ? 'VAT' : 'GST18', {
      x: MARGIN_X + contentW - 120,
      y,
      size: BODY,
      font,
      color: INK,
    });
    page.drawText(formatMoney(taxTotal), {
      x: MARGIN_X + contentW - 60,
      y,
      size: BODY,
      font,
      color: INK,
    });
    y -= 11;
  }
  page.drawText('Tax Total:', {
    x: MARGIN_X + contentW - 120,
    y,
    size: BODY,
    font: bold,
    color: INK,
  });
  if (taxTotal > 0) {
    page.drawText(formatMoney(taxTotal), {
      x: MARGIN_X + contentW - 60,
      y,
      size: BODY,
      font: bold,
      color: INK,
    });
  }
  y -= 14;

  page.drawText('Remarks :', {
    x: MARGIN_X + LABEL_W - measure(bold, 'Remarks :', META),
    y,
    size: META,
    font: bold,
    color: INK,
  });
  if (remarks) {
    const remLines = wrapText(font, remarks, META, contentW - LABEL_W - 8, 4);
    remLines.forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN_X + LABEL_W + 3,
        y: y - i * (META + 1.5),
        size: META,
        font,
        color: INK,
      });
    });
    y -= Math.max(1, remLines.length) * (META + 1.5) + 8;
  } else {
    y -= 14;
  }

  page.drawText('Terms & Conditions', {
    x: MARGIN_X,
    y,
    size: META,
    font: bold,
    color: INK,
  });
  y -= 12;

  for (const line of wrapText(font, termsNote, 7, contentW, 3)) {
    page.drawText(line, {
      x: MARGIN_X,
      y,
      size: 7,
      font,
      color: MUTED,
    });
    y -= 9;
  }
  y -= 4;
  for (const term of terms) {
    for (const line of wrapText(font, term, 7, contentW - 8, 3)) {
      page.drawText(line, {
        x: MARGIN_X + 8,
        y,
        size: 7,
        font,
        color: MUTED,
      });
      y -= 9;
    }
  }

  drawPlainFooter(page, font, printedBy, printedDate, contentW);

  const bytes = await pdf.save();
  return new Blob([bytes], { type: 'application/pdf' });
}
