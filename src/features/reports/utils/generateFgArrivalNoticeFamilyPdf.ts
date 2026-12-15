import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import { resolveCommercialPdfLogoUrl } from '../constants/reportBranding.constants';
import { getArrivalNoticeFormatUiLayout } from '../data/arrivalNoticeFormatUiLayouts';
import { resolveReportOrgChrome } from './resolveReportOrgChrome';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

export const FG_ARRIVAL_NOTICE_CODE = 'FG_ARRIVAL_NOTICE';
export const FG_ARRIVAL_NOTICE_RPM_REF_399_CODE = 'FG_ARRIVAL_NOTICE_RPM_REF_399';
export const FG_ARRIVAL_NOTICE_FORMAT_2_CODE = 'FG_ARRIVAL_NOTICE_FORMAT_2';
export const FG_ARRIVAL_NOTICE_FORMAT2_RPM_REF_593_CODE =
  'FG_ARRIVAL_NOTICE_FORMAT2_RPM_REF_593';
export const FG_ARRIVAL_NOTICE_FORMAT_3_CODE = 'FG_ARRIVAL_NOTICE_FORMAT_3';
export const FG_ARRIVAL_NOTICE_FORMAT3_RPM_REF_893_CODE =
  'FG_ARRIVAL_NOTICE_FORMAT3_RPM_REF_893';
export const FG_ARRIVAL_NOTICE_WITHOUT_CHARGES_CODE = 'FG_ARRIVAL_NOTICE_WITHOUT_CHARGES';
export const FG_ARRIVALNOTICE_WITHOUT_CHG_RPM_REF_633_CODE =
  'FG_ARRIVALNOTICE_WITHOUT_CHG_RPM_REF_633';

type FgArrivalVariant = 'freightBill' | 'invoice' | 'format3';

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN_X = 28;
const NAVY = rgb(15 / 255, 77 / 255, 150 / 255);
const CYAN = rgb(154 / 255, 215 / 255, 255 / 255);
const INK = rgb(0.08, 0.08, 0.08);
const MUTED = rgb(0.28, 0.28, 0.28);
const RULE = rgb(0.12, 0.12, 0.12);
const ELLIPSIS = '...';
const BODY = 7;
const META = 7.5;
const HDR = 6;
const LINE_H = 9;
const PAD_X = 2;
const PAD_Y = 3;
const MAX_LINES = 12;
const LOGO_MAX_H = 42;
const LOGO_MAX_W = 100;
const TITLE_SIZE = 12;
const PAGE_BOTTOM = 32;
const FOOTER_H = 18;

const GOODS_HEADERS = [
  'Container No.',
  'Type',
  'Actual Seal',
  'Commodity Desc',
  'No. of Pcs',
  'G.Weight',
  'Volume',
] as const;
const GOODS_SHARES = [0.14, 0.09, 0.12, 0.3, 0.1, 0.13, 0.12] as const;

export function resolveFgArrivalNoticeVariant(code: string): FgArrivalVariant | null {
  const needle = code.trim().toUpperCase();
  if (!needle) return null;
  // Do not steal cargo / SEA / CRO Format-1 faces.
  if (needle.includes('CARGO_ARRIVAL')) return null;
  if (needle.includes('SEA')) return null;

  if (
    needle === FG_ARRIVAL_NOTICE_WITHOUT_CHARGES_CODE ||
    needle === FG_ARRIVALNOTICE_WITHOUT_CHG_RPM_REF_633_CODE ||
    needle.includes('WITHOUT_CHG') ||
    needle.includes('WITHOUT_CHARGES')
  ) {
    if (needle.startsWith('FG_ARRIVAL')) return 'invoice';
    return null;
  }

  if (
    needle === FG_ARRIVAL_NOTICE_FORMAT_3_CODE ||
    needle === FG_ARRIVAL_NOTICE_FORMAT3_RPM_REF_893_CODE ||
    (needle.startsWith('FG_ARRIVAL_NOTICE_FORMAT') && needle.includes('893')) ||
    needle === 'FG_ARRIVAL_NOTICE_FORMAT3'
  ) {
    return 'format3';
  }

  if (
    needle === FG_ARRIVAL_NOTICE_FORMAT_2_CODE ||
    needle === FG_ARRIVAL_NOTICE_FORMAT2_RPM_REF_593_CODE ||
    (needle.startsWith('FG_ARRIVAL_NOTICE_FORMAT') && needle.includes('593')) ||
    needle === 'FG_ARRIVAL_NOTICE_FORMAT2'
  ) {
    return 'invoice';
  }

  if (
    needle === FG_ARRIVAL_NOTICE_CODE ||
    needle === FG_ARRIVAL_NOTICE_RPM_REF_399_CODE ||
    (needle.startsWith('FG_ARRIVAL_NOTICE') && needle.includes('399'))
  ) {
    // Bare FG_ARRIVAL_NOTICE only (not Format-*)
    if (needle.includes('FORMAT')) return null;
    return 'freightBill';
  }

  return null;
}

export function isFgArrivalNoticeFamilyCode(code: string): boolean {
  return resolveFgArrivalNoticeVariant(code) !== null;
}

function layoutSourceCode(variant: FgArrivalVariant, omitCharges: boolean): string {
  if (omitCharges) return FG_ARRIVAL_NOTICE_WITHOUT_CHARGES_CODE;
  if (variant === 'format3') return FG_ARRIVAL_NOTICE_FORMAT_3_CODE;
  if (variant === 'invoice') return FG_ARRIVAL_NOTICE_FORMAT_2_CODE;
  return FG_ARRIVAL_NOTICE_CODE;
}

function docTitle(variant: FgArrivalVariant): string {
  if (variant === 'format3') return 'ARRIVAL NOTICE';
  if (variant === 'invoice') return 'ARRIVAL NOTICE & INVOICE';
  return 'ARRIVAL NOTICE / FREIGHT BILL';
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
 * FG Arrival Notice family (base / Format-2 / Format-3 / Without Charges + RPM
 * pins). Org letterhead + growing wrap cells + KingFisher footer.
 */
export async function generateFgArrivalNoticeFamilyPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  const variant = resolveFgArrivalNoticeVariant(code);
  if (!variant) return null;

  const needle = code.trim().toUpperCase();
  const omitCharges =
    needle.includes('WITHOUT') ||
    needle === FG_ARRIVALNOTICE_WITHOUT_CHG_RPM_REF_633_CODE;

  const layout =
    getArrivalNoticeFormatUiLayout(layoutSourceCode(variant, omitCharges)) ||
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
      '10 DBS CENTRE NUNGAMBAKKAM HIGH ROAD NUNGAMBAKKAM',
      'CHENNAI TAMILNADU 600084 INDIA',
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

  const hbl =
    pickField(data, demoGrid, [/House B\/L|HBL/i], data.hblNo || data.hawbNo) ||
    (!data.entityBound ? 'PLMAAJEA00081' : '');
  const mbl =
    pickField(data, demoGrid, [/Master B\/L|MBL|Carrier BL/i], data.mawbNo) ||
    (!data.entityBound ? 'MBLCOPY87667888' : '');
  const fileNo =
    pickField(
      data,
      demoGrid,
      [/File No|Invoice No|Filing|Import File/i],
      data.invoiceNo || data.shipmentNumber,
    ) || (!data.entityBound ? 'CEXP190150' : '');
  const carrier =
    pickField(
      data,
      demoGrid,
      [/^Carrier$/i],
      data.carrier || (data as { carrierName?: string }).carrierName,
    ) || (!data.entityBound ? 'CMA CGM' : '');
  const vessel =
    pickField(data, demoGrid, [/Vessel/i], data.vesselFlight) ||
    (!data.entityBound ? 'EVERGREEN MARINE / 9887' : '');
  const pol =
    pickField(data, demoGrid, [/Port of Loading|POL/i], data.pol || data.portOfLoading) ||
    (!data.entityBound ? 'CHENNAI (EX MADRAS), INDIA' : '');
  const pod =
    pickField(data, demoGrid, [/Port of Discharge|POD/i], data.pod || data.portOfDischarge) ||
    (!data.entityBound ? 'JEBEL ALI, UNITED ARAB EMIRATES' : '');
  const etd =
    pickField(data, demoGrid, [/^ETD/i], data.etd) || (!data.entityBound ? '29-JAN-19' : '');
  const eta =
    pickField(data, demoGrid, [/^ETA/i], data.eta) || (!data.entityBound ? '07-FEB-19' : '');
  const finalDest =
    pickField(data, demoGrid, [/Final|Place of Delivery/i], data.pod) ||
    (!data.entityBound ? 'JEBEL ALI, UNITED ARAB EMIRATES' : '');
  const freight =
    pickField(data, demoGrid, [/Freight|Terms/i], data.freightTermsNote) ||
    (!data.entityBound ? 'Freight PREPAID' : '');
  const service =
    pickField(data, demoGrid, [/Service|Delivery Mode|Delivery Type/i], '') ||
    (!data.entityBound ? 'FCL' : '');

  const commodity =
    safePdfText(data.commodity || '', '').trim() ||
    (!data.entityBound
      ? "STC: VALVE MATERIALS FOR MACHINERY PARTS FREIGHT PREPAID ALL DESTINATION CHARGES ARE CONSIGNEE'S ACCOUNT"
      : '');
  const containerNo = safePdfText(data.containerNo || '', data.entityBound ? '' : 'ABCU9877666');
  const containerType = safePdfText(data.containerType || '', data.entityBound ? '' : "20' DC");
  const sealNo = safePdfText(data.sealNo || '', data.entityBound ? '' : 'SL345566');
  const pieces = safePdfText(data.pieces || '', data.entityBound ? '' : '125');
  const gWeight = safePdfText(data.grossWeight || '', data.entityBound ? '' : '18,000.000');
  const volume = safePdfText(data.measurement || '', data.entityBound ? '' : '24.000');

  const chargeLines = omitCharges
    ? []
    : (data.lines || [])
        .map((line) => ({
          description: safePdfText(line.description || '', '').trim(),
          amount: safePdfText(line.amount || '', '').trim(),
        }))
        .filter((r) => r.description || r.amount);
  const demoCharges =
    !omitCharges && !data.entityBound && !chargeLines.length
      ? [{ description: 'OTHER CHARGES - PALLET REWORK', amount: '225.00' }]
      : chargeLines;
  const currency = safePdfText(data.currencyCode || 'INR', 'INR');
  const chargeTotal = demoCharges.reduce((s, r) => s + parseNum(r.amount), 0);

  const orgLabel = companyName || 'the Company';
  const terms: string[] = data.entityBound
    ? []
    : ((demo?.termsLines as string[] | undefined)?.length
        ? (demo!.termsLines as string[])
        : [
            '1. Kindly contact our Imports Department/Customer Service for Actual Arrival.',
            '2. D.O Counter Timings – 10.00am to 01.00pm & 02.00pm to 4.30pm.',
            `3. Cheque in favor of “${orgLabel}”.`,
            '4. Partial Payments are not acceptable.',
            '5. Free Days FCL– 5 Days (NON-DG), 3 Days (DG or IMCO)/ LCL – 5 Days Free Days.',
            '6. After Free days storage charges applicable.',
          ]
      ).map((t) => t.replace(/KingFisher Logistic|FRESA DEMO COMPANY/gi, orgLabel));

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
  const leftW = contentW * 0.46;
  const rightX = MARGIN_X + contentW * 0.48;
  const rightW = contentW * 0.52;
  const metaLabelW = 118;
  const metaValueW = rightW - metaLabelW - 6;
  const goodsW = GOODS_SHARES.map((s) => contentW * s);

  const page = pdf.addPage([PAGE_W, PAGE_H]);
  let y = PAGE_H - 22;

  // —— Org letterhead ——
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
  const companyMaxW = Math.min(270, contentW * 0.52);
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
  y = Math.min(y - (logo.image ? logoDrawH : 24), ry) - 8;

  // Title band
  const title = docTitle(variant);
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
    borderWidth: 0.55,
  });
  page.drawText(title, {
    x: MARGIN_X + (contentW - measure(bold, title, TITLE_SIZE)) / 2,
    y: y - titleH + (titleH - TITLE_SIZE) / 2 + 1,
    size: TITLE_SIZE,
    font: bold,
    color: INK,
  });
  y -= titleH + 8;

  // Parties + meta (variant labels)
  const leftParties: Array<[string, string]> =
    variant === 'format3'
      ? [
          ['SHIPPER', shipper],
          ['CONSIGNEE', consignee],
          ['NOTIFY PARTY', notify],
        ]
      : variant === 'invoice'
        ? [
            ['To (or Consignee)', consignee],
            ['Shipper (s)', shipper],
            ['Notify Party or Broker', notify],
          ]
        : [
            ['TO', consignee],
            ['SHIPPER', shipper],
            ['NOTIFY PARTY', notify],
          ];

  const rightMeta: Array<[string, string]> =
    variant === 'format3'
      ? [
          ['MASTER B/L NO', mbl],
          ['HOUSE B/L NO.', hbl],
          ['FILING NO.', fileNo],
          ['VESSEL INFO.', vessel],
          ['PORT OF LOADING', pol],
          ['ETD', etd],
          ['PORT OF DISCHARGE', pod],
          ['ETA', eta],
          ['FINAL DESTINATION', finalDest],
          ['SERVICE', service],
          ['FREIGHT', freight],
        ]
      : variant === 'invoice'
        ? [
            ['Invoice No.', fileNo],
            ['MBL No. (or Carrier BL)', mbl],
            ['File No.', fileNo],
            ['HBL No.(s)', hbl],
            ['Carrier', carrier],
            ['Vessel Name (arriving)', vessel.split('/')[0]?.trim() || vessel],
            ['Voyage Number', vessel.includes('/') ? vessel.split('/')[1]?.trim() || '' : ''],
            ['Port of Discharge', pod],
            ['ETA Port of Discharge', eta],
            ['Port of Loading (Origin)', pol],
            ['Final Place of Delivery', finalDest],
            ['Service Type', service],
            ['Freight Terms', freight],
            ['BL Requirements', !data.entityBound ? 'DRAFT' : ''],
          ]
        : [
            ['HOUSE B/L NO.', hbl],
            ['EXPORT MANIFEST NO.', fileNo],
            ['IMPORT FILE NO.', fileNo],
            ['MASTER B/L NO.', mbl],
            ['CARRIER', carrier],
            ['VESSEL / VOYAGE', vessel],
            ['PORT OF LOADING', pol],
            ['PORT OF DISCHARGE', pod],
            ['ETD', etd],
            ['ETA POD', eta],
            ['FINAL PLACE OF DELIVERY', finalDest],
            ['SERVICE TYPE', service],
            ['TERMS', freight],
          ];

  const partyHeights = leftParties.map(([, body]) => {
    const lines = Math.max(1, wrapText(font, body, META, leftW - 4, 7).length);
    return 11 + lines * (META + 1.2) + 4;
  });
  const metaHeights = rightMeta.map(([, value]) => {
    const lines = Math.max(1, wrapText(font, value, META, metaValueW, 3).length);
    return lines * (META + 1.2) + 2;
  });
  const blockH = Math.max(
    partyHeights.reduce((a, b) => a + b, 0),
    metaHeights.reduce((a, b) => a + b, 0),
  );

  let ly = y;
  leftParties.forEach(([label, body], i) => {
    page.drawText(label, {
      x: MARGIN_X,
      y: ly,
      size: META,
      font: bold,
      color: INK,
    });
    const lines = wrapText(font, body, META, leftW - 4, 7);
    lines.forEach((line, li) => {
      page.drawText(line, {
        x: MARGIN_X,
        y: ly - 10 - li * (META + 1.2),
        size: META,
        font,
        color: INK,
      });
    });
    ly -= partyHeights[i]!;
  });

  let my = y;
  rightMeta.forEach(([label, value], i) => {
    page.drawText(`${label} :`, {
      x: rightX,
      y: my,
      size: META,
      font: bold,
      color: INK,
    });
    const lines = wrapText(font, value, META, metaValueW, 3);
    lines.forEach((line, li) => {
      page.drawText(line, {
        x: rightX + metaLabelW,
        y: my - li * (META + 1.2),
        size: META,
        font,
        color: INK,
      });
    });
    my -= metaHeights[i]!;
  });
  y -= blockH + 8;

  // Goods table
  const headerH = 16;
  page.drawRectangle({
    x: MARGIN_X,
    y: y - headerH,
    width: contentW,
    height: headerH,
    color: CYAN,
  });
  {
    let x = MARGIN_X;
    GOODS_HEADERS.forEach((label, i) => {
      const w = goodsW[i]!;
      const lines = wrapText(bold, label, HDR, w - PAD_X * 2, 2);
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
  }

  const goodsCells = [
    [containerNo, containerType, sealNo, commodity, pieces, gWeight, volume],
    [
      '',
      '',
      '',
      'Total :',
      pieces,
      gWeight,
      volume,
    ],
  ];
  const goodsHeights: number[] = [headerH];
  for (const cells of goodsCells) {
    const wrapped = cells.map((cell, i) =>
      wrapText(font, cell, BODY, goodsW[i]! - PAD_X * 2, 6),
    );
    goodsHeights.push(
      PAD_Y * 2 + Math.max(1, ...wrapped.map((l) => l.length || 1)) * (BODY + 1.2),
    );
  }

  {
    let cy = y - headerH;
    goodsCells.forEach((cells, ri) => {
      const rh = goodsHeights[ri + 1]!;
      const isTotal = ri === goodsCells.length - 1;
      cells.forEach((cell, i) => {
        if (!cell) return;
        const f = isTotal || i === 3 ? bold : font;
        const lines = wrapText(f, cell, BODY, goodsW[i]! - PAD_X * 2, 6);
        const colX = MARGIN_X + goodsW.slice(0, i).reduce((a, b) => a + b, 0);
        lines.forEach((line, li) => {
          const tw = measure(f, line, BODY);
          const rightish = i >= 4;
          page.drawText(line, {
            x: rightish ? colX + goodsW[i]! - PAD_X - tw : colX + PAD_X,
            y: cy - PAD_Y - BODY - li * (BODY + 1.2),
            size: BODY,
            font: f,
            color: INK,
          });
        });
      });
      cy -= rh;
    });
    drawTableGrid(page, MARGIN_X, y, contentW, goodsHeights, goodsW);
    y -= goodsHeights.reduce((a, b) => a + b, 0) + 10;
  }

  // Charges (optional)
  if (!omitCharges && demoCharges.length) {
    page.drawText('Charge Description', {
      x: MARGIN_X + contentW * 0.45,
      y,
      size: META,
      font: bold,
      color: INK,
    });
    page.drawText('Amount', {
      x: PAGE_W - MARGIN_X - measure(bold, 'Amount', META),
      y,
      size: META,
      font: bold,
      color: INK,
    });
    y -= 12;
    for (const row of demoCharges) {
      const lines = wrapText(font, row.description, BODY, contentW * 0.45, 3);
      lines.forEach((line, i) => {
        page.drawText(line, {
          x: MARGIN_X + contentW * 0.45,
          y: y - i * LINE_H,
          size: BODY,
          font,
          color: INK,
        });
      });
      const amt = row.amount || '0.00';
      page.drawText(amt, {
        x: PAGE_W - MARGIN_X - measure(font, amt, BODY),
        y,
        size: BODY,
        font,
        color: INK,
      });
      y -= Math.max(LINE_H, lines.length * LINE_H) + 4;
    }
    const totalLabel = `*** TOTAL DUE ( ${currency} )***`;
    const totalAmt =
      chargeTotal > 0 ? formatMoney(chargeTotal) : !data.entityBound ? '225.00' : '';
    page.drawText(totalLabel, {
      x: MARGIN_X + contentW * 0.45,
      y,
      size: META,
      font: bold,
      color: INK,
    });
    if (totalAmt) {
      page.drawText(totalAmt, {
        x: PAGE_W - MARGIN_X - measure(bold, totalAmt, META),
        y,
        size: META,
        font: bold,
        color: INK,
      });
    }
    y -= 14;
  }

  // Terms on the left (when charges present) or full width
  for (const term of terms) {
    if (y < PAGE_BOTTOM + FOOTER_H + 20) break;
    const maxW = omitCharges || !demoCharges.length ? contentW : contentW * 0.42;
    const lines = wrapText(font, term, BODY, maxW, 4);
    for (const line of lines) {
      if (y < PAGE_BOTTOM + FOOTER_H + 16) break;
      page.drawText(line, {
        x: MARGIN_X,
        y,
        size: BODY,
        font,
        color: INK,
      });
      y -= LINE_H;
    }
    y -= 2;
  }

  // Footer
  const footerY = 14;
  const left = `Printed By : ${printedBy || '—'}`;
  const mid = `Printed Date : ${printedDate}`;
  const powered = 'Powered by KingFisher Wings   Page 1 of 1';
  page.drawText(truncateToWidth(font, left, 7, contentW * 0.32), {
    x: MARGIN_X,
    y: footerY,
    size: 7,
    font,
    color: INK,
  });
  const midText = truncateToWidth(font, mid, 7, contentW * 0.34);
  page.drawText(midText, {
    x: MARGIN_X + (contentW - measure(font, midText, 7)) / 2,
    y: footerY,
    size: 7,
    font,
    color: INK,
  });
  const rightText = truncateToWidth(font, powered, 7, contentW * 0.34);
  page.drawText(rightText, {
    x: PAGE_W - MARGIN_X - measure(font, rightText, 7),
    y: footerY,
    size: 7,
    font,
    color: INK,
  });

  const bytes = await pdf.save();
  return new Blob([bytes], { type: 'application/pdf' });
}
