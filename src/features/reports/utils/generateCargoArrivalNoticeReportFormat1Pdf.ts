import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { resolveCommercialPdfLogoUrl } from '../constants/reportBranding.constants';
import { getArrivalNoticeFormatUiLayout } from '../data/arrivalNoticeFormatUiLayouts';
import { resolveReportOrgChrome } from './resolveReportOrgChrome';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';
import { liveTaxRate } from './arrivalNoticeLiveTax';

/** Catalogue JSON shell with FORMAT-1 JASPER badge (html2canvas capture was clipping header/footer). */
export const CARGO_ARRIVAL_NOTICE_REPORT_FORMAT_1_CODE =
  'CARGO_ARRIVAL_NOTICE_REPORT_FORMAT_1';

const PAGE_W = 594;
const PAGE_H = 841.9;
const BORDER_INSET = 12;
const MARGIN_X = 18;
const NAVY = rgb(15 / 255, 77 / 255, 150 / 255);
const PANEL = rgb(235 / 255, 240 / 255, 244 / 255);
const ORANGE = rgb(247 / 255, 162 / 255, 28 / 255);
const RED = rgb(222 / 255, 31 / 255, 38 / 255);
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
const MAX_LINES = 12;
const LOGO_MAX_H = 44;
const LOGO_MAX_W = 110;
const TITLE_SIZE = 12;
const FOOTER_H = 16;

const CARGO_HEADERS = [
  'Container No. / Type',
  'Seal',
  'Commodity Desc',
  'No of Pcs',
  'G.Weight',
  'Volume',
] as const;
const CARGO_SHARES = [0.22, 0.12, 0.28, 0.12, 0.14, 0.12] as const;

const CHARGE_HEADERS = [
  'Charge',
  'Unit',
  'Qty',
  'Currency',
  'Ex.Rate',
  'Amount',
  'Tax',
  'Tax Amt',
  'Total',
] as const;
const CHARGE_SHARES = [0.2, 0.14, 0.06, 0.09, 0.09, 0.11, 0.08, 0.1, 0.13] as const;

export function isCargoArrivalNoticeReportFormat1Code(code: string): boolean {
  const needle = code.trim().toUpperCase();
  if (!needle) return false;
  if (needle === CARGO_ARRIVAL_NOTICE_REPORT_FORMAT_1_CODE) return true;
  // Bare Format-1 catalogue alias that resolves to the same JSON shell.
  if (needle === 'ARRIVAL_NOTICE_REPORT_FORMAT_1') return true;
  // Do not steal the referenceAccurate Jasper pin or Format-2+ / SEA Format-1.
  if (needle.includes('JASPER')) return false;
  if (needle.includes('WITHOUT_CHARGES')) return false;
  if (needle.includes('CARGO_ARRIVAL_NOTICE_SEA')) return false;
  if (/^ARRIVAL_NOTICE_REPORT_FORMAT_\d+$/.test(needle) && needle !== 'ARRIVAL_NOTICE_REPORT_FORMAT_1') {
    return false;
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
      if (v && v !== '—') return v;
    }
  }
  return '';
}

function partyBlock(
  lines: string[] | undefined,
  demoFallback: string,
  entityBound?: boolean,
): string {
  const live = (lines || []).map((l) => safePdfText(l, '').trim()).filter(Boolean).join('\n');
  if (live) return live;
  if (entityBound) return '';
  return demoFallback;
}

function withDate(value: string, date: string): string {
  const v = value.trim();
  const d = date.trim();
  if (v && d) return `${v} / ${d}`;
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

type CargoRow = {
  containerType: string;
  seal: string;
  commodity: string;
  pcs: string;
  gWeight: string;
  volume: string;
};

type ChargeRow = {
  charge: string;
  unit: string;
  qty: string;
  currency: string;
  exRate: string;
  amount: string;
  tax: string;
  taxAmt: string;
  total: string;
};

function buildCargoRows(data: InvoiceFormatPdfData): CargoRow[] {
  const container = safePdfText(data.containerNo || '', '').trim();
  const type = safePdfText(data.containerType || '', '').trim();
  const seal = safePdfText((data as { sealNo?: string }).sealNo || '', '').trim();
  const commodity = safePdfText(data.commodity || '', '').trim();
  const pcs = safePdfText(data.pieces || '', '').trim();
  const gWeight = safePdfText(data.grossWeight || '', '').trim();
  const volume = safePdfText(data.measurement || '', '').trim();
  const hasLive = Boolean(container || type || commodity || pcs || gWeight || volume);
  if (hasLive) {
    const ct = [container, type].filter(Boolean).join(' ');
    return [
      {
        containerType: ct,
        seal,
        commodity: commodity
          ? /^STC:/i.test(commodity)
            ? commodity
            : `STC: ${commodity}`
          : '',
        pcs,
        gWeight,
        volume,
      },
    ];
  }
  if (data.entityBound) return [];
  return [
    {
      containerType: "TENU9876666 20' DC",
      seal: 'SL988888',
      commodity: 'STC: VALVE MATERIALS',
      pcs: '100',
      gWeight: '18,000.000',
      volume: '20.000',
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
        amount: amount || '0.00',
        tax: liveTaxRate(amount, taxAmt),
        taxAmt: taxAmt || '0.00',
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
      amount: '5,000.00',
      tax: 'GST18',
      taxAmt: '900.00',
      total: '5,900.00',
    },
    {
      charge: 'DELIVERY ORDER FEE',
      unit: 'PER SHIPMENT',
      qty: '1',
      currency: 'INR',
      exRate: '1.00000',
      amount: '3,000.00',
      tax: 'GST18',
      taxAmt: '540.00',
      total: '3,540.00',
    },
    {
      charge: 'ALL INCL - FCL IMPORT',
      unit: 'PER SHIPMENT',
      qty: '1',
      currency: 'INR',
      exRate: '1.00000',
      amount: '756.50',
      tax: 'GST18',
      taxAmt: '136.17',
      total: '892.67',
    },
  ];
}

function drawColorfulFooter(
  page: PDFPage,
  font: PDFFont,
  printedBy: string,
  printedDate: string,
  contentW: number,
) {
  const footerY = BORDER_INSET + 4;
  const navyW = contentW * 0.4;
  const orangeW = contentW * 0.3;
  const redW = contentW - navyW - orangeW;
  const textY = footerY + 5;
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
  const mid = printedDate || '—';
  const powered = 'Powered By : KingFisher Wings';
  page.drawText(truncateToWidth(font, left, size, navyW - 10), {
    x: MARGIN_X + 5,
    y: textY,
    size,
    font,
    color: WHITE,
  });
  page.drawText(truncateToWidth(font, mid, size, orangeW - 10), {
    x: MARGIN_X + navyW + 5,
    y: textY,
    size,
    font,
    color: WHITE,
  });
  page.drawText(truncateToWidth(font, powered, size, redW - 10), {
    x: MARGIN_X + navyW + orangeW + 5,
    y: textY,
    size,
    font,
    color: WHITE,
  });
}

/**
 * Dynamic Cargo Arrival Notice Report Format-1 (FORMAT-1 JASPER JSON shell) —
 * org letterhead + colorful footer, growing wrap cells (skips html2canvas clip).
 */
export async function generateCargoArrivalNoticeReportFormat1Pdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isCargoArrivalNoticeReportFormat1Code(code)) return null;

  const layout =
    getArrivalNoticeFormatUiLayout(CARGO_ARRIVAL_NOTICE_REPORT_FORMAT_1_CODE) ||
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

  const shipperDemo = (demo?.partyLeft?.lines || []).join('\n');
  const consigneeDemo = (demo?.partyMid?.lines || []).join('\n');
  const notifyDemo = (demo?.partyNotify?.lines || []).join('\n');

  const shipper = partyBlock(data.shipperLines, shipperDemo, data.entityBound);
  const consignee = partyBlock(data.consigneeLines, consigneeDemo, data.entityBound);
  const notify = partyBlock(data.notifyLines, notifyDemo, data.entityBound);
  const toBlock =
    partyBlock(
      data.billToName || data.billToAddress
        ? [data.billToName || '', data.billToAddress || ''].filter(Boolean)
        : data.shipperLines,
      shipperDemo,
      data.entityBound,
    ) || shipper;

  const jobDate =
    safePdfText(data.invoiceDate || '', '') || (!data.entityBound ? '16-JAN-19' : '');
  const hblNo =
    pickField(data, demoGrid, [/HBL|HAWB/i], data.hblNo || data.hawbNo) ||
    (!data.entityBound ? 'PLJEAMAA00001' : '');
  const mblNo =
    pickField(data, demoGrid, [/MBL|MAWB/i], data.mawbNo) ||
    (!data.entityBound ? 'MBLCOPY87666666' : '');

  const metaPairs: Array<[string, string]> = [
    ['MBL No.', withDate(mblNo, jobDate) || (!data.entityBound ? 'MBLCOPY87666666 / 16-JAN-19' : '')],
    ['HBL No.', withDate(hblNo, jobDate) || (!data.entityBound ? 'PLJEAMAA00001 / 16-JAN-19' : '')],
    [
      'ETD / ETA',
      [
        pickField(data, demoGrid, [/^ETD/i], data.etd),
        pickField(data, demoGrid, [/^ETA/i], data.eta),
      ]
        .filter(Boolean)
        .join(' / ') || (!data.entityBound ? '16-JAN-19 / 25-JAN-19' : ''),
    ],
    [
      'Vessel / Voyage No.',
      pickField(data, demoGrid, [/Vessel|Voyage/i], data.vesselFlight) ||
        (!data.entityBound ? 'MSC MELINA / 987' : ''),
    ],
    [
      'Port of Loading',
      pickField(data, demoGrid, [/Port of Loading|POL/i], data.pol || data.portOfLoading) ||
        (!data.entityBound ? 'JEBEL ALI, UNITED ARAB EMIRATES' : ''),
    ],
    [
      'Port of Discharge',
      pickField(data, demoGrid, [/Port of Discharge|POD/i], data.pod || data.portOfDischarge) ||
        (!data.entityBound ? 'CHENNAI (EX MADRAS), INDIA' : ''),
    ],
    [
      'Final Destination',
      pickField(data, demoGrid, [/Final Destination/i], data.pod) ||
        (!data.entityBound ? 'CHENNAI (EX MADRAS), INDIA' : ''),
    ],
    [
      'Gross Weight',
      (() => {
        const w = pickField(data, demoGrid, [/Gross Weight/i], data.grossWeight);
        if (!w) return !data.entityBound ? '18,000.00 KGS' : '';
        return /KGS/i.test(w) ? w : `${w} KGS`;
      })(),
    ],
    [
      'Measurement',
      (() => {
        const m = pickField(data, demoGrid, [/Measurement|Volume|CBM/i], data.measurement);
        if (!m) return !data.entityBound ? '20.000 CBM' : '';
        return /CBM/i.test(m) ? m : `${m} CBM`;
      })(),
    ],
    [
      'No. of Pcs',
      pickField(data, demoGrid, [/No\.?\s*of\s*Pcs|Pieces/i], data.pieces) ||
        (!data.entityBound ? '100' : ''),
    ],
    [
      'Freight',
      pickField(data, demoGrid, [/Freight|Prepaid/i], data.freightTermsNote) ||
        (!data.entityBound ? 'PREPAID' : ''),
    ],
    [
      'BL Status',
      pickField(data, demoGrid, [/BL Status/i], '') || (!data.entityBound ? 'CREATED' : ''),
    ],
    [
      'Shipment No.',
      pickField(
        data,
        demoGrid,
        [/Shipment/i],
        (data as { shipmentNo?: string }).shipmentNo || data.shipmentNumber,
      ) || (!data.entityBound ? 'B/SFI/19/0166 / 22-JAN-19' : ''),
    ],
    ['Goods Available At', pickField(data, demoGrid, [/Goods Available/i], '')],
  ];

  const cargoRows = buildCargoRows(data);
  const chargeRows = buildChargeRows(data);
  const grandTotal = chargeRows.reduce((s, r) => s + parseNum(r.total), 0);
  const remarks =
    safePdfText(data.remarks || '', '').trim() ||
    (!data.entityBound ? String(demo?.remarks || 'Marks: CM MARKS NO.2') : '');

  const chequeName = companyName || 'the Company';
  const letterBody =
    String(demo?.letterBody || '').trim() ||
    'Attention: Ocean Import - Shipping Dept.\nPlease come before 12:30pm or after 2:00pm';
  const terms = (demo?.termsLines as string[] | undefined)?.length
    ? (demo!.termsLines as string[]).map((t) =>
        t.replace(/KingFisher Logistic|FRESA DEMO COMPANY/gi, chequeName),
      )
    : [
        '1. Kindly contact our Imports Department/Customer Service for Actual Arrival.',
        '2. D.O Counter Timings – 10.00am to 01.00pm & 02.00pm to 4.30pm.',
        `3. Cheque in favor of “${chequeName}”.`,
        '4. Partial Payments are not acceptable.',
        '5. Free Days FCL– 5 Days (NON-DG), 3 Days (DG or IMCO)/ LCL – 5 Days Free Days.',
        '6. After Free days storage charges applicable.',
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
  const cargoW = CARGO_SHARES.map((s) => contentW * s);
  const chargeW = CHARGE_SHARES.map((s) => contentW * s);
  const partyColW = contentW / 3;
  const metaColW = contentW / 2;
  const metaLabelW = 108;
  const metaValueW = metaColW - metaLabelW - 8;

  const page = pdf.addPage([PAGE_W, PAGE_H]);
  page.drawRectangle({
    x: BORDER_INSET,
    y: BORDER_INSET,
    width: PAGE_W - BORDER_INSET * 2,
    height: PAGE_H - BORDER_INSET * 2,
    borderColor: NAVY,
    borderWidth: 1.5,
  });

  let y = PAGE_H - BORDER_INSET - 10;

  // —— Company header (logo left, company right) ——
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
  const companyMaxW = Math.min(280, contentW * 0.55);
  const rightEdge = PAGE_W - MARGIN_X;
  let ry = y - 2;
  if (companyName) {
    const nameLines = wrapText(bold, companyName.toUpperCase(), 13, companyMaxW, 2);
    nameLines.forEach((line, i) => {
      page.drawText(line, {
        x: rightEdge - measure(bold, line, 13),
        y: ry - 13 - i * 14,
        size: 13,
        font: bold,
        color: NAVY,
      });
    });
    ry -= nameLines.length * 14 + 2;
  }
  for (const raw of [
    companyAddress,
    companyWeb ? `WEB : ${companyWeb}` : '',
    companyPhone ? `PHONE: ${companyPhone}` : '',
    companyEmail ? `EMAIL: ${companyEmail}` : '',
  ].filter(Boolean)) {
    for (const line of wrapText(font, raw, 7.5, companyMaxW, 4)) {
      page.drawText(line, {
        x: rightEdge - measure(font, line, 7.5),
        y: ry - 7.5,
        size: 7.5,
        font,
        color: MUTED,
      });
      ry -= 9.5;
    }
  }
  y = Math.min(y - (logo.image ? logoDrawH : 28), ry) - 4;

  // —— Format badge ——
  const badge = 'FORMAT-1 JASPER';
  const badgeW = measure(bold, badge, 7) + 12;
  const badgeH = 12;
  page.drawRectangle({
    x: rightEdge - badgeW,
    y: y - badgeH,
    width: badgeW,
    height: badgeH,
    borderColor: NAVY,
    borderWidth: 0.8,
    color: PANEL,
  });
  page.drawText(badge, {
    x: rightEdge - badgeW + 6,
    y: y - badgeH + 3,
    size: 7,
    font: bold,
    color: NAVY,
  });
  y -= badgeH + 6;

  // —— Title band ——
  const titleH = 20;
  page.drawRectangle({
    x: MARGIN_X,
    y: y - titleH,
    width: contentW,
    height: titleH,
    color: NAVY,
  });
  const title = 'ARRIVAL NOTICE';
  page.drawText(title, {
    x: MARGIN_X + (contentW - measure(bold, title, TITLE_SIZE)) / 2,
    y: y - titleH + (titleH - TITLE_SIZE) / 2,
    size: TITLE_SIZE,
    font: bold,
    color: WHITE,
  });
  y -= titleH + 2;

  // —— Letter body ——
  const letterPad = 8;
  const toLines = wrapText(font, toBlock, 8, contentW - letterPad * 2, 5);
  const bodyParas = letterBody
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const bodyLines = bodyParas.flatMap((p) => wrapText(font, p, 8, contentW - letterPad * 2, 3));
  const letterH =
    10 +
    (toLines.length ? 12 + toLines.length * 10 : 0) +
    14 +
    bodyLines.length * 11 +
    6;
  page.drawRectangle({
    x: MARGIN_X,
    y: y - letterH,
    width: contentW,
    height: letterH,
    borderColor: NAVY,
    borderWidth: 0.6,
  });
  let ly = y - letterPad - 2;
  if (toLines.length) {
    page.drawText('To', {
      x: MARGIN_X + letterPad,
      y: ly - 8,
      size: 8,
      font: bold,
      color: NAVY,
    });
    ly -= 11;
    toLines.forEach((line) => {
      page.drawText(line, {
        x: MARGIN_X + letterPad,
        y: ly - 8,
        size: 8,
        font,
        color: INK,
      });
      ly -= 10;
    });
    ly -= 4;
  }
  page.drawText('Dear Sir/Madam,', {
    x: MARGIN_X + letterPad,
    y: ly - 8,
    size: 8,
    font: bold,
    color: INK,
  });
  ly -= 14;
  bodyLines.forEach((line) => {
    page.drawText(line, {
      x: MARGIN_X + letterPad,
      y: ly - 8,
      size: 8,
      font,
      color: INK,
    });
    ly -= 11;
  });
  y -= letterH + 4;

  // —— 3-column parties ——
  const parties: Array<[string, string]> = [
    ['SHIPPER', shipper],
    ['CONSIGNEE', consignee],
    ['NOTIFY1', notify],
  ];
  const partyHeights = parties.map(([, text]) => {
    const n = Math.max(1, wrapText(font, text, META, partyColW - 10, 6).length);
    return 14 + n * (META + 1.5) + 6;
  });
  const partyH = Math.max(...partyHeights);
  page.drawRectangle({
    x: MARGIN_X,
    y: y - partyH,
    width: contentW,
    height: partyH,
    borderColor: RULE,
    borderWidth: 0.55,
    color: PANEL,
  });
  parties.forEach(([label, text], i) => {
    const x = MARGIN_X + i * partyColW;
    if (i > 0) {
      page.drawLine({
        start: { x, y: y - partyH },
        end: { x, y },
        thickness: 0.4,
        color: RULE,
      });
    }
    page.drawText(label, {
      x: x + 4,
      y: y - 11,
      size: META,
      font: bold,
      color: NAVY,
    });
    wrapText(font, text, META, partyColW - 10, 6).forEach((line, li) => {
      page.drawText(line, {
        x: x + 4,
        y: y - 22 - li * (META + 1.5),
        size: META,
        font,
        color: INK,
      });
    });
  });
  y -= partyH + 4;

  // —— Meta field grid (2 columns) ——
  const leftMeta = metaPairs.filter((_, i) => i % 2 === 0);
  const rightMeta = metaPairs.filter((_, i) => i % 2 === 1);
  const metaRowCount = Math.max(leftMeta.length, rightMeta.length);
  const metaRowH = META + 8;
  const metaH = metaRowCount * metaRowH + 8;
  page.drawRectangle({
    x: MARGIN_X,
    y: y - metaH,
    width: contentW,
    height: metaH,
    borderColor: RULE,
    borderWidth: 0.55,
    color: PANEL,
  });
  for (let i = 0; i < metaRowCount; i++) {
    const top = y - 8 - i * metaRowH;
    const paint = (field: [string, string] | undefined, x: number) => {
      if (!field) return;
      const [label, value] = field;
      const labelText = `${label} :`;
      page.drawText(labelText, {
        x: x + metaLabelW - measure(bold, labelText, META),
        y: top,
        size: META,
        font: bold,
        color: INK,
      });
      const lines = wrapText(font, value, META, metaValueW, 2);
      lines.forEach((line, li) => {
        page.drawText(line, {
          x: x + metaLabelW + 3,
          y: top - li * (META + 1),
          size: META,
          font,
          color: INK,
        });
      });
    };
    paint(leftMeta[i], MARGIN_X);
    paint(rightMeta[i], MARGIN_X + metaColW);
  }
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
      color: NAVY,
    });
    let x = MARGIN_X;
    headers.forEach((label, i) => {
      const w = widths[i]!;
      if (i > 0) {
        page.drawLine({
          start: { x, y: y - headerH },
          end: { x, y },
          thickness: 0.35,
          color: WHITE,
        });
      }
      wrapText(bold, label, HDR, w - PAD_X * 2, 2).forEach((line, li) => {
        page.drawText(line, {
          x: x + PAD_X,
          y: y - 7 - li * 7,
          size: HDR,
          font: bold,
          color: WHITE,
        });
      });
      x += w;
    });
    y -= headerH;
  };

  const paintDataRow = (
    cells: string[],
    widths: number[],
    opts: { alignRightFrom?: number; fontSize?: number; boldRow?: boolean } = {},
  ) => {
    const size = opts.fontSize ?? BODY;
    const alignRightFrom = opts.alignRightFrom ?? 3;
    const useFont = opts.boldRow ? bold : font;
    const cellLines = cells.map((cell, i) =>
      wrapText(useFont, cell, size, widths[i]! - PAD_X * 2, MAX_LINES),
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
        const tw = measure(useFont, line, size);
        const tx =
          i >= alignRightFrom ? x + Math.max(PAD_X, w - PAD_X - tw) : x + PAD_X;
        page.drawText(line, {
          x: tx,
          y: y - PAD_Y - size - li * LINE_H,
          size,
          font: useFont,
          color: INK,
        });
      });
      x += w;
    });
    y = bottom;
  };

  // —— Cargo table ——
  paintHeaderRow(CARGO_HEADERS, cargoW, 15);
  if (cargoRows.length === 0) {
    paintDataRow(['', '', '', '', '', ''], cargoW, { alignRightFrom: 3 });
  } else {
    for (const row of cargoRows) {
      paintDataRow(
        [row.containerType, row.seal, row.commodity, row.pcs, row.gWeight, row.volume],
        cargoW,
        { alignRightFrom: 3 },
      );
    }
    const totPcs = cargoRows.reduce((s, r) => s + parseNum(r.pcs), 0);
    const totGw = cargoRows.reduce((s, r) => s + parseNum(r.gWeight), 0);
    const totVol = cargoRows.reduce((s, r) => s + parseNum(r.volume), 0);
    paintDataRow(
      [
        'Total :',
        '',
        '',
        totPcs ? String(totPcs) : '',
        totGw ? totGw.toLocaleString('en-US', { minimumFractionDigits: 3 }) : '',
        totVol ? totVol.toLocaleString('en-US', { minimumFractionDigits: 3 }) : '',
      ],
      cargoW,
      { alignRightFrom: 3, boldRow: true },
    );
  }
  y -= 6;

  // —— Charges ——
  page.drawText('Charges', {
    x: MARGIN_X,
    y: y - 8,
    size: META,
    font: bold,
    color: NAVY,
  });
  page.drawLine({
    start: { x: MARGIN_X, y: y - 10 },
    end: { x: MARGIN_X + 48, y: y - 10 },
    thickness: 1,
    color: NAVY,
  });
  y -= 14;
  paintHeaderRow(CHARGE_HEADERS, chargeW, 14);
  for (const row of chargeRows) {
    paintDataRow(
      [
        row.charge,
        row.unit,
        row.qty,
        row.currency,
        row.exRate,
        row.amount,
        row.tax,
        row.taxAmt,
        row.total,
      ],
      chargeW,
      { alignRightFrom: 2, fontSize: 6.5 },
    );
  }
  paintDataRow(
    ['', '', '', '', '', '', '', 'TOTAL', grandTotal > 0 ? formatMoney(grandTotal) : ''],
    chargeW,
    { alignRightFrom: 7, fontSize: 7, boldRow: true },
  );
  y -= 8;

  // —— Remarks ——
  page.drawText('Remarks -', {
    x: MARGIN_X,
    y,
    size: META,
    font: bold,
    color: INK,
  });
  if (remarks) {
    wrapText(font, remarks, META, contentW - 55, 3).forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN_X + 52,
        y: y - i * (META + 1.5),
        size: META,
        font,
        color: INK,
      });
    });
    y -= Math.max(1, wrapText(font, remarks, META, contentW - 55, 3).length) * (META + 1.5) + 6;
  } else {
    y -= 12;
  }

  // —— Terms ——
  page.drawText('Terms & Conditions', {
    x: MARGIN_X,
    y,
    size: META,
    font: bold,
    color: NAVY,
  });
  y -= 11;
  for (const term of terms) {
    for (const line of wrapText(font, term, 7, contentW - 4, 3)) {
      page.drawText(line, {
        x: MARGIN_X + 4,
        y,
        size: 7,
        font,
        color: MUTED,
      });
      y -= 9;
    }
  }

  y -= 6;
  page.drawText('Yours faithfully ,', {
    x: MARGIN_X,
    y,
    size: META,
    font,
    color: INK,
  });
  y -= 20;
  if (companyName) {
    page.drawText(truncateToWidth(bold, companyName.toUpperCase(), META, contentW * 0.5), {
      x: MARGIN_X,
      y,
      size: META,
      font: bold,
      color: NAVY,
    });
  }

  drawColorfulFooter(page, font, printedBy, printedDate, contentW);

  const bytes = await pdf.save();
  return new Blob([bytes], { type: 'application/pdf' });
}
