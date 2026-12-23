/**
 * Catalogue invoice family — dedicated pdf-lib faces.
 * Each format keeps its pin title, party layout, and charge columns.
 * Live job / invoice / org values bind when present. Missing fields stay
 * blank. Cells wrap, rows grow, and charge tables page-break instead of
 * clipping. Classic invoice Generate PDF is unchanged.
 */
import fontkit from '@pdf-lib/fontkit';
import { PDFDocument, StandardFonts, type PDFFont, type PDFPage } from 'pdf-lib';
import { embedOrganizationPdfLogo } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { safePdfText } from '@/features/files/utils/sanitizePdfText';
import {
  INVOICE_FORMAT_MEASURED_ALIASES,
  resolveInvoiceFormatMeasuredAlias,
} from '../templates/official/invoiceFormatMeasuredAliases';
import {
  ACCENT_BLUE,
  INK,
  NAVY,
  PANEL_BLUE,
  RULE,
  WHITE,
  PdfFlow,
  cleanLines,
  drawBarFooter,
  drawContinuationHeader,
  drawLetterhead,
  drawTitleBand,
  formatPrintedDate,
  measure,
  resolveOrgBlock,
  scrubFresa,
  type Fonts,
} from './catalogDynamicFaceKit';
import type { InvoiceFormatPdfData, InvoiceFormatPdfLine } from './invoiceFormatToInvoicePdfModel';
import { withTotalFromChargeLines } from './sumInvoiceFormatChargeAmounts';

const MARGIN = 28;
const INSET = 14;
const FOOTER_Y = INSET + 4;
const FOOTER_H = 18;
const FLOOR = FOOTER_Y + FOOTER_H + 10;
const META = 7.5;
const BODY = 8;
const LINE_H = 10;

const HAS_ARABIC = /[\u0600-\u06FF]/;

type ChargeKind =
  | 'india'
  | 'summary'
  | 'stdTax'
  | 'simple'
  | 'arabic'
  | 'usa'
  | 'land'
  | 'shipment'
  | 'debit'
  | 'warehouse'
  | 'proforma'
  | 'purchase';

type PartyMode = 'billMeta' | 'threeCol' | 'usa' | 'shipment' | 'arabic' | 'debit' | 'land';

export type InvoiceFaceProfile = {
  key: string;
  title: string;
  badge: string;
  chargeKind: ChargeKind;
  partyMode: PartyMode;
  landscape: boolean;
  cargo: boolean;
  taxBox: boolean;
  wordsAboveSubtotal: boolean;
  invoiceLabel: string;
};

const NUMBERED: Record<number, InvoiceFaceProfile> = {
  1: face('1', 'TAX INVOICE', 'Tax Invoice India', 'india', 'billMeta', false, true, true, false, 'Invoice No./Date'),
  2: face('2', 'TAX INVOICE', 'Tax Invoice India', 'india', 'threeCol', true, true, true, false, 'Invoice No.'),
  3: face('3', 'TAX INVOICE', 'Summary Invoice', 'summary', 'billMeta', false, true, true, false, 'Invoice No.'),
  4: face('4', 'TAX INVOICE', 'Standard Tax Invoice', 'stdTax', 'billMeta', false, false, true, false, 'Invoice No.'),
  5: face('5', 'INVOICE', 'Tax Invoice India', 'india', 'billMeta', false, true, true, false, 'Invoice No.'),
  6: face('6', 'TAX INVOICE', 'Simple Invoice India', 'india', 'billMeta', false, false, true, false, 'Invoice No.'),
  7: face('7', 'TAX INVOICE', 'Simple Invoice', 'simple', 'billMeta', false, false, true, true, 'Invoice No.'),
  8: face('8', 'TAX INVOICE', 'Standard Invoice Arabic', 'arabic', 'arabic', false, true, true, false, 'Invoice No.'),
  9: face('9', 'INVOICE', 'Standard Invoice USA', 'usa', 'usa', false, true, false, false, 'Invoice No.'),
  10: face('10', 'INVOICE', 'Standard Invoice', 'simple', 'billMeta', false, false, false, false, 'Invoice No.'),
  11: face('11', 'TAX INVOICE', 'Standard Invoice Land', 'land', 'billMeta', false, true, true, false, 'Invoice No.'),
  12: face('12', 'INVOICE', 'Standard Invoice Preprinted', 'simple', 'billMeta', false, true, false, false, 'Invoice No.'),
  13: face('13', 'INVOICE', 'Standard Invoice USA', 'usa', 'usa', false, true, false, false, 'INVOICE#'),
  14: face('14', 'INVOICE', 'Invoice', 'shipment', 'shipment', false, true, true, false, 'INVOICE'),
  15: face('15', 'INVOICE', 'Invoice FCY', 'shipment', 'shipment', false, true, true, false, 'INVOICE'),
  16: face('16', 'TAX INVOICE', 'Standard Tax Invoice Preprinted', 'stdTax', 'billMeta', false, false, true, false, 'Invoice No.'),
  17: face('17', 'INVOICE', 'Invoice Jasper', 'shipment', 'shipment', false, true, false, false, 'INVOICE'),
  18: face('18', 'VAT / TAX INVOICE', 'Land Freight Transportation', 'land', 'land', false, true, true, false, 'Invoice Number'),
  19: face('19', 'DEBIT NOTE', 'Debit Note Vietnam', 'debit', 'debit', false, false, false, false, 'Invoice ref no.'),
  20: face('20', 'TAX INVOICE', 'Tax Invoice India', 'india', 'billMeta', false, true, true, false, 'Invoice No.'),
  21: face('21', 'INVOICE', 'Warehouse Invoice', 'warehouse', 'billMeta', false, true, false, false, 'Invoice No'),
};

function face(
  key: string,
  title: string,
  badge: string,
  chargeKind: ChargeKind,
  partyMode: PartyMode,
  landscape: boolean,
  cargo: boolean,
  taxBox: boolean,
  wordsAboveSubtotal: boolean,
  invoiceLabel: string,
): InvoiceFaceProfile {
  return { key, title, badge, chargeKind, partyMode, landscape, cargo, taxBox, wordsAboveSubtotal, invoiceLabel };
}

const FAMILY_RE =
  /^(INVOICE_REPORT_FORMAT_|PURCHASE_INVOICE_|PROFORMA_INVOICE_|LEFTOVER_INVOICE_|LEFTOVER_PROFORMA_INVOICE_|FG_INVOICE_|FG_STANDARD_|FG_SIMPLE_|FG_TAX_|FG_KSA_|FG_OVERSEAS_|LAND_FREIGHT_)/i;

export function isInvoiceReportFormatFamilyCode(code: string): boolean {
  const needle = String(code || '').trim();
  if (!needle) return false;
  if (/^SHIPMENTS_WITH_NO_PURCHASE_INVOICES/i.test(needle)) return false;
  return FAMILY_RE.test(needle);
}

function numberedFormat(code: string): number | null {
  const match = String(code || '')
    .trim()
    .toUpperCase()
    .match(/^INVOICE_REPORT_FORMAT_(\d+)(?:_|$)/);
  if (!match) return null;
  const n = Number(match[1]);
  return n >= 1 && n <= 21 ? n : null;
}

function inferProfile(code: string): InvoiceFaceProfile {
  const u = code.toUpperCase();
  if (/DEBIT|OVERSEAS/.test(u)) return { ...NUMBERED[19], key: code, badge: code };
  if (/LAND_FREIGHT|TRANSPORTATION/.test(u)) return { ...NUMBERED[18], key: code, badge: 'Land Freight' };
  if (/ARABIC|KSA/.test(u)) return { ...NUMBERED[8], key: code, badge: 'Arabic Invoice' };
  if (/WAREHOUSE/.test(u)) return { ...NUMBERED[21], key: code, badge: 'Warehouse Invoice' };
  if (/USA/.test(u)) return { ...NUMBERED[9], key: code, badge: 'USA Invoice' };
  if (/FCY/.test(u)) return { ...NUMBERED[15], key: code, badge: 'FCY Invoice' };
  if (/PROFORMA/.test(u)) {
    return face(code, 'PROFORMA INVOICE', 'Proforma Invoice', 'proforma', 'billMeta', false, true, false, false, 'Invoice No.');
  }
  if (/PURCHASE/.test(u)) {
    return face(code, 'PURCHASE INVOICE', 'Purchase Invoice', 'purchase', 'billMeta', false, false, true, false, 'Invoice No.');
  }
  if (/TAX_INVOICE_INDIA|SIMPLE_INVOICE_INDIA|INDIA/.test(u)) return { ...NUMBERED[1], key: code, landscape: false };
  if (/SUMMARY/.test(u)) return { ...NUMBERED[3], key: code };
  if (/STANDARD_TAX|TAX_INVOICE|TAX/.test(u)) return { ...NUMBERED[4], key: code };
  if (/SIMPLE/.test(u)) return { ...NUMBERED[7], key: code };
  if (/PREPRINTED/.test(u)) return { ...NUMBERED[12], key: code };
  return { ...NUMBERED[10], key: code, badge: 'Standard Invoice' };
}

export function resolveInvoiceReportFormatFamilyProfile(code: string): InvoiceFaceProfile | null {
  if (!isInvoiceReportFormatFamilyCode(code)) return null;
  const needle = code.trim().toUpperCase();
  const direct = numberedFormat(needle);
  if (direct && NUMBERED[direct]) return NUMBERED[direct];
  const alias = resolveInvoiceFormatMeasuredAlias(needle);
  const aliased = numberedFormat(alias);
  if (aliased && NUMBERED[aliased]) {
    const base = NUMBERED[aliased];
    return { ...base, key: needle, badge: `${base.badge}` };
  }
  if (alias !== needle) return inferProfile(alias);
  if (INVOICE_FORMAT_MEASURED_ALIASES[needle]) return inferProfile(INVOICE_FORMAT_MEASURED_ALIASES[needle]);
  return inferProfile(needle);
}

function t(value: string | undefined | null): string {
  return safePdfText(scrubFresa(value || ''), '');
}

/** Keep Arabic label glyphs. The shared sanitizer drops anything outside WinAnsi. */
function faceText(value: string | undefined | null): string {
  const raw = String(value || '').replace(/\u2014/g, '-').replace(/\u2013/g, '-');
  if (/fresa/i.test(raw)) return '';
  return raw.replace(/[^\S\n]+/g, ' ').trim();
}

function safeMeasure(font: PDFFont, text: string, size: number): number {
  try {
    return measure(font, text, size);
  } catch {
    return text.length * size * 0.5;
  }
}

function wrapFace(font: PDFFont, text: string | undefined | null, size: number, maxWidth: number): string[] {
  const source = faceText(text);
  if (!source || maxWidth <= 0) return [];
  const out: string[] = [];
  for (const rawPara of source.split(/\n/)) {
    const para = rawPara.replace(/\s+/g, ' ').trim();
    if (!para) continue;
    let current = '';
    for (const word of para.split(/\s+/)) {
      const next = current ? `${current} ${word}` : word;
      if (safeMeasure(font, next, size) <= maxWidth) {
        current = next;
        continue;
      }
      if (current) out.push(current);
      if (safeMeasure(font, word, size) <= maxWidth) {
        current = word;
        continue;
      }
      let rest = word;
      current = '';
      while (rest) {
        let cut = rest.length;
        while (cut > 1 && safeMeasure(font, rest.slice(0, cut), size) > maxWidth) cut -= 1;
        out.push(rest.slice(0, cut));
        rest = rest.slice(cut);
      }
    }
    if (current) out.push(current);
  }
  return out;
}

function parseAmount(raw: string | undefined | null): number | null {
  if (!raw) return null;
  const n = Number(String(raw).replace(/,/g, '').trim());
  return Number.isFinite(n) ? n : null;
}

function formatMoney(n: number, currency: string): string {
  const locale = currency.toUpperCase() === 'INR' ? 'en-IN' : 'en-US';
  return n.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function moneyText(raw: string | undefined | null, currency: string): string {
  const text = t(raw);
  if (!text) return '';
  const n = parseAmount(text);
  if (n == null) return text;
  if (/[,\d]\.\d{2}$/.test(text) || text.includes(',')) return text;
  return formatMoney(n, currency);
}

function lineTax(line: InvoiceFormatPdfLine): string {
  return t(line.taxAmount) || '';
}

function chargeSum(lines: InvoiceFormatPdfLine[]): number | null {
  let sum = 0;
  let any = false;
  for (const line of lines) {
    const n = parseAmount(line.amount);
    if (n == null) continue;
    sum += n;
    any = true;
  }
  return any ? sum : null;
}

function taxSum(data: InvoiceFormatPdfData, lines: InvoiceFormatPdfLine[]): number | null {
  const header = parseAmount(data.tax);
  if (header != null && header !== 0) return header;
  let sum = 0;
  let any = false;
  for (const line of lines) {
    const n = parseAmount(line.taxAmount);
    if (n == null) continue;
    sum += n;
    any = true;
  }
  if (any) return sum;
  if (header === 0) return 0;
  return null;
}

function amountInWords(amount: number, currency: string): string {
  const abs = Math.abs(amount);
  const whole = Math.floor(abs + 1e-8);
  const minor = Math.round((abs - whole) * 100);
  const code = currency.toUpperCase();
  const small = [
    'Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen',
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const under100 = (value: number): string => {
    if (value < 20) return small[value] || '';
    const ten = Math.floor(value / 10);
    const rest = value % 10;
    return rest ? `${tens[ten]}-${small[rest]}` : tens[ten] || '';
  };
  const under1000 = (value: number): string => {
    if (value < 100) return under100(value);
    const hundred = Math.floor(value / 100);
    const rest = value % 100;
    return rest ? `${under100(hundred)} Hundred ${under100(rest)}` : `${under100(hundred)} Hundred`;
  };
  const english = (value: number): string => {
    if (value === 0) return 'Zero';
    if (code === 'INR') {
      const crore = Math.floor(value / 10_000_000);
      const lakh = Math.floor((value % 10_000_000) / 100_000);
      const thousand = Math.floor((value % 100_000) / 1_000);
      const rest = value % 1_000;
      const parts: string[] = [];
      if (crore) parts.push(`${under1000(crore)} Crore`);
      if (lakh) parts.push(`${under100(lakh)} Lakh`);
      if (thousand) parts.push(`${under1000(thousand)} Thousand`);
      if (rest) parts.push(under1000(rest));
      return parts.join(' ');
    }
    const million = Math.floor(value / 1_000_000);
    const thousand = Math.floor((value % 1_000_000) / 1_000);
    const rest = value % 1_000;
    const parts: string[] = [];
    if (million) parts.push(`${under1000(million)} Million`);
    if (thousand) parts.push(`${under1000(thousand)} Thousand`);
    if (rest) parts.push(under1000(rest));
    return parts.join(' ');
  };
  const major =
    code === 'AED' ? 'Dirham' : code === 'INR' ? 'Rupee' : code === 'USD' ? 'US Dollar' : code || 'Amount';
  const minorName = code === 'AED' ? 'Fils' : code === 'INR' ? 'Paise' : code === 'USD' ? 'Cents' : '';
  const majorWords = english(whole);
  if (minor > 0 && minorName) return `${major} ${majorWords} and ${under100(minor)} ${minorName} Only`;
  return `${major} ${majorWords} Only`;
}

async function loadFontBytes(url: string): Promise<Uint8Array | null> {
  try {
    const response = await fetch(url);
    if (response.ok) return new Uint8Array(await response.arrayBuffer());
  } catch {
    /* vitest has no Vite public server */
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

type FaceFonts = Fonts & { arabic: PDFFont | null };

function pickFont(fonts: FaceFonts, text: string, bold: boolean): PDFFont {
  if (HAS_ARABIC.test(text) && fonts.arabic) return fonts.arabic;
  return bold ? fonts.bold : fonts.font;
}

function drawable(fonts: FaceFonts, text: string): string {
  if (HAS_ARABIC.test(text) && !fonts.arabic) return text.replace(/[\u0600-\u06FF]/g, '').replace(/\s+/g, ' ').trim();
  return text;
}

function partyText(lines: string[] | undefined, extra: Array<string | undefined>): string {
  const out = [...cleanLines(lines).map((line) => scrubFresa(line))];
  for (const bit of extra) {
    const v = t(bit);
    if (v && !out.some((line) => line.includes(v))) out.push(v);
  }
  return out.join('\n');
}

function billToText(data: InvoiceFormatPdfData): string {
  const lines = cleanLines(data.billToLines);
  if (data.billToName && !lines.some((line) => line.includes(data.billToName || ''))) {
    lines.unshift(data.billToName);
  }
  if (!lines.length && data.billToAddress) lines.push(data.billToAddress);
  const gstin = t(data.billToGstin);
  return partyText(lines, [data.billToPhone, data.billToEmail, gstin ? `GSTIN No. : ${gstin}` : '']);
}

function metaPairs(data: InvoiceFormatPdfData, profile: InvoiceFaceProfile): Array<[string, string]> {
  const invoiceNo = t(data.invoiceNumber);
  const invoiceDate = t(data.invoiceDate);
  const invoiceValue =
    profile.invoiceLabel === 'Invoice No./Date'
      ? [invoiceNo, invoiceDate].filter(Boolean).join(' / ')
      : invoiceNo;
  const pairs: Array<[string, string]> = [[profile.invoiceLabel, invoiceValue]];
  if (profile.invoiceLabel !== 'Invoice No./Date') pairs.push(['Date', invoiceDate]);
  pairs.push(
    ['Due Date', t(data.dueDate)],
    ['Job No.', t(data.jobNumber)],
    ['Shipment No.', t(data.shipmentNumber)],
    ['Booking No.', t(data.bookingNo)],
    ['MBL / MAWB No.', t(data.mblNo || data.mawbNo)],
    ['HBL / HAWB No.', t(data.hblNo || data.hawbNo)],
    ['Place of Receipt', t(data.placeOfReceipt)],
    ['Port of Loading', t(data.portOfLoading || data.pol)],
    ['Port of Discharge', t(data.portOfDischarge || data.pod)],
    ['Place of Delivery', t(data.placeOfDelivery)],
    ['Vessel / Voyage', [t(data.vesselFlight), t(data.voyageNo)].filter(Boolean).join(' / ')],
    ['ETD', t(data.etd)],
    ['ETA', t(data.eta)],
    ['Reference No.', t(data.referenceNo)],
    ['Currency', t(data.currencyCode)],
    ['BOE No.', t(data.boeNo)],
    ['IGM No.', t(data.igmNo)],
  );
  return pairs;
}

function chargeHeaders(kind: ChargeKind, currency: string): { headers: string[]; widths: number[]; align: Array<'l' | 'r' | 'c'> } {
  const cur = currency || '';
  const amount = cur ? `Amount (${cur})` : 'Amount';
  switch (kind) {
    case 'india':
      return {
        headers: ['Charges', 'SAC', 'Qty', 'Amount / Qty', 'Curr.', 'Ex.Rate', 'FCY Amount', 'Taxable', 'SGST', 'CGST', 'I/UGST', `Total ${amount}`],
        widths: [92, 32, 28, 48, 32, 36, 48, 42, 36, 36, 38, 71],
        align: ['l', 'c', 'r', 'r', 'c', 'r', 'r', 'r', 'r', 'r', 'r', 'r'],
      };
    case 'summary':
      return {
        headers: ['Charges', 'Unit', 'Curr.', 'Rate', 'Amount', 'VAT %', 'VAT', 'Total'],
        widths: [168, 48, 40, 62, 70, 42, 50, 59],
        align: ['l', 'c', 'c', 'r', 'r', 'r', 'r', 'r'],
      };
    case 'stdTax':
      return {
        headers: ['Charge', 'Qty', 'Cur.', 'Ex.Rate', 'Amount / Qty', 'Tax %', 'FCY Amount', 'VAT', amount],
        widths: [130, 36, 36, 46, 58, 40, 58, 48, 87],
        align: ['l', 'r', 'c', 'r', 'r', 'r', 'r', 'r', 'r'],
      };
    case 'arabic':
      return {
        headers: [
          'Charge Description\nبيان الرسوم',
          'Curr.\nالعملة',
          'Rate Per Unit\nالسعر لكل وحدة',
          'Unit\nوحدة',
          'Curr. Amount\nمبلغ العملة',
          'ROE\nسعر الصرف',
          'Total Price excl. VAT',
          'VAT%\nالضريبة',
          'VAT Amount\nقيمة الضريبة',
          'Total\nالمجموع',
        ],
        widths: [108, 36, 52, 36, 52, 40, 62, 36, 52, 65],
        align: ['l', 'c', 'r', 'c', 'r', 'r', 'r', 'r', 'r', 'r'],
      };
    case 'usa':
      return {
        headers: ['Particulars', 'Currency', 'Amount', 'Quantity', amount],
        widths: [220, 60, 80, 70, 109],
        align: ['l', 'c', 'r', 'r', 'r'],
      };
    case 'land':
      return {
        headers: ['Charges', 'Unit', 'Qty', 'Amount / Qty', 'Currency', 'Ex.Rate', 'FCY Amount', 'Taxable', 'Tax %', 'Tax Amount', amount],
        widths: [100, 40, 32, 50, 40, 40, 48, 44, 36, 46, 63],
        align: ['l', 'c', 'r', 'r', 'c', 'r', 'r', 'r', 'r', 'r', 'r'],
      };
    case 'shipment':
      return {
        headers: ['Charge Details', 'SAC', 'Cur.', 'Rate/Unit', 'Qty', 'Cur Amount', 'Ex.Rate', 'Amount', 'SGST', 'CGST', 'Total Amt'],
        widths: [110, 32, 32, 46, 32, 48, 42, 48, 40, 40, 69],
        align: ['l', 'c', 'c', 'r', 'r', 'r', 'r', 'r', 'r', 'r', 'r'],
      };
    case 'debit':
      return {
        headers: ['No', 'Description', 'Qty', 'Unit', 'Cur', 'Price', 'Tax', 'Total (USD)', 'Total (VND)'],
        widths: [28, 150, 36, 70, 36, 52, 36, 66, 65],
        align: ['c', 'l', 'r', 'l', 'c', 'r', 'r', 'r', 'r'],
      };
    case 'warehouse':
      return {
        headers: ['Charges', 'GRN / GDN No', 'Client Ref No.', 'Unit', 'Qty', 'Amount / Qty', amount],
        widths: [130, 70, 78, 56, 40, 70, 95],
        align: ['l', 'l', 'l', 'c', 'r', 'r', 'r'],
      };
    case 'purchase':
      return {
        headers: ['Description', 'Qty', 'Rate', 'Tax', amount],
        widths: [230, 50, 80, 70, 109],
        align: ['l', 'r', 'r', 'r', 'r'],
      };
    case 'proforma':
      return {
        headers: ['Charges', 'Qty', 'Currency', 'Amount / Qty', amount],
        widths: [230, 50, 60, 90, 109],
        align: ['l', 'r', 'c', 'r', 'r'],
      };
    case 'simple':
    default:
      return {
        headers: ['Charge', 'Unit', 'Qty', 'Amount / Qty', 'Currency', 'Ex.Rate', 'FCY Amount', amount],
        widths: [150, 48, 40, 62, 52, 50, 62, 75],
        align: ['l', 'c', 'r', 'r', 'c', 'r', 'r', 'r'],
      };
  }
}

function chargeCells(kind: ChargeKind, line: InvoiceFormatPdfLine, index: number, currency: string): string[] {
  const desc = t(line.description);
  const qty = t(line.qty);
  const rate = moneyText(line.rate, currency);
  const amount = moneyText(line.amount, t(line.currency) || currency);
  const cur = t(line.currency) || currency;
  const tax = lineTax(line);
  const sgst = t(line.sgstAmount);
  const cgst = t(line.cgstAmount);
  const igst = t(line.igstAmount);
  const taxable = t(line.taxable);
  const sac = t(line.sac);
  switch (kind) {
    case 'india':
      return [desc, sac, qty, rate, cur, '', '', taxable, sgst, cgst, igst, amount];
    case 'summary':
      return [desc, '', cur, rate, amount, '', tax, amount];
    case 'stdTax':
      return [desc, qty, cur, '', rate, '', '', tax, amount];
    case 'arabic':
      return [desc, cur, rate, '', amount, '', amount, '', tax, amount];
    case 'usa':
      return [desc, cur, rate, qty, amount];
    case 'land':
      return [desc, '', qty, rate, cur, '', '', taxable, '', tax, amount];
    case 'shipment':
      return [desc, sac, cur, rate, qty, amount, '', amount, sgst, cgst, amount];
    case 'debit':
      return [String(index + 1), desc, qty, '', cur, rate, tax, amount, ''];
    case 'warehouse':
      return [desc, '', '', '', qty, rate, amount];
    case 'purchase':
      return [desc, qty, rate, tax, amount];
    case 'proforma':
      return [desc, qty, cur, rate, amount];
    case 'simple':
    default:
      return [desc, '', qty, rate, cur, '', '', amount];
  }
}

function fitWidths(widths: number[], contentW: number): number[] {
  const sum = widths.reduce((a, b) => a + b, 0);
  if (Math.abs(sum - contentW) < 0.5) return widths;
  const scale = contentW / sum;
  const scaled = widths.map((w) => Math.floor(w * scale * 10) / 10);
  const drift = contentW - scaled.reduce((a, b) => a + b, 0);
  scaled[scaled.length - 1] = Math.round((scaled[scaled.length - 1]! + drift) * 10) / 10;
  return scaled;
}

function drawLabelValueBlock(
  flow: PdfFlow,
  fonts: FaceFonts,
  x: number,
  width: number,
  pairs: Array<[string, string]>,
  labelW: number,
): void {
  for (const [label, value] of pairs) {
    const labelLines = wrapFace(fonts.bold, `${label} :`, META, labelW);
    const valueLines = wrapFace(fonts.font, value, META, Math.max(20, width - labelW - 8));
    const n = Math.max(1, labelLines.length, valueLines.length);
    const h = n * LINE_H + 2;
    flow.ensure(h);
    const page = flow.page;
    const top = flow.y;
    labelLines.forEach((line, i) => {
      page.drawText(line, {
        x: x,
        y: top - META - i * LINE_H,
        size: META,
        font: fonts.bold,
        color: INK,
      });
    });
    valueLines.forEach((line, i) => {
      page.drawText(line, {
        x: x + labelW + 4,
        y: top - META - i * LINE_H,
        size: META,
        font: fonts.font,
        color: INK,
      });
    });
    flow.consume(h);
  }
}

function drawPartyColumns(
  flow: PdfFlow,
  fonts: FaceFonts,
  x: number,
  width: number,
  parties: Array<[string, string]>,
): void {
  const cols = parties.length;
  const colW = width / cols;
  const prepared = parties.map(([label, value]) => ({
    label: wrapFace(pickFont(fonts, label, true), label, META, colW - 10),
    value: wrapFace(fonts.font, value, BODY, colW - 10),
  }));
  const bodyLines = Math.max(1, ...prepared.map((p) => p.value.length));
  const labelLines = Math.max(1, ...prepared.map((p) => p.label.length));
  const h = 8 + labelLines * LINE_H + bodyLines * LINE_H + 6;
  flow.ensure(h);
  const page = flow.page;
  const top = flow.y;
  prepared.forEach((party, i) => {
    const cx = x + i * colW;
    page.drawRectangle({
      x: cx,
      y: top - h,
      width: colW,
      height: h,
      borderColor: RULE,
      borderWidth: 0.6,
      color: i === 0 ? PANEL_BLUE : undefined,
    });
    party.label.forEach((line, li) => {
      const label = drawable(fonts, line);
      if (!label) return;
      page.drawText(label, {
        x: cx + 5,
        y: top - 5 - META - li * LINE_H,
        size: META,
        font: pickFont(fonts, label, true),
        color: NAVY,
      });
    });
    party.value.forEach((line, li) => {
      page.drawText(line, {
        x: cx + 5,
        y: top - 8 - labelLines * LINE_H - BODY - li * LINE_H,
        size: BODY,
        font: pickFont(fonts, line, false),
        color: INK,
      });
    });
  });
  flow.consume(h + 6);
}

function drawWrappedNote(flow: PdfFlow, fonts: FaceFonts, x: number, width: number, label: string, value: string): void {
  const text = value ? `${label} : ${value}` : `${label} :`;
  const font = fonts.font;
  const lines = wrapFace(font, text, META, width);
  for (const line of lines) {
    flow.ensure(LINE_H);
    flow.page.drawText(line, { x, y: flow.y - META, size: META, font, color: INK });
    flow.consume(LINE_H);
  }
  flow.consume(3);
}

export async function generateInvoiceReportFormatFamilyPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  const profile = resolveInvoiceReportFormatFamilyProfile(code);
  if (!profile) return null;

  const src = withTotalFromChargeLines(data);
  const lines = (src.lines || []).filter((line) => t(line.description) || t(line.amount));
  const currency = t(src.currencyCode);
  const pageW = profile.landscape ? 842 : 595;
  const pageH = profile.landscape ? 595 : 842;
  const contentW = pageW - MARGIN * 2;

  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const helvetica = await pdf.embedFont(StandardFonts.Helvetica);
  const helveticaBold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const arimoBytes = await loadFontBytes('/reports-fonts/Arimo-Regular.ttf');
  const arimoBoldBytes = await loadFontBytes('/reports-fonts/Arimo-Bold.ttf');
  const font = arimoBytes ? await pdf.embedFont(arimoBytes, { subset: true }) : helvetica;
  const bold = arimoBoldBytes ? await pdf.embedFont(arimoBoldBytes, { subset: true }) : helveticaBold;
  const arabicBytes = await loadFontBytes('/reports-fonts/NotoNaskhArabic-Regular.ttf');
  const arabic = arabicBytes ? await pdf.embedFont(arabicBytes, { subset: true }) : null;
  const fonts: FaceFonts = { font, bold, arabic };

  const org = await resolveOrgBlock(src, { logoUrl: options.logoUrl || src.logoUrl });
  const logo = await embedOrganizationPdfLogo(pdf, org.logoUrl, { maxHeight: 42 });

  const flow = new PdfFlow({
    pdf,
    pageSize: [pageW, pageH],
    inset: 0,
    floor: FLOOR,
    continuationHeader: (page) =>
      drawContinuationHeader(page, org, fonts, profile.title, {
        pageW,
        pageH,
        margin: MARGIN,
        inset: INSET,
      }),
  });

  flow.begin((page) => {
    const top = pageH - MARGIN;
    const below = drawLetterhead(page, logo, org, fonts, {
      pageW,
      margin: MARGIN,
      top,
      logoMaxW: 108,
      logoMaxH: 42,
      companyMaxW: Math.min(320, contentW * 0.58),
    });
    return below;
  });

  const title = `${profile.title}${t(src.invoiceNumber) ? ` - ${t(src.invoiceNumber)}` : ''}`;
  if (profile.chargeKind === 'arabic' && fonts.arabic) {
    const h = 22;
    flow.ensure(h + 4);
    const page = flow.page;
    const top = flow.y;
    page.drawRectangle({ x: MARGIN, y: top - h, width: contentW, height: h, color: NAVY });
    page.drawText(title, {
      x: MARGIN + 8,
      y: top - 15,
      size: 11,
      font: bold,
      color: WHITE,
    });
    const ar = 'فاتورة ضريبية';
    const arW = measure(fonts.arabic, ar, 11);
    page.drawText(ar, {
      x: MARGIN + contentW - 8 - arW,
      y: top - 15,
      size: 11,
      font: fonts.arabic,
      color: WHITE,
    });
    flow.consume(h + 4);
  } else {
    drawTitleBand(flow, {
      x: MARGIN,
      width: contentW,
      text: title,
      fill: NAVY,
      ink: WHITE,
      size: 11,
      bold,
      gapAfter: 4,
    });
  }
  flow.page.drawText(profile.badge, {
    x: MARGIN,
    y: flow.y - 8,
    size: 7,
    font: bold,
    color: ACCENT_BLUE,
  });
  flow.consume(12);

  const bill = billToText(src);
  const shipper = partyText(src.shipperLines, []);
  const consignee = partyText(src.consigneeLines, []);
  const notify = partyText(src.notifyLines, []);

  if (profile.partyMode === 'arabic') {
    drawPartyColumns(flow, fonts, MARGIN, contentW, [
      ['Customer', bill],
      [fonts.arabic ? 'العميل' : 'Customer', bill],
    ]);
  } else if (profile.partyMode === 'usa') {
    drawPartyColumns(flow, fonts, MARGIN, contentW, [
      ['Shipper / Bill To', bill || shipper],
      ['Consignee / Notify', consignee || notify],
    ]);
  } else if (profile.partyMode === 'shipment') {
    drawPartyColumns(flow, fonts, MARGIN, contentW, [
      ['Bill To', bill],
      ['Shipper', shipper],
      ['Consignee', consignee],
    ]);
  } else if (profile.partyMode === 'debit') {
    drawPartyColumns(flow, fonts, MARGIN, contentW, [['Kính Gủi (messrs)', bill]]);
  } else if (profile.partyMode === 'land') {
    drawPartyColumns(flow, fonts, MARGIN, contentW, [
      ['BILL TO', bill],
      ['Shipper', shipper],
      ['Consignee', consignee],
    ]);
  } else if (profile.partyMode === 'threeCol') {
    drawPartyColumns(flow, fonts, MARGIN, contentW, [
      ['Client', bill],
      ['Shipper', shipper],
      ['Consignee', consignee],
    ]);
  } else {
    drawPartyColumns(flow, fonts, MARGIN, contentW, [
      ['Bill To', bill],
      ['Shipper', shipper],
      ['Consignee', consignee],
    ]);
  }

  drawLabelValueBlock(flow, fonts, MARGIN, contentW, metaPairs(src, profile), profile.landscape ? 110 : 108);
  flow.consume(4);

  const pcsBits = [
    t(src.pieces) ? `Total No. of Pcs : ${t(src.pieces)}` : 'Total No. of Pcs :',
    t(src.grossWeight) ? `G.Weight : ${t(src.grossWeight)}` : 'G.Weight :',
    t(src.measurement) ? `Volume : ${t(src.measurement)}` : 'Volume :',
    'V.Weight :',
  ];
  drawWrappedNote(flow, fonts, MARGIN, contentW, 'Cargo', pcsBits.join(',   '));
  drawWrappedNote(flow, fonts, MARGIN, contentW, 'Remarks', t(src.remarks));
  drawWrappedNote(flow, fonts, MARGIN, contentW, 'Narration', '');

  if (profile.cargo) {
    const cargoHeaders = ['Container No', 'Type', 'Description', 'Pcs', 'Weight', 'Volume', 'Volume Weight'];
    const cargoWidths = fitWidths([110, 60, 150, 50, 60, 55, 54], contentW);
    const cargoRow = [
      t(src.containerNo),
      t(src.containerType),
      t(src.commodity),
      t(src.pieces),
      t(src.grossWeight),
      t(src.measurement),
      '',
    ];
    const hasCargo = cargoRow.some(Boolean);
    drawChargeTable(
      flow,
      fonts,
      MARGIN,
      cargoWidths,
      cargoHeaders,
      hasCargo ? [cargoRow] : [],
      ['l', 'c', 'l', 'r', 'r', 'r', 'r'],
      7,
    );
    flow.consume(8);
  }

  const spec = chargeHeaders(profile.chargeKind, currency);
  const widths = fitWidths(spec.widths, contentW);
  const rows = lines.map((line, i) => chargeCells(profile.chargeKind, line, i, currency));
  const headers =
    profile.chargeKind === 'arabic' && !fonts.arabic
      ? spec.headers.map((h) => h.split('\n')[0] || h)
      : spec.headers;
  drawChargeTable(
    flow,
    fonts,
    MARGIN,
    widths,
    headers,
    rows,
    spec.align,
    profile.chargeKind === 'india' || profile.chargeKind === 'arabic' ? 6 : 7,
  );
  flow.consume(8);

  const sum = chargeSum(lines);
  const tax = taxSum(src, lines);
  const grand = sum == null ? parseAmount(src.total) : tax != null && tax !== 0 ? sum + tax : sum;
  const grandText = grand == null ? t(src.total) : formatMoney(grand, currency);
  const words = grand == null ? '' : amountInWords(grand, currency);

  if (profile.wordsAboveSubtotal && words) {
    drawWrappedNote(flow, fonts, MARGIN, contentW, 'Amount in words', words);
  }

  const totals: Array<[string, string]> = [
    ['Sub Total', sum == null ? '' : formatMoney(sum, currency)],
  ];
  if (profile.taxBox) totals.push(['Tax', tax == null || tax === 0 ? '' : formatMoney(tax, currency)]);
  totals.push(['Total', grandText && sum != null ? grandText : sum == null ? t(src.total) : grandText]);
  drawTotals(flow, fonts, MARGIN, contentW, totals);
  if (words) drawWrappedNote(flow, fonts, MARGIN, contentW, 'Amount in words', words);

  const bankLines = [
    t(src.bankName),
    t(src.bankAddress),
    t(src.bankAccountName) ? `Account Name : ${t(src.bankAccountName)}` : '',
    t(src.bankAccountNumber) ? `Account : ${t(src.bankAccountNumber)}` : '',
    t(src.bankIban) ? `IBAN : ${t(src.bankIban)}` : '',
    t(src.bankSwift) ? `SWIFT : ${t(src.bankSwift)}` : '',
  ].filter(Boolean);
  flow.ensure(16);
  flow.page.drawText('Bank Details', { x: MARGIN, y: flow.y - BODY, size: BODY, font: bold, color: NAVY });
  flow.consume(12);
  if (bankLines.length) {
    for (const line of bankLines) {
      for (const wrapped of wrapFace(font, line, META, contentW)) {
        flow.ensure(LINE_H);
        flow.page.drawText(wrapped, { x: MARGIN, y: flow.y - META, size: META, font, color: INK });
        flow.consume(LINE_H);
      }
    }
  }
  flow.consume(6);

  const printedBy = t(src.printedBy);
  const printedDate = formatPrintedDate(src);
  const totalPages = flow.pages.length;
  flow.pages.forEach((page, i) => {
    drawBarFooter(
      page,
      fonts,
      { x: MARGIN, width: contentW, y: FOOTER_Y, h: FOOTER_H },
      {
        left: printedBy ? `Printed By : ${printedBy}` : 'Printed By :',
        mid: `Printed Date : ${printedDate}`,
        right: `Powered by KingFisher Wings   Page ${i + 1} of ${totalPages}`,
      },
    );
  });

  const bytes = await pdf.save();
  return new Blob([bytes], { type: 'application/pdf' });
}

function drawTotals(
  flow: PdfFlow,
  fonts: FaceFonts,
  x: number,
  width: number,
  rows: Array<[string, string]>,
): void {
  const boxW = Math.min(220, width * 0.42);
  const boxX = x + width - boxW;
  for (const [label, value] of rows) {
    const h = 14;
    flow.ensure(h);
    const page = flow.page;
    const top = flow.y;
    page.drawRectangle({
      x: boxX,
      y: top - h,
      width: boxW,
      height: h,
      borderColor: RULE,
      borderWidth: 0.5,
      color: label === 'Total' ? PANEL_BLUE : undefined,
    });
    page.drawText(label, { x: boxX + 6, y: top - 10, size: 8, font: fonts.bold, color: INK });
    if (value) {
      const tw = measure(fonts.bold, value, 8);
      page.drawText(value, { x: boxX + boxW - 6 - tw, y: top - 10, size: 8, font: fonts.bold, color: INK });
    }
    flow.consume(h);
  }
  flow.consume(6);
}

function drawChargeTable(
  flow: PdfFlow,
  fonts: FaceFonts,
  x: number,
  widths: number[],
  headers: string[],
  rows: string[][],
  align: Array<'l' | 'r' | 'c'>,
  size: number,
): void {
  const padX = 3;
  const padY = 3;
  const lineH = size + 2.2;
  const totalW = widths.reduce((a, b) => a + b, 0);
  const inner = widths.map((w) => Math.max(8, w - padX * 2));

  const rowHeight = (cells: string[], header: boolean) => {
    const wrapped = cells.map((cell, i) =>
      wrapFace(pickFont(fonts, cell, header), cell, header ? size - 0.4 : size, inner[i]!),
    );
    const lines = Math.max(1, ...wrapped.map((w) => Math.max(1, w.length)));
    return { wrapped, h: padY * 2 + lines * lineH };
  };

  const paint = (page: PDFPage, top: number, cells: string[], header: boolean) => {
    const { wrapped, h } = rowHeight(cells, header);
    if (header) page.drawRectangle({ x, y: top - h, width: totalW, height: h, color: NAVY });
    let cx = x;
    wrapped.forEach((cellLines, i) => {
      const colW = widths[i]!;
      page.drawRectangle({
        x: cx,
        y: top - h,
        width: colW,
        height: h,
        borderColor: RULE,
        borderWidth: 0.45,
      });
      const useSize = header ? size - 0.4 : size;
      const shown = cellLines.length ? cellLines : [''];
      shown.forEach((line, li) => {
        if (!line) return;
        const font = pickFont(fonts, line, header);
        const tw = safeMeasure(font, line, useSize);
        const a = align[i] || 'l';
        const tx = a === 'r' ? cx + colW - padX - tw : a === 'c' ? cx + (colW - tw) / 2 : cx + padX;
        page.drawText(line, {
          x: Math.max(cx + 1, tx),
          y: top - padY - useSize - li * lineH,
          size: useSize,
          font,
          color: header ? WHITE : INK,
        });
      });
      cx += colW;
    });
    return h;
  };

  const headerH = rowHeight(headers, true).h;
  const paintHeader = () => {
    flow.ensure(headerH + 16);
    const h = paint(flow.page, flow.y, headers, true);
    flow.consume(h);
  };

  paintHeader();
  const body = rows.length ? rows : [headers.map(() => '')];
  for (const row of body) {
    const h = rowHeight(row, false).h;
    if (flow.y - h < flow.floor) {
      flow.breakPage();
      paintHeader();
    }
    const drawn = paint(flow.page, flow.y, row, false);
    flow.consume(drawn);
  }
}
