import { PDFDocument, StandardFonts, rgb, type PDFFont } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { resolveCommercialPdfLogoUrl } from '../constants/reportBranding.constants';
import { getArrivalNoticeFormatUiLayout } from '../data/arrivalNoticeFormatUiLayouts';
import { resolveReportOrgChrome } from './resolveReportOrgChrome';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';
import { liveTaxRate } from './arrivalNoticeLiveTax';

export const CARGO_ARRIVAL_NOTICE_SEA_FORMAT7_CODE =
  'ARRIVAL_NOTICE_REPORT_FORMAT_7_CARGO_ARRIVAL_NOTICE_SEA';

/** Portrait A4 matching Fresa arrival-notice-report-format-7-cargo-arrival-notice-sea. */
const PAGE_W = 594;
const PAGE_H = 841.9;
const BORDER_INSET = 14;
const MARGIN_X = 22;
const NAVY = rgb(15 / 255, 77 / 255, 150 / 255);
const CYAN = rgb(154 / 255, 215 / 255, 255 / 255);
const ORANGE = rgb(247 / 255, 162 / 255, 28 / 255);
const RED = rgb(222 / 255, 31 / 255, 38 / 255);
const INK = rgb(0.08, 0.08, 0.08);
const MUTED = rgb(0.35, 0.35, 0.35);
const RULE = rgb(0.12, 0.12, 0.12);
const WHITE = rgb(1, 1, 1);
const FOOTER_H = 18;
const ELLIPSIS = '...';
const BODY = 7;
const META = 7.5;
const HDR = 6;
const LINE_H = 8.5;
const PAD_X = 2;
const PAD_Y = 3;
const MAX_LINES = 12;
const LOGO_MAX_H = 40;
const LOGO_MAX_W = 95;
const LABEL_W = 100;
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
const GOODS_SHARES = [0.14, 0.1, 0.26, 0.1, 0.09, 0.1, 0.11, 0.1] as const;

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
const CHARGE_SHARES = [0.16, 0.1, 0.05, 0.07, 0.07, 0.09, 0.1, 0.1, 0.07, 0.09, 0.1] as const;

export function isCargoArrivalNoticeSeaFormat7Code(code: string): boolean {
  const needle = code.trim().toUpperCase();
  if (!needle) return false;
  if (needle === CARGO_ARRIVAL_NOTICE_SEA_FORMAT7_CODE) return true;
  if (needle.includes('FORMAT_7') && needle.includes('CARGO_ARRIVAL_NOTICE_SEA')) return true;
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
  if (v && d && !v.includes(d)) return `${v} / ${d}`;
  return v || d;
}

function parseNum(raw: string | undefined): number {
  if (!raw) return 0;
  const n = Number(String(raw).replace(/,/g, '').replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

function formatMoney(n: number): string {
  return n.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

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
        grossWeight: cells[6] || cells[5] || '',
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
    : data.entityBound
      ? ''
      : 'STC: VALVE MATERIALS';

  if (data.entityBound && !goods && !data.containerNo && !data.pieces) return [];

  return [
    {
      container:
        safePdfText(data.containerNo || '', '') ||
        (data.entityBound ? '' : 'TENU9876666'),
      type:
        safePdfText(data.containerType || '', '') ||
        (data.entityBound ? '' : "20' DC"),
      goods,
      pkgs: safePdfText(data.pieces || '', data.entityBound ? '' : '100'),
      volume: safePdfText(data.measurement || '', data.entityBound ? '' : '20.00'),
      netWeight: safePdfText(data.netWeight || '', data.entityBound ? '' : ''),
      grossWeight: safePdfText(
        data.grossWeight || '',
        data.entityBound ? '' : '18,000.00',
      ),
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
  if (data.entityBound) return [];
  return [
    {
      charge: 'TERMINAL HANDLING CHARGES',
      unit: "20' DRY CONTAINER",
      qty: '1',
      currency: 'INR',
      exRate: '1.00000',
      amountQty: '5,000.00',
      currencyAmount: '5,000.00',
      taxable: '5,000.00',
      tax: 'GST18',
      taxAmount: '900.00',
      total: '5,900.00',
    },
    {
      charge: 'DELIVERY ORDER FEE',
      unit: 'PER SHIPMENT',
      qty: '1',
      currency: 'INR',
      exRate: '1.00000',
      amountQty: '3,000.00',
      currencyAmount: '3,000.00',
      taxable: '3,000.00',
      tax: 'GST18',
      taxAmount: '540.00',
      total: '3,540.00',
    },
    {
      charge: 'ALL INCL',
      unit: 'PER SHIPMENT',
      qty: '1',
      currency: 'INR',
      exRate: '1.00000',
      amountQty: '756.50',
      currencyAmount: '756.50',
      taxable: '756.50',
      tax: 'GST18',
      taxAmount: '136.17',
      total: '892.67',
    },
  ];
}

/**
 * Dynamic Cargo Arrival Notice SEA Format-7 — matches Fresa sample UI/colors
 * (Shipper|Consignee + Notify1) with bold labels and growing cells.
 */
export async function generateCargoArrivalNoticeSeaFormat7Pdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isCargoArrivalNoticeSeaFormat7Code(code)) return null;

  const layout = getArrivalNoticeFormatUiLayout(code);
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

  const consignee =
    partyBlock(
      data.consigneeLines,
      [
        '4G LOGISTICS INDIA PVT LTD',
        '10 DBS CENTRE NUNGAMBAKKAM HIGH ROAD',
        'NUNGAMBAKKAM CHENNAI TAMIL NADU 600084 INDIA',
        'EMAIL: ram@fresatechnologies.com',
      ].join('\n'),
      data.entityBound,
    ) ||
    [
      safePdfText(data.billToName || '', '').trim(),
      safePdfText(data.billToAddress || '', '').trim(),
      data.billToEmail ? `EMAIL: ${safePdfText(data.billToEmail, '')}` : '',
    ]
      .filter(Boolean)
      .join('\n');

  const shipper = partyBlock(
    data.shipperLines,
    [
      'AL NASER TRADING COMPANY LLC',
      '30 AL MAKTHOOM BUILDING NEAR MUBARAK CENTRE ROUND ABOUT',
      'AL NABHA SHARJAH UNITED ARAB EMIRATES',
    ].join('\n'),
    data.entityBound,
  );

  const notify = partyBlock(
    data.notifyLines,
    consignee ||
      [
        '4G LOGISTICS INDIA PVT LTD',
        '10 DBS CENTRE NUNGAMBAKKAM HIGH ROAD',
        'NUNGAMBAKKAM CHENNAI TAMIL NADU 600084 INDIA',
      ].join('\n'),
    data.entityBound,
  );

  // Format-7: Shipper | Consignee, then Notify1 (left), then meta (no Line/Subline).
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
          jobDate || (!data.entityBound ? '25-JAN-19' : ''),
        ) || (!data.entityBound ? 'CSFI190012 / 25-JAN-19' : ''),
      ],
      [
        'MBL No.',
        withDate(
          pickField(data, demoGrid, [/MBL|MAWB/i], data.mawbNo),
          (!data.entityBound ? '16-JAN-19' : ''),
        ) || (!data.entityBound ? 'MBLCOPY87666666 / 16-JAN-19' : ''),
      ],
    ],
    [
      [
        'HBL No.',
        withDate(
          pickField(data, demoGrid, [/HBL|HAWB/i], data.hblNo || data.hawbNo),
          (!data.entityBound ? '16-JAN-19' : ''),
        ) || (!data.entityBound ? 'PLJEAMAA00001 / 16-JAN-19' : ''),
      ],
      [
        'Place of Receipt',
        pickField(data, demoGrid, [/Place of Receipt/i], data.placeOfReceipt) ||
          (!data.entityBound ? 'DUBAI' : ''),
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
        ) || (!data.entityBound ? 'JEBEL ALI, UNITED ARAB EMIRATES' : ''),
      ],
      [
        'Port of Discharge',
        pickField(
          data,
          demoGrid,
          [/Port of Discharge|POD/i],
          data.pod || data.portOfDischarge,
        ) || (!data.entityBound ? 'CHENNAI (EX MADRAS), INDIA' : ''),
      ],
    ],
    [
      [
        'Port of Final Destination',
        pickField(data, demoGrid, [/Final Destination/i], data.pod) ||
          (!data.entityBound ? 'CHENNAI (EX MADRAS), INDIA' : ''),
      ],
      [
        'Place of Delivery',
        pickField(data, demoGrid, [/Place of Delivery/i], data.placeOfDelivery) ||
          (!data.entityBound ? 'CHENNAI' : ''),
      ],
    ],
    [
      [
        'ETD',
        pickField(data, demoGrid, [/^ETD$/i], data.etd) ||
          (!data.entityBound ? '16-JAN-19' : ''),
      ],
      [
        'ETA',
        pickField(data, demoGrid, [/^ETA$/i], data.eta) ||
          (!data.entityBound ? '25-JAN-19' : ''),
      ],
    ],
    [
      [
        'Carrier',
        pickField(data, demoGrid, [/Carrier/i], data.carrier) ||
          (!data.entityBound ? 'CMA CGM' : ''),
      ],
      [
        'Vessel / Voyage',
        pickField(data, demoGrid, [/Vessel|Voyage/i], data.vesselFlight) ||
          (!data.entityBound ? 'MSC MELINA / 987' : ''),
      ],
    ],
    [
      [
        'Service Type',
        pickField(data, demoGrid, [/Service Type|FCL|LCL/i], data.incoterm) ||
          (!data.entityBound ? 'FCL/FCL' : ''),
      ],
      [
        'Freight',
        pickField(
          data,
          demoGrid,
          [/Freight|Prepaid/i],
          data.freightTermsNote,
        ) || (!data.entityBound ? 'PREPAID' : ''),
      ],
    ],
    [
      [
        'IGM No.',
        withDate(
          pickField(data, demoGrid, [/IGM/i], data.igmNo),
          (!data.entityBound ? '10-JAN-19' : ''),
        ) || (!data.entityBound ? '98778798 / 10-JAN-19' : ''),
      ],
      ['', ''],
    ],
  ];

  const goodsRows = buildGoodsRows(data);
  const chargeRows = buildChargeRows(data);
  const grandTotal = chargeRows.reduce((s, r) => s + parseNum(r.total), 0);
  const taxTotal = chargeRows.reduce((s, r) => s + parseNum(r.taxAmount), 0);
  const remarks =
    safePdfText(data.remarks || '', '').trim() ||
    (!data.entityBound ? 'CHENNAI ARRIVAL 1X20' : '');
  const amountWords = data.entityBound
    ? ''
    : safePdfText(demo?.words || '', '').trim() ||
      (grandTotal > 0
        ? 'Rupee Ten Thousand Three Hundred Thirty-Two and Sixty-Seven PAISA Only'
        : '');

  const chequeName = companyName || 'the Company';
  const termsNote =
    'Note: Should you need our service to clear the cargoes on your behalf,please,do not hesitate to contact the undermentioned';
  const terms = [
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
    borderWidth: 1.1,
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
  y = Math.min(y - (logo.image ? logoDrawH : 0), ry) - 6;

  // Cyan title — full CARGO ARRIVAL NOTICE, black text (sample)
  const titleH = 20;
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
    borderWidth: 0.65,
  });
  const title = 'CARGO ARRIVAL NOTICE';
  page.drawText(title, {
    x: MARGIN_X + (contentW - measure(bold, title, TITLE_SIZE)) / 2,
    y: y - titleH + (titleH - TITLE_SIZE) / 2,
    size: TITLE_SIZE,
    font: bold,
    color: INK,
  });
  y -= titleH + 4;

  // Paired meta with bold labels + growing values
  const rowHeights = pairedRows.map(([left, rightField]) => {
    const leftN = Math.max(1, wrapText(font, left[1], META, valueW, 6).length);
    const rightN = rightField[0]
      ? Math.max(1, wrapText(font, rightField[1], META, valueW, 6).length)
      : 0;
    return META + 1 + Math.max(leftN, rightN || 1) * (META + 1.2) + 2;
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
    wrapText(font, value, META, valueW, 6).forEach((line, i) => {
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
  y -= metaH + 6;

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
    const rowH = Math.max(PAD_Y * 2 + lineCount * LINE_H, 16);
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
  y -= 6;

  paintHeaderRow(CHARGE_HEADERS, chargeW, 18);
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
  if (chargeRows.length) {
    paintDataRow(
      ['', '', '', '', 'TOTAL :', '', '', '', '', '', formatMoney(grandTotal)],
      chargeW,
      { alignRightFrom: 4, fontSize: 7 },
    );
  }
  y -= 8;

  if (taxTotal > 0) {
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
    page.drawText('Tax Total:', {
      x: MARGIN_X + contentW - 120,
      y,
      size: BODY,
      font: bold,
      color: INK,
    });
    page.drawText(formatMoney(taxTotal), {
      x: MARGIN_X + contentW - 60,
      y,
      size: BODY,
      font: bold,
      color: INK,
    });
    y -= 12;
  }

  if (amountWords || grandTotal > 0) {
    if (amountWords) {
      const wordLines = wrapText(font, amountWords, BODY, contentW - 90, 2);
      wordLines.forEach((line, i) => {
        page.drawText(line, {
          x: MARGIN_X,
          y: y - i * (BODY + 2),
          size: BODY,
          font,
          color: INK,
        });
      });
    }
    if (grandTotal > 0) {
      const tot = formatMoney(grandTotal);
      page.drawText(tot, {
        x: MARGIN_X + contentW - measure(bold, tot, META) - 4,
        y,
        size: META,
        font: bold,
        color: INK,
      });
    }
    y -= 14;
  }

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
        x: MARGIN_X + 58,
        y: y - i * (META + 1.5),
        size: META,
        font,
        color: INK,
      });
    });
    y -= Math.max(1, remLines.length) * (META + 1.5) + 8;
  }

  page.drawText('Terms & Conditions', {
    x: MARGIN_X,
    y,
    size: META,
    font: bold,
    color: NAVY,
  });
  y -= 11;
  for (const line of wrapText(font, termsNote, 7, contentW, 2)) {
    page.drawText(line, {
      x: MARGIN_X,
      y,
      size: 7,
      font,
      color: MUTED,
    });
    y -= 9;
  }
  y -= 2;
  for (const term of terms) {
    for (const line of wrapText(font, term, 7, contentW, 2)) {
      page.drawText(line, {
        x: MARGIN_X,
        y,
        size: 7,
        font,
        color: MUTED,
      });
      y -= 9;
    }
  }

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
