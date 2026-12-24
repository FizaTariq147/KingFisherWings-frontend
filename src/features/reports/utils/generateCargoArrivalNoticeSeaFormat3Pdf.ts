import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { resolveCommercialPdfLogoUrl } from '../constants/reportBranding.constants';
import { getArrivalNoticeFormatUiLayout } from '../data/arrivalNoticeFormatUiLayouts';
import { resolveReportOrgChrome } from './resolveReportOrgChrome';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';
import { liveAmountWords, liveTaxRate } from './arrivalNoticeLiveTax';

export const CARGO_ARRIVAL_NOTICE_SEA_FORMAT3_CODE =
  'CARGO_ARRIVAL_NOTICE_SEA_FORMAT_3';
export const FG_CARGO_ARRIVAL_NOTICE_SEA_FORMAT3_CODE =
  'FG_CARGO_ARRIVAL_NOTICE_SEA_FORMAT_3';
export const FG_CARGO_ARRIVAL_NOTICE_SEA_CODE = 'FG_CARGO_ARRIVAL_NOTICE_SEA';
export const FG_CARGO_ARRIVAL_NOTICE_SEA_RPM_REF_1172_CODE =
  'FG_CARGO_ARRIVAL_NOTICE_SEA_RPM_REF_1172';

/** Portrait A4 matching cargo_arrival_notice_sea_format_3_rpm_ref_1376
 *  and FG cargo arrival notice SEA rpm_ref_1172 (same face family). */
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
const PAGE_BOTTOM = 28;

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
const GOODS_SHARES = [0.13, 0.09, 0.28, 0.1, 0.09, 0.1, 0.11, 0.1] as const;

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
const CHARGE_SHARES = [0.16, 0.09, 0.05, 0.07, 0.07, 0.09, 0.1, 0.1, 0.07, 0.09, 0.11] as const;

/** FG SEA / rpm_ref_1172 — same generator, title + Client|Shipper party order. */
export function isFgCargoArrivalNoticeSea1172Code(code: string): boolean {
  const needle = code.trim().toUpperCase();
  if (!needle) return false;
  if (
    needle === FG_CARGO_ARRIVAL_NOTICE_SEA_CODE ||
    needle === FG_CARGO_ARRIVAL_NOTICE_SEA_RPM_REF_1172_CODE
  ) {
    return true;
  }
  if (needle.includes('FORMAT_3')) return false;
  return (
    needle.includes('CARGO_ARRIVAL_NOTICE_SEA') &&
    (needle.includes('RPM_REF_1172') ||
      needle === 'FG_CARGO_ARRIVAL_NOTICE_SEA' ||
      (needle.startsWith('FG_CARGO_ARRIVAL_NOTICE_SEA') &&
        !needle.includes('WITHOUT') &&
        !needle.includes('FORMAT')))
  );
}

export function isCargoArrivalNoticeSeaFormat3Code(code: string): boolean {
  const needle = code.trim().toUpperCase();
  if (!needle) return false;
  if (isFgCargoArrivalNoticeSea1172Code(needle)) return true;
  if (
    needle === CARGO_ARRIVAL_NOTICE_SEA_FORMAT3_CODE ||
    needle === FG_CARGO_ARRIVAL_NOTICE_SEA_FORMAT3_CODE
  ) {
    return true;
  }
  if (
    (needle === 'CARGO_ARRIVAL_NOTICE_SEA_FORMAT_3' ||
      needle.endsWith('_CARGO_ARRIVAL_NOTICE_SEA_FORMAT_3') ||
      (needle.includes('CARGO_ARRIVAL_NOTICE_SEA') &&
        needle.includes('FORMAT_3') &&
        !needle.includes('FORMAT_30') &&
        !needle.includes('FORMAT_31'))) &&
    !needle.includes('ARRIVAL_NOTICE_REPORT_FORMAT_')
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
          // Hard-wrap long tokens — avoid ellipsis truncation in body cells.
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
  if (v && d && !v.includes(d)) return `${v} / ${d}`;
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
      if (/^No\.?\s*of\s*Container/i.test(cells[0] || '')) return null;
      if (cells[0] === '1' && !cells[2] && cells.every((c, i) => i < 2 || !c)) return null;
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
    : data.entityBound
      ? ''
      : 'STC: VALVE MATERIALS FOR MACHINERY PARTS FREIGHT PREPAID ALL DESTINATION CHARGES ARE CONSIGNEE\'S ACCOUNT';

  if (data.entityBound && !goods && !data.containerNo && !data.pieces) return [];

  return [
    {
      container:
        safePdfText(data.containerNo || '', '') ||
        (data.entityBound ? '' : 'ABCU9877666'),
      type:
        safePdfText(data.containerType || '', '') ||
        (data.entityBound ? '' : "20' DC"),
      goods,
      pkgs: safePdfText(data.pieces || '', data.entityBound ? '' : '125'),
      volume: safePdfText(data.measurement || '', data.entityBound ? '' : '24.00'),
      netWeight: safePdfText(data.netWeight || '', data.entityBound ? '' : '17,000.00'),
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
      charge: 'OTHER CHARGES - PALLET REWORK',
      unit: 'PER SHIPMENT',
      qty: '1',
      currency: 'INR',
      exRate: '1.00000',
      amountQty: '225.00',
      currencyAmount: '225.00',
      taxable: '225.00',
      tax: 'GST18',
      taxAmount: '40.50',
      total: '265.50',
    },
  ];
}

function drawPlainFooter(
  page: PDFPage,
  font: PDFFont,
  bold: PDFFont,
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
  void bold;
}

/**
 * Dynamic Cargo Arrival Notice SEA Format-3 — navy title, Client|Consignee +
 * Notify1|Forwarder, goods + charges, multi-page terms, growing wrap cells.
 */
export async function generateCargoArrivalNoticeSeaFormat3Pdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isCargoArrivalNoticeSeaFormat3Code(code)) return null;

  const is1172 = isFgCargoArrivalNoticeSea1172Code(code);
  const layout =
    (is1172
      ? getArrivalNoticeFormatUiLayout(FG_CARGO_ARRIVAL_NOTICE_SEA_CODE) ||
        getArrivalNoticeFormatUiLayout(code)
      : null) ||
    getArrivalNoticeFormatUiLayout(CARGO_ARRIVAL_NOTICE_SEA_FORMAT3_CODE) ||
    getArrivalNoticeFormatUiLayout(code);
  const demo = layout?.demo;
  const demoGrid = demo?.fieldGrid as Array<{ k: string; v: string }> | undefined;

  let companyName = safePdfText(data.companyName || '', '');
  let companyAddress = safePdfText(data.companyAddress || '', '');
  let companyPhone = safePdfText(data.companyPhone || '', '');
  let companyEmail = safePdfText(data.companyEmail || '', '');
  let companyWeb = safePdfText(data.companyWeb || '', '');
  let logoUrl = options.logoUrl || data.logoUrl || '';
  let bankName = safePdfText(data.bankName || '', '');
  let bankAccountName = safePdfText(data.bankAccountName || '', '');
  let bankAccountNumber = safePdfText(data.bankAccountNumber || '', '');
  let bankSwift = safePdfText(data.bankSwift || '', '');
  let bankIban = safePdfText(data.bankIban || '', '');
  let bankAddress = safePdfText(data.bankAddress || '', '');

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

  const client =
    partyBlock(
      undefined,
      [
        safePdfText(demo?.billToName || '', '') || '4G LOGISTICS INDIA PVT LTD',
        safePdfText(demo?.billToAddress || '', '') ||
          '10 DBS CENTRE NUNGAMBAKKAM HIGH ROAD NUNGAMBAKKAM CHENNAI TAMIL NADU 600084 EMAIL: ram@example.com',
        'test',
      ].join('\n'),
      data.entityBound,
    ) ||
    partyBlock(
      [
        safePdfText(data.billToName || '', ''),
        safePdfText(data.billToAddress || '', ''),
        safePdfText(data.billToEmail || '', '')
          ? `EMAIL: ${safePdfText(data.billToEmail || '', '')}`
          : '',
      ].filter(Boolean),
      '',
      data.entityBound,
    );

  const shipper = partyBlock(
    data.shipperLines,
    (demo?.partyLeft?.lines || []).join('\n') ||
      [
        '4G LOGISTICS INDIA PVT LTD',
        '10 DBS CENTRE NUNGAMBAKKAM HIGH ROAD NUNGAMBAKKAM CHENNAI TAMILNADU 600084',
      ].join('\n'),
    data.entityBound,
  );

  const consignee = partyBlock(
    data.consigneeLines,
    [
      'AL NASER TRADING COMPANY LLC',
      '30 AL MAKTHOOM BUILDING NEAR MUBARAK CENTRE ROUND ABOUT AL NABHA SHARJAH UAE',
    ].join('\n'),
    data.entityBound,
  );

  const notify = partyBlock(
    data.notifyLines,
    [
      'AL NASER TRADING COMPANY LLC',
      '30 AL MAKTHOOM BUILDING NEAR MUBARAK CENTRE ROUND ABOUT AL NABHA SHARJAH UAE',
    ].join('\n'),
    data.entityBound,
  );

  const forwarder = partyBlock(
    (data as { forwarderLines?: string[] }).forwarderLines,
    '',
    data.entityBound,
  );

  const jobDate =
    safePdfText(data.invoiceDate || '', '') || (!data.entityBound ? '29-JAN-19' : '');
  const hblNo =
    pickField(data, demoGrid, [/HBL|HAWB/i], data.hblNo || data.hawbNo) ||
    (!data.entityBound ? 'PLMAAJEA00081' : '');
  const partyRows: Array<[[string, string], [string, string]]> = is1172
    ? [
        [
          ['Client', client],
          ['Shipper', shipper],
        ],
        [
          ['Consignee', consignee],
          ['Notify1', notify],
        ],
        [
          ['Forwarder', forwarder],
          ['', ''],
        ],
      ]
    : [
        [
          ['Client', client],
          ['Consignee', consignee],
        ],
        [
          ['Notify1', notify],
          ['Forwarder', forwarder],
        ],
      ];

  const metaRows: Array<[[string, string], [string, string]]> = [
    [
      [
        'Job No.',
        withDate(
          pickField(data, demoGrid, [/Job/i], data.jobNumber),
          jobDate,
        ) || (!data.entityBound ? 'CEXP190150 / 29-JAN-19' : ''),
      ],
      [
        'Shipment No.',
        pickField(
          data,
          demoGrid,
          [/Shipment/i],
          (data as { shipmentNo?: string }).shipmentNo,
        ) || (!data.entityBound ? 'B/EXP/19/0254 / 23-JAN-19' : ''),
      ],
    ],
    [
      [
        'MBL No.',
        withDate(
          pickField(data, demoGrid, [/MBL|MAWB/i], data.mawbNo),
          !data.entityBound ? '28-JAN-19' : '',
        ) || (!data.entityBound ? 'MBLCOPY87667888 / 28-JAN-19' : ''),
      ],
      [
        'HBL No.',
        withDate(hblNo, !data.entityBound ? '28-JAN-19' : '') ||
          (!data.entityBound ? 'PLMAAJEA00081 / 28-JAN-19' : ''),
      ],
    ],
    [
      [
        'Place of Receipt',
        pickField(data, demoGrid, [/Place of Receipt/i], data.placeOfReceipt),
      ],
      [
        'Port of Discharge',
        pickField(
          data,
          demoGrid,
          [/Port of Discharge|POD/i],
          data.pod || data.portOfDischarge,
        ) || (!data.entityBound ? 'JEBEL ALI, UNITED ARAB EMIRATES' : ''),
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
        ) || (!data.entityBound ? 'CHENNAI (EX MADRAS), INDIA' : ''),
      ],
      [
        'Place of Delivery',
        pickField(data, demoGrid, [/Place of Delivery/i], data.placeOfDelivery) ||
          (!data.entityBound ? 'JEBEL ALI, UNITED ARAB EMIRATES' : ''),
      ],
    ],
    [
      [
        'Port of Final Destination',
        pickField(data, demoGrid, [/Final Destination/i], data.pod) ||
          (!data.entityBound ? 'JEBEL ALI, UNITED ARAB EMIRATES' : ''),
      ],
      [
        'CFS/Destuffing Point',
        pickField(data, demoGrid, [/CFS|Destuffing/i], ''),
      ],
    ],
    [
      [
        'Service Type',
        pickField(data, demoGrid, [/Service Type|FCL|LCL/i], data.incoterm || data.loadType) ||
          (!data.entityBound ? 'FCL' : ''),
      ],
      [
        'ETD',
        pickField(data, demoGrid, [/^ETD$/i], data.etd) ||
          (!data.entityBound ? '29-JAN-19' : ''),
      ],
    ],
    [
      [
        'ETA',
        pickField(data, demoGrid, [/^ETA$/i], data.eta) ||
          (!data.entityBound ? '07-FEB-19' : ''),
      ],
      [
        'Carrier',
        pickField(data, demoGrid, [/Carrier/i], data.carrier) ||
          (!data.entityBound ? 'CMA CGM' : ''),
      ],
    ],
    [
      [
        'Vessel / Voyage',
        pickField(data, demoGrid, [/Vessel|Voyage/i], data.vesselFlight) ||
          (!data.entityBound ? 'CMA CGM / 9887' : ''),
      ],
      [
        'IGM No.',
        withDate(pickField(data, demoGrid, [/IGM/i], data.igmNo), '') ||
          (!data.entityBound ? '/' : ''),
      ],
    ],
    [
      [
        'Line / Subline No.',
        pickField(data, demoGrid, [/Line|Subline/i], data.voyageNo) ||
          (!data.entityBound ? '/' : ''),
      ],
      [
        'Freight',
        pickField(data, demoGrid, [/Freight|Prepaid/i], data.freightTermsNote) ||
          (!data.entityBound ? 'PREPAID' : ''),
      ],
    ],
  ];

  const pairedRows: Array<[[string, string], [string, string]]> = [
    ...partyRows,
    ...metaRows,
  ];

  const goodsRows = buildGoodsRows(data);
  const chargeRows = buildChargeRows(data);
  const grandTotal = chargeRows.reduce((s, r) => s + parseNum(r.total), 0);
  const taxTotal = chargeRows.reduce((s, r) => s + parseNum(r.taxAmount), 0);
  const remarks = safePdfText(data.remarks || '', '').trim();
  const amountWords = data.entityBound
    ? liveAmountWords(grandTotal, data.currencyCode)
    : safePdfText(demo?.words || '', '').trim() ||
    (grandTotal > 0 && !data.entityBound
      ? 'Rupee Two Hundred Sixty-Five and PAISA Fifty Only'
      : '');

  const containerType =
    safePdfText(data.containerType || '', '') ||
    goodsRows[0]?.type ||
    (!data.entityBound ? "20' DC" : '');
  const containerCount = String(Math.max(goodsRows.length, goodsRows.length ? 1 : 0) ||
    (data.entityBound ? 0 : 1));

  const orgLabel = companyName || 'the Company';
  const contactTel = companyPhone || '';
  const termsPage1: string[] = (demo?.termsLines as string[] | undefined)?.length
    ? (demo!.termsLines as string[])
    : [
        '********* AMOUNT WILL BE ACCEPTED IN CASH ONLY *********',
        'PLEASE CHECK WITH US FOR THE READINESS OF DELIVERY ORDER PRIOR TO COLLECTION OF SAME.',
        'Please present your original B/L duly endorsed (Except for Express Release)and collect the Line B/L - Delivery Order on payment of the following charges at the earliest to avoid Demurrage / Storage, between 8 AM to 1 PM and 2 PM to 4 PM (SUN TO THU) 8 AM to 1PM ON (SATURDAY).',
        'RAMADAN TIMING 8 AM TO 2.00 PM.',
        'WAREHOUSE DELIVERY TIMING FROM 6 AM TILL 12.00 PM ONLY during RAMADAN..',
        'FOR GENERAL CARGO, 5 DAYS FREE TIME FOR STORAGE FROM THE DATE OF VESSEL ARRIVAL.',
        '********** IF THE SHIPMENT IS NOT TAKEN WITHIN FIRST 5 FREE DAYS, STORAGE WILL BE CHARGED FROM VESSEL ARRIVAL DATE**********.',
        'NO FREE STORAGE PERIOD FOR IMCO/HAZ CARGO, CHEMICAL, MEDICINE, FOOD STUFF. (STORAGE WILL BE APPLICABLE FROM THE DAY OF VESSEL ARRIVAL).',
        'STORAGE CHARGES FOR IMCO CARGO WILL BE DOUBLE THAN OUR NORMAL TARIFF, SO REQUEST YOU TO CLEAR THE SHIPMENT UPON VESSEL ARRIVAL.',
        'Original BL / Express Release BL D/O will be released against Consignee / 3rd Party / Notify Party Original Authorization letter with duly stamped & signed Express release. D/O will be released against a letter on the CONSIGNEE/THIRD-PARTY letter head.',
        'While DO Collection VAT Certificate has to be provided.',
        '@@@@@ WE HAVE CLEARANCE AND DELIVERY FACILITY AT COMPETITIVE RATES @@@@@',
        'PLS INSERT CARGO HANDLER CODE # PR-00219 & AGENT CODE # AE-1053531, WHILE PROCESSING BILL OF ENTRY',
        contactTel
          ? `For further information contact IMPORT DEPT. on Tel: ${contactTel}.`
          : 'For further information contact IMPORT DEPT.',
        'We thank you for giving us an opportunity to serve you and look forward for your continued support.',
        'PERSON COLLECTING D/O MUST GIVE COPY OF I.D.',
        'Charges shown above may vary at the time of invocing. Shipment for which free delivery is applicable,',
        'Consignee has to surrender the original processed BOE and D/O at our Warehouse while collecting the cargo.',
        `"Suggest you to INSURE your shipments, In case of non-insured cargoes ${orgLabel} shall not be responsible for full damage, partial damage, pilferages or any other risks associated with the cargo's condition. We highly recommend that you take a comprehensive insurance policy to ensure safety of the cargo"`,
      ];

  const termsPage2: string[] = [
    'Valued Customer',
    `${orgLabel} is providing our customers EDO online via Dubai Trade Portal`,
    'Kindly follow below steps for EDO online via Dubai Trade Portal :',
    'a) Log on to www.dubaitrade.ae',
    'b) Search for Bill of Lading',
    'c) View and upload your payment proof',
    'd) Upload Authorization letter and submit to get your E-Delivery Order',
    'if Original B/l please subm b/l in counter and follow above steps.',
    'Payment can be through the Bank Transfer showing BL no in reference or Cheque Deposit slip Proof with BL no written on scanned file.',
    companyEmail
      ? `1)Send the mail to ${companyEmail}`
      : '1)Send the mail to our Import Documentation team',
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

  // Title — Format-3 navy band; rpm_ref_1172 plain bold + underline with HBL
  if (is1172) {
    const title = hblNo
      ? `CARGO ARRIVAL NOTICE / HBL NO. - ${hblNo}`
      : 'CARGO ARRIVAL NOTICE';
    const titleSize = 11;
    page.drawText(title, {
      x: MARGIN_X + (contentW - measure(bold, title, titleSize)) / 2,
      y: y - titleSize,
      size: titleSize,
      font: bold,
      color: INK,
    });
    y -= titleSize + 4;
    page.drawLine({
      start: { x: MARGIN_X, y },
      end: { x: MARGIN_X + contentW, y },
      thickness: 0.8,
      color: RULE,
    });
    y -= 8;
  } else {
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
  }

  const rowHeights = pairedRows.map(([left, rightField]) => {
    const leftN = Math.max(1, wrapText(font, left[1], META, valueW, 8).length);
    const rightN = Math.max(1, wrapText(font, rightField[1], META, valueW, 8).length);
    return META + 1 + Math.max(leftN, rightN) * (META + 1.2) + 2;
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
    target: PDFPage,
    headers: readonly string[],
    widths: number[],
    headerH: number,
    atY: number,
  ): number => {
    target.drawRectangle({
      x: MARGIN_X,
      y: atY - headerH,
      width: contentW,
      height: headerH,
      color: CYAN,
    });
    target.drawRectangle({
      x: MARGIN_X,
      y: atY - headerH,
      width: contentW,
      height: headerH,
      borderColor: RULE,
      borderWidth: 0.55,
    });
    let x = MARGIN_X;
    headers.forEach((label, i) => {
      const w = widths[i]!;
      if (i > 0) {
        target.drawLine({
          start: { x, y: atY - headerH },
          end: { x, y: atY },
          thickness: 0.35,
          color: RULE,
        });
      }
      const lines = wrapText(bold, label, HDR, w - PAD_X * 2, 3);
      lines.forEach((line, li) => {
        target.drawText(line, {
          x: x + PAD_X,
          y: atY - 7 - li * 7,
          size: HDR,
          font: bold,
          color: INK,
        });
      });
      x += w;
    });
    return atY - headerH;
  };

  const paintDataRow = (
    target: PDFPage,
    cells: string[],
    widths: number[],
    atY: number,
    opts: { alignRightFrom?: number; fontSize?: number } = {},
  ): number => {
    const size = opts.fontSize ?? BODY;
    const alignRightFrom = opts.alignRightFrom ?? 3;
    const cellLines = cells.map((cell, i) =>
      wrapText(font, cell, size, widths[i]! - PAD_X * 2, MAX_LINES),
    );
    const lineCount = Math.max(1, ...cellLines.map((l) => l.length || 1));
    const rowH = Math.max(PAD_Y * 2 + lineCount * LINE_H, 14);
    const bottom = atY - rowH;
    target.drawRectangle({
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
        target.drawLine({
          start: { x, y: bottom },
          end: { x, y: atY },
          thickness: 0.35,
          color: RULE,
        });
      }
      lines.forEach((line, li) => {
        const tw = measure(font, line, size);
        const tx =
          i >= alignRightFrom ? x + Math.max(PAD_X, w - PAD_X - tw) : x + PAD_X;
        target.drawText(line, {
          x: tx,
          y: atY - PAD_Y - size - li * LINE_H,
          size,
          font,
          color: INK,
        });
      });
      x += w;
    });
    return bottom;
  };

  y = paintHeaderRow(page, GOODS_HEADERS, goodsW, 16, y);
  for (const row of goodsRows) {
    y = paintDataRow(
      page,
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
      y,
      { alignRightFrom: 3 },
    );
  }
  y -= 6;

  // Mini container summary
  const contW = [95, 70];
  const contHeaderH = 12;
  const contBodyH = 12;
  page.drawRectangle({
    x: MARGIN_X,
    y: y - contHeaderH - contBodyH,
    width: contW[0]! + contW[1]!,
    height: contHeaderH + contBodyH,
    borderColor: RULE,
    borderWidth: 0.5,
  });
  page.drawLine({
    start: { x: MARGIN_X, y: y - contHeaderH },
    end: { x: MARGIN_X + contW[0]! + contW[1]!, y: y - contHeaderH },
    thickness: 0.4,
    color: RULE,
  });
  page.drawLine({
    start: { x: MARGIN_X + contW[0]!, y: y - contHeaderH - contBodyH },
    end: { x: MARGIN_X + contW[0]!, y },
    thickness: 0.4,
    color: RULE,
  });
  page.drawText('No. of Container', {
    x: MARGIN_X + 4,
    y: y - 9,
    size: HDR,
    font: bold,
    color: INK,
  });
  page.drawText('Type', {
    x: MARGIN_X + contW[0]! + 4,
    y: y - 9,
    size: HDR,
    font: bold,
    color: INK,
  });
  page.drawText(containerCount === '0' ? '' : containerCount, {
    x: MARGIN_X + 4,
    y: y - contHeaderH - 9,
    size: BODY,
    font,
    color: INK,
  });
  page.drawText(containerType, {
    x: MARGIN_X + contW[0]! + 4,
    y: y - contHeaderH - 9,
    size: BODY,
    font,
    color: INK,
  });
  y -= contHeaderH + contBodyH + 6;

  y = paintHeaderRow(page, CHARGE_HEADERS, chargeW, 18, y);
  for (const row of chargeRows) {
    y = paintDataRow(
      page,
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
      y,
      { alignRightFrom: 2, fontSize: 6.5 },
    );
  }
  if (chargeRows.length) {
    y = paintDataRow(
      page,
      ['', '', '', '', 'TOTAL', ':', '', '', '', '', formatMoney(grandTotal)],
      chargeW,
      y,
      { alignRightFrom: 4, fontSize: 7 },
    );
  }
  y -= 6;

  if (taxTotal > 0 || (!data.entityBound && chargeRows.length)) {
    const taxShow = taxTotal > 0 ? taxTotal : 40.5;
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
    page.drawText(formatMoney(taxShow), {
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
    page.drawText(formatMoney(taxShow), {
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
      const wordLines = wrapText(font, amountWords, BODY, contentW - 90, 3);
      wordLines.forEach((line, i) => {
        page.drawText(line, {
          x: MARGIN_X + 80,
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

  page.drawText('Remarks :', {
    x: MARGIN_X + LABEL_W - measure(bold, 'Remarks :', META),
    y,
    size: META,
    font: bold,
    color: INK,
  });
  if (remarks) {
    const remLines = wrapText(font, remarks, META, contentW - LABEL_W - 8, 3);
    remLines.forEach((line, i) => {
      page.drawText(line, {
        x: MARGIN_X + LABEL_W + 3,
        y: y - i * (META + 1.5),
        size: META,
        font,
        color: INK,
      });
    });
    y -= Math.max(1, remLines.length) * (META + 1.5) + 6;
  } else {
    y -= 12;
  }

  page.drawText('Terms & Conditions', {
    x: MARGIN_X,
    y,
    size: META,
    font: bold,
    color: INK,
  });
  y -= 12;

  const drawWrappedParas = (
    target: PDFPage,
    paras: string[],
    startY: number,
    floor: number,
  ): { y: number; remaining: string[] } => {
    let curY = startY;
    const remaining: string[] = [];
    let overflow = false;
    for (const para of paras) {
      if (overflow) {
        remaining.push(para);
        continue;
      }
      const lines = wrapText(font, para, 7, contentW, 20);
      if (!lines.length) {
        curY -= 4;
        continue;
      }
      if (curY - lines.length * 9 < floor) {
        remaining.push(para);
        overflow = true;
        continue;
      }
      for (const line of lines) {
        target.drawText(line, {
          x: MARGIN_X,
          y: curY,
          size: 7,
          font,
          color: MUTED,
        });
        curY -= 9;
      }
      curY -= 2;
    }
    return { y: curY, remaining };
  };

  const page1Terms = drawWrappedParas(page, termsPage1, y, PAGE_BOTTOM);
  const leftover = [...page1Terms.remaining, ...termsPage2];

  // Always emit page 2 for continuation / bank / footer (matches sample).
  const page2 = pdf.addPage([PAGE_W, PAGE_H]);
  page2.drawRectangle({
    x: BORDER_INSET,
    y: BORDER_INSET,
    width: PAGE_W - BORDER_INSET * 2,
    height: PAGE_H - BORDER_INSET * 2,
    borderColor: RULE,
    borderWidth: 1,
  });
  let y2 = PAGE_H - BORDER_INSET - 16;
  const page2Draw = drawWrappedParas(page2, leftover, y2, 200);
  y2 = page2Draw.y - 8;

  const bankLines: string[] = [
    bankAccountName || companyName
      ? `ACCOUNT NAME: ${(bankAccountName || companyName).toUpperCase()}`
      : '',
    bankName ? `BANK NAME - ${bankName.toUpperCase()}` : '',
    bankAccountNumber ? `A/C NO - ${bankAccountNumber}` : '',
    bankAddress ? `BRANCH - ${bankAddress.toUpperCase()}` : '',
    bankSwift ? `SWIFT CODE - ${bankSwift.toUpperCase()}` : '',
    bankIban ? `IBAN: ${bankIban.toUpperCase()}` : '',
  ].filter(Boolean);

  if (!data.entityBound && bankLines.length === 0) {
    // Catalog demo: placeholder structure without Fresa/Polestar identity.
    bankLines.push(
      `ACCOUNT NAME: ${(companyName || 'COMPANY').toUpperCase()}`,
      'BANK NAME - —',
      'A/C NO - —',
      'BRANCH - —',
      'SWIFT CODE - —',
      'IBAN: —',
    );
  }

  for (const line of bankLines) {
    page2.drawText(truncateToWidth(bold, line, 8, contentW), {
      x: MARGIN_X,
      y: y2,
      size: 8,
      font: bold,
      color: INK,
    });
    y2 -= 11;
  }
  y2 -= 6;
  page2.drawText(`For ${orgLabel}`, {
    x: MARGIN_X,
    y: y2,
    size: 8,
    font: bold,
    color: INK,
  });

  drawPlainFooter(page2, font, bold, printedBy, printedDate, contentW);

  const bytes = await pdf.save();
  return new Blob([bytes], { type: 'application/pdf' });
}
