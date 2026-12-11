import { PDFDocument, StandardFonts, rgb, type PDFFont } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { resolveCommercialPdfLogoUrl } from '../constants/reportBranding.constants';
import { getOtherReportsFormatUiLayout } from '../data/otherReportsFormatUiLayouts';
import { resolveReportOrgChrome } from './resolveReportOrgChrome';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const AIR_SHIPMENT_PROFIT_AND_LOSS_CODE =
  'AIR_SHIPMENT_PROFIT_AND_LOSS_REPORT_FORMAT';
export const AIR_SHIPMENT_PROFIT_AND_LOSS_FORMAT_1_CODE =
  'AIR_SHIPMENT_PROFIT_AND_LOSS_REPORT_FORMAT_1';

/** Portrait A4 matching Fresa air-shipment-profit-and-loss sample. */
const PAGE_W = 594;
const PAGE_H = 841.9;
const BORDER_INSET = 14;
const MARGIN_X = 22;
const NAVY = rgb(0.055, 0.302, 0.584);
const CYAN = rgb(153 / 255, 214 / 255, 255 / 255);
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
const PAD_X = 3;
const PAD_Y = 3;
const MAX_LINES = 10;
const LOGO_MAX_H = 40;
const LOGO_MAX_W = 95;
const LABEL_W = 90;
const TITLE_SIZE = 10;

const CARGO_HEADERS = [
  'Container',
  'Type',
  'Description',
  'No of Pcs',
  'Gross Weight',
  'Volume',
  'Volume Weight',
  'Net Weight',
] as const;
const CARGO_SHARES = [0.1, 0.08, 0.26, 0.1, 0.12, 0.1, 0.12, 0.12] as const;

const PL_HEADERS = [
  'Charge',
  'P.Currency Revenue(USD)',
  'P.Currency Expense(USD)',
  'P.Currency GP(USD)',
  'Local P.Revenue',
  'Local P.Expense',
  'Local P.GP',
] as const;
const PL_SHARES = [0.2, 0.14, 0.14, 0.12, 0.14, 0.13, 0.13] as const;

const DEMO_CHARGES: string[][] = [
  ['MISC EXP CHARGE', '11.25', '11.25', '0.00', '750.00', '750.00', '0.00'],
  ['DELIVERY ORDER FEE', '37.50', '33.00', '4.50', '2,500.00', '2,200.00', '300.00'],
  ['DOCUMENTATION CHARGE', '27.00', '22.50', '4.50', '1,800.00', '1,500.00', '300.00'],
  ['HS CODE', '11.25', '10.50', '0.75', '750.00', '700.00', '50.00'],
];

export function isAirShipmentProfitAndLossCode(code: string): boolean {
  const needle = code.trim().toUpperCase();
  if (!needle) return false;
  if (
    needle === AIR_SHIPMENT_PROFIT_AND_LOSS_CODE ||
    needle === AIR_SHIPMENT_PROFIT_AND_LOSS_FORMAT_1_CODE
  ) {
    return true;
  }
  const twenty = needle.match(/^(.*_REPORT)_(\d+)FORMAT$/);
  if (twenty) {
    const base = `${twenty[1]}_FORMAT`;
    if (base === AIR_SHIPMENT_PROFIT_AND_LOSS_CODE) return true;
  }
  return (
    needle.replace(/_20FORMAT$/, '_FORMAT') === AIR_SHIPMENT_PROFIT_AND_LOSS_CODE ||
    needle === AIR_SHIPMENT_PROFIT_AND_LOSS_FORMAT_1_CODE
  );
}

/** Format-1 keeps a vertical divider in the shipment details panel; base does not. */
export function isAirShipmentProfitAndLossFormat1(code: string): boolean {
  const needle = code.trim().toUpperCase();
  return (
    needle === AIR_SHIPMENT_PROFIT_AND_LOSS_FORMAT_1_CODE ||
    (needle.startsWith('AIR_SHIPMENT_PROFIT_AND_LOSS') &&
      needle.endsWith('_REPORT_FORMAT_1'))
  );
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

function buildCommodity(data: InvoiceFormatPdfData): string {
  const raw = safePdfText(data.commodity || '', '').trim();
  if (!raw) return data.entityBound ? '' : 'STC: VALVE MATERIALS';
  return /^STC:/i.test(raw) ? raw : `STC: ${raw}`;
}

type PlRow = {
  charge: string;
  rev: string;
  exp: string;
  gp: string;
  locRev: string;
  locExp: string;
  locGp: string;
};

function buildPlRows(data: InvoiceFormatPdfData): PlRow[] {
  if (data.tableRows?.length && data.tableHeaders?.some((h) => /Charge|Revenue/i.test(h))) {
    return data.tableRows
      .map((row) => {
        const cells = row.map((c) => safePdfText(c || '', '').trim());
        if (!cells.some(Boolean)) return null;
        return {
          charge: cells[0] || '',
          rev: cells[1] || '',
          exp: cells[2] || '',
          gp: cells[3] || '',
          locRev: cells[4] || '',
          locExp: cells[5] || '',
          locGp: cells[6] || '',
        } satisfies PlRow;
      })
      .filter((r): r is PlRow => Boolean(r));
  }

  const fromLines = (data.lines || [])
    .map((line) => {
      const charge = safePdfText(line.description || '', '').trim();
      const amount = safePdfText(line.amount || '', '').trim();
      if (!charge && !amount) return null;
      const revN = parseNum(amount);
      const taxN = parseNum(line.taxAmount);
      const expN = Math.max(0, revN - taxN);
      const gpN = revN - expN;
      return {
        charge: charge || '—',
        rev: amount || '0.00',
        exp: formatMoney(expN),
        gp: formatMoney(gpN),
        locRev: amount || '0.00',
        locExp: formatMoney(expN),
        locGp: formatMoney(gpN),
      } satisfies PlRow;
    })
    .filter((r): r is PlRow => Boolean(r));

  if (fromLines.length) return fromLines;
  if (data.entityBound) return [];
  return DEMO_CHARGES.map((c) => ({
    charge: c[0]!,
    rev: c[1]!,
    exp: c[2]!,
    gp: c[3]!,
    locRev: c[4]!,
    locExp: c[5]!,
    locGp: c[6]!,
  }));
}

/**
 * Dynamic Air Shipment Profit & Loss — reference layout with growing cells
 * so parties/charges are not truncated by measured pin slots.
 */
export async function generateAirShipmentProfitAndLossPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isAirShipmentProfitAndLossCode(code)) return null;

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
    [/Shipment/i],
    data.shipmentNumber || data.bookingNo || data.referenceNo,
  );

  const client =
    [
      safePdfText(data.billToName || '', '').trim(),
      safePdfText(data.billToAddress || '', '').trim(),
      data.billToEmail ? `EMAIL: ${data.billToEmail}` : '',
    ]
      .filter(Boolean)
      .join('\n') ||
    (data.entityBound
      ? ''
      : '4G LOGISTICS INDIA PVT LTD\n10 DBS CENTRE NUNGAMBAKKAM HIGH ROAD\nNUNGAMBAKKAM CHENNAI TAMIL NADU 600084 INDIA');

  const shipper =
    partyLines(data.shipperLines) ||
    (data.entityBound
      ? ''
      : 'AL NASER TRADING COMPANY LLC\n30 AL MAKTHOOM BUILDING\nNEAR MUBARAK CENTRE ROUND ABOUT\nAL NABHA SHARJAH\nUNITED ARAB EMIRATES');
  const consignee =
    partyLines(data.consigneeLines) ||
    (data.entityBound
      ? ''
      : 'BABU SECTOR PTLTD\n144/8 NALLATHAMBI STREET, NEELANKARAI\nCHENNAI TAMIL NADU INDIA');
  const notify =
    partyLines(data.notifyLines) || (data.entityBound ? '' : consignee);

  const pairedRows: Array<[[string, string], [string, string]]> = [
    [
      ['Client', client],
      ['Shipper', shipper],
    ],
    [
      ['Consignee', consignee],
      ['Notify1', notify],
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
          jobDate || (!data.entityBound ? '19-FEB-19' : ''),
        ),
      ],
    ],
    [
      [
        'MBL No',
        withDate(
          pickField(data, demoGrid, [/MBL|MAWB/i], data.mawbNo || data.bookingNo),
          jobDate || (!data.entityBound ? '18-FEB-19' : ''),
        ),
      ],
      [
        'HBL No',
        withDate(
          pickField(data, demoGrid, [/HBL|HAWB/i], data.hblNo || data.hawbNo),
          jobDate || (!data.entityBound ? '18-FEB-19' : ''),
        ),
      ],
    ],
    [
      [
        'Place of Receipt',
        pickField(data, demoGrid, [/Place of Receipt/i], data.placeOfReceipt) ||
          (!data.entityBound ? 'DUBAI' : ''),
      ],
      [
        'Port of Receipt',
        pickField(data, demoGrid, [/Port of Receipt/i], data.pol || data.portOfLoading) ||
          (!data.entityBound ? 'DUBAI INTERNATIONAL AIRPORT, UNITED ARAB EMIRATES' : ''),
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
        ) || (!data.entityBound ? 'DUBAI INTERNATIONAL AIRPORT, UNITED ARAB EMIRATES' : ''),
      ],
      [
        'Port of Discharge',
        pickField(
          data,
          demoGrid,
          [/Port of Discharge|POD/i],
          data.pod || data.portOfDischarge,
        ) || (!data.entityBound ? 'CHENNAI, INDIA' : ''),
      ],
    ],
    [
      [
        'Port of Final Destination',
        pickField(data, demoGrid, [/Final Destination/i], data.pod) ||
          (!data.entityBound ? 'CHENNAI, INDIA' : ''),
      ],
      [
        'Place of Delivery',
        pickField(data, demoGrid, [/Place of Delivery/i], data.placeOfDelivery) ||
          (!data.entityBound ? 'CHENNAI AIRPORT' : ''),
      ],
    ],
    [
      [
        'ETD',
        pickField(data, demoGrid, [/^ETD$/i], data.etd) || (!data.entityBound ? '18-FEB-19' : ''),
      ],
      [
        'ETA',
        pickField(data, demoGrid, [/^ETA$/i], data.eta) || (!data.entityBound ? '19-FEB-19' : ''),
      ],
    ],
    [
      [
        'Carrier',
        pickField(data, demoGrid, [/Carrier|Airline/i], data.carrier) ||
          (!data.entityBound ? 'EMIRATES' : ''),
      ],
      [
        'Vessel / Voyage',
        pickField(data, demoGrid, [/Vessel|Flight|Voyage/i], data.vesselFlight) ||
          (!data.entityBound ? 'EK / 176' : ''),
      ],
    ],
    [
      [
        'Service Type',
        pickField(data, demoGrid, [/Service/i], data.loadType) ||
          (!data.entityBound ? 'PORT TO PORT' : ''),
      ],
      [
        'PP/CC',
        pickField(data, demoGrid, [/PP\/CC|Prepaid/i], data.freightTermsNote || data.incoterm) ||
          (!data.entityBound ? 'PREPAID' : ''),
      ],
    ],
  ];

  const cargoCells = data.tableRows?.[0]?.length && !/Charge/i.test(data.tableHeaders?.[0] || '')
    ? data.tableRows[0]!.map((c) => safePdfText(c || '', '').trim())
    : [
        safePdfText(data.containerNo || '', ''),
        safePdfText(data.containerType || '', ''),
        buildCommodity(data),
        safePdfText(data.pieces || '', data.entityBound ? '' : '5'),
        safePdfText(data.grossWeight || '', data.entityBound ? '' : '375.000'),
        safePdfText(data.measurement || '', data.entityBound ? '' : '3.700'),
        safePdfText(data.grossWeight || '', data.entityBound ? '' : '375.000'),
        safePdfText(data.netWeight || '', data.entityBound ? '' : '360.000'),
      ];

  const plRows = buildPlRows(data);
  const sum = (key: keyof Omit<PlRow, 'charge'>) =>
    plRows.reduce((s, r) => s + parseNum(r[key]), 0);

  const net = {
    rev: sum('rev'),
    exp: sum('exp'),
    gp: sum('gp'),
    locRev: sum('locRev'),
    locExp: sum('locExp'),
    locGp: sum('locGp'),
  };
  const taxRate = 0.18;
  const tax = {
    rev: net.rev * taxRate,
    exp: net.exp * taxRate,
    gp: net.gp * taxRate,
    locRev: net.locRev * taxRate,
    locExp: net.locExp * taxRate,
    locGp: net.locGp * taxRate,
  };
  const gross = {
    rev: net.rev + tax.rev,
    exp: net.exp + tax.exp,
    gp: net.gp + tax.gp,
    locRev: net.locRev + tax.locRev,
    locExp: net.locExp + tax.locExp,
    locGp: net.locGp + tax.locGp,
  };

  const saleOrg =
    safePdfText(data.consigneeLines?.[0] || data.billToName || '', '').trim() ||
    (!data.entityBound ? 'BABU SECTOR PTLTD' : '');
  const costOrg =
    pickField(data, demoGrid, [/Carrier|Airline/i], data.carrier) ||
    (!data.entityBound ? 'EMIRATES' : '');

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
  const cargoW = CARGO_SHARES.map((s) => contentW * s);
  const plW = PL_SHARES.map((s) => contentW * s);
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

  // Letterhead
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

  // Cyan title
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
  const title = shipmentNo
    ? `SHIPMENT PROFIT AND LOSS / SHIPMENT NO - ${shipmentNo}`
    : 'SHIPMENT PROFIT AND LOSS / SHIPMENT NO';
  const titleLines = wrapText(bold, title, TITLE_SIZE, contentW - 12, 2);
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
  y -= titleH + 4;

  // Paired meta panel
  const rowHeights = pairedRows.map(([left, rightField]) => {
    const leftN = Math.max(1, wrapText(font, left[1], META, valueW, 6).length);
    const rightN = Math.max(1, wrapText(font, rightField[1], META, valueW, 6).length);
    return META + 1 + Math.max(leftN, rightN) * (META + 1.2) + 3;
  });
  const metaH = rowHeights.reduce((a, b) => a + b, 0) + 6;
  page.drawRectangle({
    x: MARGIN_X,
    y: y - metaH,
    width: contentW,
    height: metaH,
    borderColor: RULE,
    borderWidth: 0.7,
  });
  // Format-1 only: vertical divider between left/right shipment detail columns.
  if (isAirShipmentProfitAndLossFormat1(code)) {
    page.drawLine({
      start: { x: MARGIN_X + colW, y: y - metaH },
      end: { x: MARGIN_X + colW, y },
      thickness: 0.55,
      color: RULE,
    });
  }

  const paintField = (field: [string, string], x: number, top: number) => {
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
  y -= metaH + 8;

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
      borderWidth: 0.6,
    });
    let x = MARGIN_X;
    headers.forEach((label, i) => {
      const w = widths[i]!;
      if (i > 0) {
        page.drawLine({
          start: { x, y: y - headerH },
          end: { x, y },
          thickness: 0.4,
          color: RULE,
        });
      }
      const lines = wrapText(bold, label, HDR, w - PAD_X * 2, 3);
      lines.forEach((line, li) => {
        page.drawText(line, {
          x: x + PAD_X,
          y: y - 8 - li * 7.5,
          size: HDR,
          font: bold,
          color: INK,
        });
      });
      x += w;
    });
    y -= headerH;
  };

  const paintDataRow = (cells: string[], widths: number[], alignRightFrom = 3) => {
    const cellLines = cells.map((cell, i) =>
      wrapText(font, cell, BODY, widths[i]! - PAD_X * 2, MAX_LINES),
    );
    const lineCount = Math.max(1, ...cellLines.map((l) => l.length || 1));
    const rowH = Math.max(PAD_Y * 2 + lineCount * LINE_H, 18);
    const bottom = y - rowH;
    page.drawRectangle({
      x: MARGIN_X,
      y: bottom,
      width: contentW,
      height: rowH,
      borderColor: RULE,
      borderWidth: 0.55,
    });
    let x = MARGIN_X;
    cellLines.forEach((lines, i) => {
      const w = widths[i]!;
      if (i > 0) {
        page.drawLine({
          start: { x, y: bottom },
          end: { x, y },
          thickness: 0.4,
          color: RULE,
        });
      }
      lines.forEach((line, li) => {
        const tw = measure(font, line, BODY);
        const tx =
          i >= alignRightFrom ? x + Math.max(PAD_X, w - PAD_X - tw) : x + PAD_X;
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
    y = bottom;
  };

  // Cargo table
  paintHeaderRow(CARGO_HEADERS, cargoW, 18);
  paintDataRow(
    CARGO_HEADERS.map((_, i) => cargoCells[i] || ''),
    cargoW,
    3,
  );
  y -= 8;

  // P&L charges
  paintHeaderRow(PL_HEADERS, plW, 20);
  for (const row of plRows) {
    paintDataRow(
      [row.charge, row.rev, row.exp, row.gp, row.locRev, row.locExp, row.locGp],
      plW,
      1,
    );
  }

  const paintSummary = (label: string, vals: typeof net) => {
    paintDataRow(
      [
        label,
        formatMoney(vals.rev),
        formatMoney(vals.exp),
        formatMoney(vals.gp),
        formatMoney(vals.locRev),
        formatMoney(vals.locExp),
        formatMoney(vals.locGp),
      ],
      plW,
      1,
    );
  };
  if (plRows.length) {
    paintSummary('Net Profit :', net);
    paintSummary('Tax :', tax);
    paintSummary('Gross Profit :', gross);
  }
  y -= 10;

  // Sale / Cost organization
  const orgH = 28;
  const half = contentW / 2;
  page.drawRectangle({
    x: MARGIN_X,
    y: y - orgH,
    width: half,
    height: orgH,
    borderColor: RULE,
    borderWidth: 0.6,
  });
  page.drawRectangle({
    x: MARGIN_X + half,
    y: y - orgH,
    width: half,
    height: orgH,
    borderColor: RULE,
    borderWidth: 0.6,
  });
  page.drawText('Sale Organization', {
    x: MARGIN_X + PAD_X,
    y: y - 10,
    size: HDR,
    font: bold,
    color: INK,
  });
  page.drawText('Amount', {
    x: MARGIN_X + half - 50,
    y: y - 10,
    size: HDR,
    font: bold,
    color: INK,
  });
  page.drawText(truncateToWidth(font, saleOrg, BODY, half - 70), {
    x: MARGIN_X + PAD_X,
    y: y - 22,
    size: BODY,
    font,
    color: INK,
  });
  page.drawText(formatMoney(gross.locRev), {
    x: MARGIN_X + half - 55,
    y: y - 22,
    size: BODY,
    font: bold,
    color: INK,
  });
  page.drawText('Cost Organization', {
    x: MARGIN_X + half + PAD_X,
    y: y - 10,
    size: HDR,
    font: bold,
    color: INK,
  });
  page.drawText('Amount', {
    x: MARGIN_X + contentW - 50,
    y: y - 10,
    size: HDR,
    font: bold,
    color: INK,
  });
  page.drawText(truncateToWidth(font, costOrg, BODY, half - 70), {
    x: MARGIN_X + half + PAD_X,
    y: y - 22,
    size: BODY,
    font,
    color: INK,
  });
  page.drawText(formatMoney(gross.locExp), {
    x: MARGIN_X + contentW - 55,
    y: y - 22,
    size: BODY,
    font: bold,
    color: INK,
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
