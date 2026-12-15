import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { resolveCommercialPdfLogoUrl } from '../constants/reportBranding.constants';
import { getArrivalNoticeFormatUiLayout } from '../data/arrivalNoticeFormatUiLayouts';
import { resolveReportOrgChrome } from './resolveReportOrgChrome';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const FG_CARGO_ARRIVAL_NOTICE_CODE = 'FG_CARGO_ARRIVAL_NOTICE';
export const FG_CARGO_ARRIVAL_NOTICE_RPM_REF_233_CODE =
  'FG_CARGO_ARRIVAL_NOTICE_RPM_REF_233';

/** Portrait A4 matching fg_cargo_arrival_notice_rpm_ref_233. */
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
const MAX_LINES = 16;
const LOGO_MAX_H = 40;
const LOGO_MAX_W = 95;
const TITLE_SIZE = 14;
const PAGE_BOTTOM = 28;

const GOODS_HEADERS = [
  'Container No.',
  'Type',
  'Actual Seal',
  'Commodity Desc',
  'No. of Pcs',
  'No. of Pallets',
  'G.Weight',
  'Volume',
] as const;
const GOODS_SHARES = [0.13, 0.08, 0.11, 0.28, 0.09, 0.1, 0.11, 0.1] as const;

const CHARGE_HEADERS = [
  'Charge Description',
  'Qty',
  'Currency',
  'Ex.Rate',
  'Amount/Qty',
  'FCY Amount',
  'Taxable Amount',
  'Tax',
  'Tax Amount',
  'Local Amount',
] as const;
const CHARGE_SHARES = [0.2, 0.05, 0.08, 0.08, 0.1, 0.1, 0.11, 0.07, 0.1, 0.11] as const;

export function isFgCargoArrivalNoticeCode(code: string): boolean {
  const needle = code.trim().toUpperCase();
  if (!needle) return false;
  if (needle === FG_CARGO_ARRIVAL_NOTICE_CODE) return true;
  if (needle === FG_CARGO_ARRIVAL_NOTICE_RPM_REF_233_CODE) return true;
  if (needle.includes('SEA')) return false;
  if (needle.includes('FORMAT')) return false;
  if (needle.includes('WITHOUT')) return false;
  return (
    needle === 'FG_CARGO_ARRIVAL_NOTICE' ||
    (needle.startsWith('FG_CARGO_ARRIVAL_NOTICE') && needle.includes('RPM_REF_233'))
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
  seal: string;
  commodity: string;
  pcs: string;
  pallets: string;
  gWeight: string;
  volume: string;
};

type ChargeRow = {
  description: string;
  qty: string;
  currency: string;
  exRate: string;
  amountQty: string;
  fcy: string;
  taxable: string;
  tax: string;
  taxAmount: string;
  local: string;
};

function buildGoodsRows(data: InvoiceFormatPdfData): GoodsRow[] {
  const fromTable = (data.tableRows || [])
    .map((row) => {
      const cells = row.map((c) => safePdfText(c || '', '').trim());
      if (!cells.some(Boolean)) return null;
      return {
        container: cells[0] || '',
        type: cells[1] || '',
        seal: cells[2] || '',
        commodity: cells[3] || '',
        pcs: cells[4] || '',
        pallets: cells[5] || '',
        gWeight: cells[6] || '',
        volume: cells[7] || '',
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
      : "STC: VALVE MATERIALS FOR MACHINERY PARTS FREIGHT PREPAID ALL DESTINATION CHARGES ARE CONSIGNEE'S ACCOUNT";

  if (data.entityBound && !goods && !data.containerNo && !data.pieces) return [];

  return [
    {
      container: safePdfText(data.containerNo || '', data.entityBound ? '' : 'ABCU9877666'),
      type: safePdfText(data.containerType || '', data.entityBound ? '' : "20' DC"),
      seal: safePdfText(data.sealNo || '', data.entityBound ? '' : 'SL345566'),
      commodity: goods,
      pcs: safePdfText(data.pieces || '', data.entityBound ? '' : '125'),
      pallets: '',
      gWeight: safePdfText(data.grossWeight || '', data.entityBound ? '' : '18,000.000'),
      volume: safePdfText(data.measurement || '', data.entityBound ? '' : '24.000'),
    },
  ];
}

function buildChargeRows(data: InvoiceFormatPdfData): ChargeRow[] {
  const currency = safePdfText(data.currencyCode || 'INR', 'INR');
  const fromLines = (data.lines || [])
    .map((line) => {
      const description = safePdfText(line.description || '', '').trim();
      const amount = safePdfText(line.amount || '', '').trim();
      if (!description && !amount) return null;
      const taxAmt = safePdfText(line.taxAmount || '', '').trim();
      const totalN = parseNum(amount) + parseNum(taxAmt);
      return {
        description: description || '—',
        qty: safePdfText(line.qty || '1', '1'),
        currency,
        exRate: '1.00000',
        amountQty: amount || '0.00',
        fcy: amount || '0.00',
        taxable: amount || '0.00',
        tax: taxAmt ? 'GST18' : '',
        taxAmount: taxAmt || '',
        local: formatMoney(totalN || parseNum(amount)),
      } satisfies ChargeRow;
    })
    .filter((r): r is ChargeRow => Boolean(r));
  if (fromLines.length) return fromLines;
  if (data.entityBound) return [];
  return [
    {
      description: 'OTHER CHARGES - PALLET REWORK',
      qty: '1',
      currency: 'INR',
      exRate: '1.00000',
      amountQty: '225.00',
      fcy: '225.00',
      taxable: '225.00',
      tax: 'GST18',
      taxAmount: '40.50',
      local: '265.50',
    },
  ];
}

function drawTableGrid(
  page: PDFPage,
  x: number,
  top: number,
  width: number,
  heights: number[],
  colWidths: number[],
) {
  const totalH = heights.reduce((a, b) => a + b, 0);
  const bottom = top - totalH;
  page.drawRectangle({
    x,
    y: bottom,
    width,
    height: totalH,
    borderColor: RULE,
    borderWidth: 0.7,
  });
  let cy = top;
  for (let r = 0; r < heights.length - 1; r++) {
    cy -= heights[r]!;
    page.drawLine({
      start: { x, y: cy },
      end: { x: x + width, y: cy },
      thickness: 0.45,
      color: RULE,
    });
  }
  let cx = x;
  for (let c = 0; c < colWidths.length - 1; c++) {
    cx += colWidths[c]!;
    page.drawLine({
      start: { x: cx, y: top },
      end: { x: cx, y: bottom },
      thickness: 0.45,
      color: RULE,
    });
  }
}

/**
 * Dynamic FG Cargo Arrival Notice (rpm_ref_233) — ARRIVAL NOTICE title,
 * left parties + right meta, 8-col goods + 10-col charges, growing wrap cells.
 */
export async function generateFgCargoArrivalNoticePdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isFgCargoArrivalNoticeCode(code)) return null;

  const layout =
    getArrivalNoticeFormatUiLayout(FG_CARGO_ARRIVAL_NOTICE_CODE) ||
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

  const shipper = partyBlock(
    data.shipperLines,
    [
      '4G LOGISTICS INDIA PVT LTD',
      '10 DBS CENTRE NUNGAMBAKKAM HIGH ROAD NUNGAMBAKKAM CHENNAI',
      'TAMILNADU 600084 INDIA',
    ].join('\n'),
    data.entityBound,
  );
  const consignee = partyBlock(
    data.consigneeLines,
    [
      'AL NASER TRADING COMPANY LLC',
      '30 AL MAKTHOOM BUILDING NEAR MUBARAK CENTRE ROUND ABOUT AL NABHA',
      'SHARJAH SHARJAH UAE',
    ].join('\n'),
    data.entityBound,
  );
  const notify = partyBlock(
    data.notifyLines,
    [
      'AL NASER TRADING COMPANY LLC',
      '30 AL MAKTHOOM BUILDING NEAR MUBARAK CENTRE ROUND ABOUT AL NABHA',
      'SHARJAH SHARJAH UAE',
    ].join('\n'),
    data.entityBound,
  );

  const etd =
    pickField(data, demoGrid, [/^ETD$/i], data.etd) ||
    (!data.entityBound ? '29-JAN-19' : '');
  const eta =
    pickField(data, demoGrid, [/^ETA$/i], data.eta) ||
    (!data.entityBound ? '07-FEB-19' : '');
  const etdEta = [etd, eta].filter(Boolean).join('/ ') || (!data.entityBound ? '29-JAN-19/ 07-FEB-19' : '');

  const rightMeta: Array<[string, string]> = [
    [
      'MBL No.',
      withDate(
        pickField(data, demoGrid, [/MBL|MAWB/i], data.mawbNo),
        !data.entityBound ? '28-JAN-19' : '',
      ) || (!data.entityBound ? 'MBLCOPY87667888 / 28-JAN-19' : ''),
    ],
    [
      'HBL No.',
      withDate(
        pickField(data, demoGrid, [/HBL|HAWB/i], data.hblNo || data.hawbNo),
        !data.entityBound ? '28-JAN-19' : '',
      ) || (!data.entityBound ? 'PLMAAJEA00081 / 28-JAN-19' : ''),
    ],
    ['ETD / ETA', etdEta],
    [
      'Vessel / Voyage No.',
      pickField(data, demoGrid, [/Vessel|Voyage/i], data.vesselFlight) ||
        (!data.entityBound ? 'EVERGREEN MARINE / 9887' : ''),
    ],
    [
      'Port of Loading',
      pickField(data, demoGrid, [/Port of Loading|POL/i], data.pol || data.portOfLoading) ||
        (!data.entityBound ? 'CHENNAI (EX MADRAS), INDIA' : ''),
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
    [
      'Final Destination',
      pickField(data, demoGrid, [/Final Destination/i], data.pod) ||
        (!data.entityBound ? 'JEBEL ALI, UNITED ARAB EMIRATES' : ''),
    ],
    [
      'Gross Weight',
      (() => {
        const w =
          pickField(data, demoGrid, [/Gross Weight/i], data.grossWeight) ||
          (!data.entityBound ? '18,000.00' : '');
        return w && !/kgs/i.test(w) ? `${w}    KGS` : w;
      })(),
    ],
    [
      'Measurement',
      (() => {
        const m =
          pickField(data, demoGrid, [/Measurement/i], data.measurement) ||
          (!data.entityBound ? '24.000' : '');
        return m && !/cbm/i.test(m) ? `${m}       CBM` : m;
      })(),
    ],
    [
      'No. of Pcs',
      pickField(data, demoGrid, [/No\. of Pcs|Pieces/i], data.pieces) ||
        (!data.entityBound ? '125' : ''),
    ],
    [
      'Freight',
      pickField(data, demoGrid, [/Freight/i], data.freightTermsNote) ||
        (!data.entityBound ? 'PREPAID' : ''),
    ],
    [
      'BL Status',
      pickField(data, demoGrid, [/BL Status/i], '') || (!data.entityBound ? 'DRAFT' : ''),
    ],
    [
      'Shipment No.',
      withDate(
        pickField(
          data,
          demoGrid,
          [/Shipment/i],
          (data as { shipmentNo?: string }).shipmentNo,
        ),
        !data.entityBound ? '23-JAN-19' : '',
      ) || (!data.entityBound ? 'B/EXP/19/0254 / 23-JAN-19' : ''),
    ],
    ['Goods Available At', pickField(data, demoGrid, [/Goods Available/i], '')],
  ];

  const goodsRows = buildGoodsRows(data);
  const chargeRows = buildChargeRows(data);
  const taxTotal = chargeRows.reduce((s, r) => s + parseNum(r.taxAmount), 0);
  const grandTotal = chargeRows.reduce((s, r) => s + parseNum(r.local), 0);
  const amountWords =
    safePdfText(demo?.words || '', '').trim() ||
    (grandTotal > 0 && !data.entityBound
      ? 'Rupee Two Hundred Sixty-Five and PAISA Fifty Only'
      : '');

  const attention = data.entityBound
    ? ''
    : safePdfText(demo?.letterBody || demo?.docSubtitle || '', '').trim() ||
      'Attention: Ocean Import - Shipping Dept.\nPlease come before 12:30pm or after 2:00pm';

  const remarks = safePdfText(data.remarks || '', '').trim();
  const orgLabel = companyName || 'the Company';
  const demoTerms = !data.entityBound
    ? ((demo?.termsLines as string[] | undefined) || [])
    : [];
  const terms: string[] = demoTerms.length
    ? demoTerms
    : data.entityBound
      ? []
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
          companyPhone
            ? `For further information contact IMPORT DEPT. on Tel: ${companyPhone}.`
            : 'For further information contact IMPORT DEPT.',
          'We thank you for giving us an opportunity to serve you and look forward for your continued support.',
          'PERSON COLLECTING D/O MUST GIVE COPY OF I.D.',
          `"Suggest you to INSURE your shipments, In case of non-insured cargoes ${orgLabel} shall not be responsible for full damage, partial damage, pilferages or any other risks associated with the cargo's condition."`,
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
  const leftW = contentW * 0.48;
  const rightX = MARGIN_X + contentW * 0.5;
  const rightW = contentW * 0.5;
  const metaLabelW = 108;
  const metaValueW = rightW - metaLabelW - 8;
  const goodsW = GOODS_SHARES.map((s) => contentW * s);
  const chargeW = CHARGE_SHARES.map((s) => contentW * s);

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
  y = Math.min(y - (logo.image ? logoDrawH : 0), ry) - 8;

  // Cyan title band — ARRIVAL NOTICE
  const titleH = 22;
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
    borderWidth: 0.55,
  });
  const title = 'ARRIVAL NOTICE';
  page.drawText(title, {
    x: MARGIN_X + (contentW - measure(bold, title, TITLE_SIZE)) / 2,
    y: y - titleH + (titleH - TITLE_SIZE) / 2,
    size: TITLE_SIZE,
    font: bold,
    color: INK,
  });
  y -= titleH + 6;

  if (attention) {
    for (const line of wrapText(font, attention, 8, contentW, 3)) {
      page.drawText(line, {
        x: MARGIN_X,
        y,
        size: 8,
        font,
        color: INK,
      });
      y -= 10;
    }
    y -= 4;
  }

  // Left parties + right meta (growing)
  const parties: Array<[string, string]> = [
    ['Shipper', shipper],
    ['Consignee', consignee],
    ['Notify 1', notify],
  ];
  const partyHeights = parties.map(([, body]) => {
    const lines = Math.max(1, wrapText(font, body, META, leftW - 4, 8).length);
    return 12 + lines * (META + 1.5) + 6;
  });
  const metaHeights = rightMeta.map(([, value]) => {
    const lines = Math.max(1, wrapText(font, value, META, metaValueW, 4).length);
    return lines * (META + 1.5) + 2;
  });
  const leftH = partyHeights.reduce((a, b) => a + b, 0);
  const rightH = metaHeights.reduce((a, b) => a + b, 0);
  const blockH = Math.max(leftH, rightH) + 4;

  let ly = y;
  parties.forEach(([label, body], i) => {
    page.drawText(label, {
      x: MARGIN_X,
      y: ly,
      size: META,
      font: bold,
      color: INK,
    });
    const lines = wrapText(font, body, META, leftW - 4, 8);
    lines.forEach((line, li) => {
      page.drawText(line, {
        x: MARGIN_X,
        y: ly - 11 - li * (META + 1.5),
        size: META,
        font,
        color: INK,
      });
    });
    ly -= partyHeights[i]!;
  });

  let my = y;
  rightMeta.forEach(([label, value], i) => {
    const labelText = `${label} :`;
    page.drawText(labelText, {
      x: rightX,
      y: my,
      size: META,
      font: bold,
      color: INK,
    });
    const lines = wrapText(font, value, META, metaValueW, 4);
    lines.forEach((line, li) => {
      page.drawText(line, {
        x: rightX + metaLabelW,
        y: my - li * (META + 1.5),
        size: META,
        font,
        color: INK,
      });
    });
    my -= metaHeights[i]!;
  });
  y -= blockH + 6;

  const paintHeaderRow = (headers: readonly string[], widths: number[], headerH: number) => {
    page.drawRectangle({
      x: MARGIN_X,
      y: y - headerH,
      width: contentW,
      height: headerH,
      color: CYAN,
    });
    let x = MARGIN_X;
    headers.forEach((label, i) => {
      const w = widths[i]!;
      const lines = wrapText(bold, label, HDR, w - PAD_X * 2, 3);
      lines.forEach((line, li) => {
        page.drawText(line, {
          x: x + PAD_X,
          y: y - 8 - li * 7,
          size: HDR,
          font: bold,
          color: INK,
        });
      });
      x += w;
    });
  };

  // Goods table
  const goodsHeaderH = 20;
  paintHeaderRow(GOODS_HEADERS, goodsW, goodsHeaderH);
  const goodsRowHeights: number[] = [goodsHeaderH];
  const goodsCells: string[][] = [];
  for (const row of goodsRows) {
    const cells = [
      row.container,
      row.type,
      row.seal,
      row.commodity,
      row.pcs,
      row.pallets,
      row.gWeight,
      row.volume,
    ];
    const wrapped = cells.map((cell, i) =>
      wrapText(font, cell, BODY, goodsW[i]! - PAD_X * 2, 8),
    );
    goodsCells.push(cells);
    goodsRowHeights.push(
      PAD_Y * 2 + Math.max(1, ...wrapped.map((l) => l.length || 1)) * (BODY + 1.5),
    );
  }
  if (goodsRows.length === 0) {
    goodsCells.push(['', '', '', '', '', '', '', '']);
    goodsRowHeights.push(16);
  }
  // TOTAL row
  const totalPcs = goodsRows.reduce((s, r) => s + parseNum(r.pcs), 0);
  const totalGw = goodsRows.reduce((s, r) => s + parseNum(r.gWeight), 0);
  const totalVol = goodsRows.reduce((s, r) => s + parseNum(r.volume), 0);
  goodsCells.push([
    '',
    '',
    '',
    'Total :',
    totalPcs ? String(totalPcs) : !data.entityBound ? '125' : '',
    '',
    totalGw
      ? totalGw.toLocaleString('en-US', { minimumFractionDigits: 3 })
      : !data.entityBound
        ? '18,000.000'
        : '',
    totalVol
      ? totalVol.toLocaleString('en-US', { minimumFractionDigits: 3 })
      : !data.entityBound
        ? '24.000'
        : '',
  ]);
  goodsRowHeights.push(14);

  {
    let cy = y - goodsHeaderH;
    goodsCells.forEach((cells, ri) => {
      const rh = goodsRowHeights[ri + 1]!;
      const isTotal = ri === goodsCells.length - 1;
      cells.forEach((cell, i) => {
        if (!cell) return;
        const f = isTotal || i === 3 ? bold : font;
        const lines = wrapText(f, cell, BODY, goodsW[i]! - PAD_X * 2, 8);
        const colX = MARGIN_X + goodsW.slice(0, i).reduce((a, b) => a + b, 0);
        lines.forEach((line, li) => {
          const tw = measure(f, line, BODY);
          const rightish = i >= 4;
          page.drawText(line, {
            x: rightish ? colX + goodsW[i]! - PAD_X - tw : colX + PAD_X,
            y: cy - PAD_Y - BODY - li * (BODY + 1.5),
            size: BODY,
            font: f,
            color: INK,
          });
        });
      });
      cy -= rh;
    });
    drawTableGrid(page, MARGIN_X, y, contentW, goodsRowHeights, goodsW);
    y -= goodsRowHeights.reduce((a, b) => a + b, 0) + 10;
  }

  // Charges table
  const chargeHeaderH = 18;
  paintHeaderRow(CHARGE_HEADERS, chargeW, chargeHeaderH);
  const chargeRowHeights: number[] = [chargeHeaderH];
  const chargeCells: string[][] = [];
  for (const row of chargeRows) {
    const cells = [
      row.description,
      row.qty,
      row.currency,
      row.exRate,
      row.amountQty,
      row.fcy,
      row.taxable,
      row.tax,
      row.taxAmount,
      row.local,
    ];
    const wrapped = cells.map((cell, i) =>
      wrapText(font, cell, BODY, chargeW[i]! - PAD_X * 2, 5),
    );
    chargeCells.push(cells);
    chargeRowHeights.push(
      PAD_Y * 2 + Math.max(1, ...wrapped.map((l) => l.length || 1)) * (BODY + 1.2),
    );
  }
  if (chargeRows.length === 0) {
    chargeCells.push(['', '', '', '', '', '', '', '', '', '']);
    chargeRowHeights.push(14);
  }

  {
    let cy = y - chargeHeaderH;
    chargeCells.forEach((cells, ri) => {
      const rh = chargeRowHeights[ri + 1]!;
      cells.forEach((cell, i) => {
        if (!cell) return;
        const lines = wrapText(font, cell, BODY, chargeW[i]! - PAD_X * 2, 5);
        const colX = MARGIN_X + chargeW.slice(0, i).reduce((a, b) => a + b, 0);
        lines.forEach((line, li) => {
          const tw = measure(font, line, BODY);
          const rightish = i >= 1;
          page.drawText(line, {
            x: rightish ? colX + chargeW[i]! - PAD_X - tw : colX + PAD_X,
            y: cy - PAD_Y - BODY - li * (BODY + 1.2),
            size: BODY,
            font,
            color: INK,
          });
        });
      });
      cy -= rh;
    });
    drawTableGrid(page, MARGIN_X, y, contentW, chargeRowHeights, chargeW);
    y -= chargeRowHeights.reduce((a, b) => a + b, 0) + 8;
  }

  // Tax / total summary (right)
  const taxText = taxTotal > 0 ? formatMoney(taxTotal) : !data.entityBound ? '40.50' : '';
  const totalText =
    grandTotal > 0 ? formatMoney(grandTotal) : !data.entityBound ? '265.50' : '';
  if (taxText) {
    page.drawText('Tax', {
      x: MARGIN_X + contentW * 0.62,
      y,
      size: META,
      font: bold,
      color: INK,
    });
    page.drawText('Amount', {
      x: MARGIN_X + contentW * 0.78,
      y,
      size: META,
      font: bold,
      color: INK,
    });
    y -= 11;
    page.drawText('GST18', {
      x: MARGIN_X + contentW * 0.62,
      y,
      size: BODY,
      font,
      color: INK,
    });
    page.drawText(taxText, {
      x: PAGE_W - MARGIN_X - measure(font, taxText, BODY),
      y,
      size: BODY,
      font,
      color: INK,
    });
    y -= 11;
    page.drawText('Tax Total:', {
      x: MARGIN_X + contentW * 0.62,
      y,
      size: BODY,
      font: bold,
      color: INK,
    });
    page.drawText(taxText, {
      x: PAGE_W - MARGIN_X - measure(bold, taxText, BODY),
      y,
      size: BODY,
      font: bold,
      color: INK,
    });
    y -= 14;
  }
  if (amountWords || totalText) {
    if (amountWords) {
      const lines = wrapText(font, amountWords, META, contentW * 0.7, 2);
      lines.forEach((line, i) => {
        page.drawText(line, {
          x: MARGIN_X,
          y: y - i * 10,
          size: META,
          font,
          color: INK,
        });
      });
    }
    if (totalText) {
      page.drawText(totalText, {
        x: PAGE_W - MARGIN_X - measure(bold, totalText, META),
        y,
        size: META,
        font: bold,
        color: INK,
      });
    }
    y -= 16;
  }

  page.drawText('Remarks :', {
    x: MARGIN_X,
    y,
    size: META,
    font: bold,
    color: INK,
  });
  y -= 12;
  if (remarks) {
    for (const line of wrapText(font, remarks, BODY, contentW, 4)) {
      page.drawText(line, {
        x: MARGIN_X,
        y,
        size: BODY,
        font,
        color: INK,
      });
      y -= 9;
    }
    y -= 4;
  }

  // Terms — grow / paginate lightly
  for (const term of terms) {
    if (y < PAGE_BOTTOM + 40) break;
    const lines = wrapText(font, term, BODY, contentW, 6);
    for (const line of lines) {
      if (y < PAGE_BOTTOM + 24) break;
      page.drawText(line, {
        x: MARGIN_X,
        y,
        size: BODY,
        font,
        color: INK,
      });
      y -= 9;
    }
    y -= 3;
  }

  // Footer
  const footerY = BORDER_INSET + 8;
  const left = `Printed By : ${printedBy || '—'}`;
  const mid = `Printed Date : ${printedDate}`;
  const powered = 'Powered by KingFisher Wings';
  page.drawText(truncateToWidth(font, left, 7, contentW * 0.32), {
    x: MARGIN_X,
    y: footerY,
    size: 7,
    font,
    color: INK,
  });
  page.drawText(truncateToWidth(font, mid, 7, contentW * 0.36), {
    x: MARGIN_X + (contentW - measure(font, mid, 7)) / 2,
    y: footerY,
    size: 7,
    font,
    color: INK,
  });
  page.drawText(truncateToWidth(font, powered, 7, contentW * 0.32), {
    x: PAGE_W - MARGIN_X - measure(font, powered, 7),
    y: footerY,
    size: 7,
    font,
    color: INK,
  });

  const bytes = await pdf.save();
  return new Blob([bytes], { type: 'application/pdf' });
}
