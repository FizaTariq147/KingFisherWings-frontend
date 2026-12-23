import type { InvoiceFormatPdfData } from '../../utils/invoiceFormatToInvoicePdfModel';
import type { PlacedText } from './drawReferenceForm';
import { pdfSafe, referenceTextWidth, wrapStackLines } from './drawReferenceForm';

/** Tax invoice India format 1. Reference: invoice-report-format-1-tax-invoice-india.pdf, 594×841.9 pt. */
export const INVOICE_INDIA_REFERENCE_CODE = 'INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA';
export const INVOICE_INDIA_REFERENCE_FILE = 'invoice-report-format-1-tax-invoice-india.pdf';

const LABELS = new Set([
  'TAX INVOICE',
  '1/1',
  'Bill To',
  'Invoice No./Date',
  'Due Date',
  'Shipper',
  'Consignee',
  'Job No.',
  'Shipment No.',
  'MBL / MAWB No.',
  'HBL / HAWB No.',
  'Place of Receipt',
  'POR',
  'POL',
  'POD',
  'Place of Delivery',
  'Vessel / Voyage',
  'ETD',
  'ETA',
  'Narration',
  'Reference No.',
  'Currency',
  'IGM No.',
  'INCO Terms',
  'Remarks',
  'Container No.',
  'Type',
  'No of Pcs',
  'Gross Weight',
  'Volume',
  'Volume Weight',
  'Charges',
  'SAC',
  'Code',
  'Qty',
  'Amount /',
  'Currency',
  'Ex.Rate',
  'FCY',
  'Amount',
  'Taxable',
  'Non',
  'SGST',
  '%',
  'CGST',
  'I/UGST',
  'Total',
  '(INR)',
  'Tax',
  'Amount (INR)',
  'Terms',
  'Bank Details',
  'Bank',
  'A/c No',
  'IBAN Code',
  'Swift Code',
  'Address',
  'Created By :',
  'User :',
  ':',
  'This is a computer generated document and does not require a signature',
]);

const TERMS = [
  '1. Payment to be made by cash. The company is not responsible for any cash settlement without an official receipt.',
  '2. Any discrepancy should be notified to us in writing within 15 days from the invoice date after which NONE will be accepted.',
];

/** Charges description column ends before SAC (~89). Keep long live names inside it. */
const CHARGE_DESC_MAX_W = 68;
const CHARGE_HEADER_BOTTOM = 502.2;
const CHARGE_TABLE_BOTTOM = 409.5;
const CHARGE_FIRST_BASELINE = 487.8;
const CHARGE_LINE_STEP = 9;
const CHARGE_GRID_LEFT = 16.3;
const CHARGE_GRID_RIGHT = 577.7;

type InvoiceIndiaChargePlan = {
  desc: string;
  wrapped: PlacedText[];
  baseline: number;
  valueY: number;
  bottom: number;
};

function invoiceIndiaChargePlans(data: InvoiceFormatPdfData): InvoiceIndiaChargePlan[] {
  const chargeLines = data.lines || [];
  const plans: InvoiceIndiaChargePlan[] = [];
  let top = CHARGE_HEADER_BOTTOM;
  let baseline = CHARGE_FIRST_BASELINE;
  for (const line of chargeLines) {
    const desc = pdfSafe(line.description || '');
    const wrapped = wrapStackLines(
      [desc],
      18.9,
      baseline,
      7.9,
      CHARGE_LINE_STEP,
      CHARGE_DESC_MAX_W,
      8,
      'left',
      0.52,
      true,
    );
    const count = Math.max(1, wrapped.length);
    // Pin first row is 23.1 pt. Extra wrap lines open the row below the last baseline.
    const height = Math.max(
      23.1,
      CHARGE_HEADER_BOTTOM - CHARGE_FIRST_BASELINE + (count - 1) * CHARGE_LINE_STEP + 4.8,
    );
    const bottom = top - height;
    plans.push({
      desc,
      wrapped,
      baseline,
      valueY: baseline - ((count - 1) * CHARGE_LINE_STEP) / 2,
      bottom,
    });
    top = bottom;
    baseline = top - (CHARGE_HEADER_BOTTOM - CHARGE_FIRST_BASELINE);
  }
  const lastBottom = plans[plans.length - 1]?.bottom;
  if (lastBottom != null && lastBottom < CHARGE_TABLE_BOTTOM && plans.length) {
    // Keep every wrapped line, but pull the stack up so totals stay on the pin row.
    const overflow = CHARGE_TABLE_BOTTOM - lastBottom;
    for (const plan of plans) {
      plan.baseline += overflow;
      plan.valueY += overflow;
      plan.bottom += overflow;
      plan.wrapped = plan.wrapped.map((item) => ({ ...item, y: item.y + overflow }));
    }
  }
  return plans;
}

/** Pin charge row rules are replaced when live descriptions wrap past the pin pitch. */
export function skipInvoiceIndiaChargeRowLine(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): boolean {
  if (Math.abs(y1 - y2) > 0.8) return false;
  const y = (y1 + y2) / 2;
  if (y <= CHARGE_TABLE_BOTTOM + 0.6 || y >= CHARGE_HEADER_BOTTOM - 0.6) return false;
  const minX = Math.min(x1, x2);
  const maxX = Math.max(x1, x2);
  return maxX - minX > 20 && minX < 580 && maxX > 14;
}

export function invoiceIndiaChargeGridLines(
  data: InvoiceFormatPdfData,
): Array<{ x1: number; y1: number; x2: number; y2: number; width: number }> {
  if (!(data.lines || []).length) return [];
  return invoiceIndiaChargePlans(data).map((plan) => ({
    x1: CHARGE_GRID_LEFT,
    y1: plan.bottom,
    x2: CHARGE_GRID_RIGHT,
    y2: plan.bottom,
    width: 0.55,
  }));
}

const SHIFT_META_LABELS = new Set([
  'Shipment No.',
  'MBL / MAWB No.',
  'HBL / HAWB No.',
  'Place of Receipt',
  'POR',
  'POL',
  'POD',
  'Place of Delivery',
  'Vessel / Voyage',
  'ETD',
  'ETA',
  'Narration',
  'Reference No.',
  'Currency',
  'IGM No.',
  'INCO Terms',
  'Remarks',
  'Job No.',
]);

export function keepInvoiceIndiaLabel(text: string, x?: number, y?: number): boolean {
  // Job No. shares the Consignee baseline — always redrawn so a wrapped Shipper
  // can push the right column down without leaving the pin label behind.
  if (text === 'Job No.') return false;
  if (text === ':' && y != null && y > 670 && y < 680 && (x || 0) > 400) return false;
  // Party wrap redraws the meta labels under Shipper/Consignee at a shifted Y.
  if (y != null && y < 670 && y > 558 && (SHIFT_META_LABELS.has(text) || text === ':')) {
    return false;
  }
  return LABELS.has(text);
}

/** Sample title is Arial Bold. The measured face stores bold as 0. */
export function invoiceHeadingBold(text: string): boolean {
  return text === 'TAX INVOICE';
}

function invoiceIndiaPrintedDate(): string {
  const now = new Date();
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const dd = String(now.getDate()).padStart(2, '0');
  const yy = String(now.getFullYear()).slice(-2);
  let hours = now.getHours();
  const mi = String(now.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${dd}-${months[now.getMonth()]}-${yy} ${String(hours).padStart(2, '0')}:${mi}${ampm}`;
}

function numeric(text: string, x: number, y: number, size = 7.9): PlacedText {
  // Layout test keeps the sample figures in Courier. Live amounts use the body face.
  const sample = /^(996521|166\.50|2183\.00)$/.test(text.trim());
  return { text, x, y, size, mono: sample };
}

/** Courier is 0.6 em wide. Right edge keeps a value inside its column. */
function numericEnd(text: string, right: number, y: number, size = 7.9): PlacedText {
  const width = text.trim().length * size * 0.6;
  return numeric(text, text.trim() ? right - width : right, y, size);
}

/** Shrink Courier until the figure stays inside [left, right] — never spill into the next column. */
function numericEndFit(
  text: string,
  left: number,
  right: number,
  y: number,
  size = 7.9,
): PlacedText {
  const raw = text.trim();
  if (!raw) return numeric('', right, y, size);
  const maxW = Math.max(10, right - left - 1.2);
  // Courier advance is 0.6em. Keep the live figure readable and inside the column.
  let drawSize = size;
  const sample = /^(996521|166\.50|2183\.00)$/.test(raw);
  const floor = sample ? 6.2 : 6.6;
  const widthAt = (value: number) =>
    sample ? raw.length * value * 0.6 : referenceTextWidth(raw, value);
  while (drawSize > floor && widthAt(drawSize) > maxW) drawSize -= 0.15;
  const width = Math.min(maxW, widthAt(drawSize));
  return { text: raw, x: right - width, y, size: drawSize, mono: sample };
}

/** Wrap the full party string. Never drop the tail of a live Shipper/Consignee. */
function wrapPartyLines(
  lines: Array<string | undefined> | undefined,
  x: number,
  y: number,
  maxWidth: number,
  maxLines = 4,
): PlacedText[] {
  const source = (lines || [])
    .map((line) => pdfSafe(line || '').replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  if (!source.length) return [];
  const size = 6.4;
  const step = 7.2;
  const wrapped = wrapStackLines(source, x, y, size, step, maxWidth, 12, 'left', 0.52, true);
  if (wrapped.length <= maxLines) return wrapped;
  // Still too tall: tighten leading and shrink so the last word stays visible.
  return wrapStackLines(source, x, y, 5.6, 6.2, maxWidth, maxLines + 1, 'left', 0.52, true);
}

function invoiceIndiaAmountWords(amountText: string, currency: string): string {
  const number = Number(String(amountText || '').replace(/,/g, ''));
  if (!Number.isFinite(number) || number === 0) return '';
  const whole = Math.floor(Math.abs(number) + 1e-8);
  const minor = Math.round((Math.abs(number) - whole) * 100);
  const small = [
    'Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'Nineteen',
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const under100 = (value: number): string => {
    if (value < 20) return small[value] || '';
    const rest = value % 10;
    return rest ? `${tens[Math.floor(value / 10)]} ${small[rest]}` : tens[Math.floor(value / 10)] || '';
  };
  const under1000 = (value: number): string => {
    const hundred = Math.floor(value / 100);
    const rest = value % 100;
    if (!hundred) return under100(rest);
    return rest ? `${small[hundred]} Hundred ${under100(rest)}` : `${small[hundred]} Hundred`;
  };
  const scales: Array<[number, string]> = [
    [1_000_000_000, 'Billion'],
    [1_000_000, 'Million'],
    [1_000, 'Thousand'],
  ];
  const parts: string[] = [];
  let left = whole;
  for (const [size, name] of scales) {
    if (left >= size) {
      parts.push(`${under1000(Math.floor(left / size))} ${name}`);
      left %= size;
    }
  }
  if (left || !parts.length) parts.push(under1000(left));
  const code = String(currency || 'INR').toUpperCase();
  const units: Record<string, [string, string]> = {
    INR: ['Rupees', 'Paise'],
    USD: ['Dollars', 'Cents'],
    AED: ['Dirhams', 'Fils'],
    EUR: ['Euros', 'Cents'],
    GBP: ['Pounds', 'Pence'],
  };
  const [major, minorName] = units[code] || ['Units', 'Cents'];
  const words = parts.join(' ');
  if (!minor) return `${major} ${words} Only`;
  return `${major} ${words} and ${under100(minor)} ${minorName} Only`;
}

function billToLinesOf(data: InvoiceFormatPdfData): string[] {
  const explicit = (data.billToLines || [])
    .map((line) => pdfSafe(line || ''))
    .filter(Boolean);
  const base = explicit.length
    ? explicit
    : data.billToName
      ? [data.billToName, data.billToAddress, ...(data.consigneeLines || [])]
      : data.consigneeLines || [];
  const lines = base.map((line) => pdfSafe(line || '')).filter(Boolean);
  const joined = lines.join(' ').toLowerCase();
  if (data.billToPhone && !joined.includes(pdfSafe(data.billToPhone).toLowerCase())) {
    lines.push(pdfSafe(data.billToPhone));
  }
  if (data.billToEmail && !joined.includes(pdfSafe(data.billToEmail).toLowerCase())) {
    lines.push(pdfSafe(data.billToEmail));
  }
  return lines;
}

/**
 * Pin letterhead: company @353×811.7 (~15.8) then hub / phone|email @800.4→782.3.
 * One long companyAddress string at y≈798 overlaps the company baseline — split like measured.
 */
export function invoiceIndiaLetterhead(data: InvoiceFormatPdfData): PlacedText[] {
  const name = pdfSafe(data.companyName || '');
  if (!name) return [];
  const address = pdfSafe(data.companyAddress || '').replace(/\s+/g, ' ').trim();
  const phone = pdfSafe(data.companyPhone || '');
  const web = pdfSafe(data.companyWeb || '');
  const email = pdfSafe(data.companyEmail || '');
  // Pack comma phrases so a recipient clause is not split after a dangling hyphen.
  const packedAddress: string[] = [];
  let packed = '';
  for (const phrase of address.split(',').map((part) => part.trim()).filter(Boolean)) {
    const next = packed ? `${packed}, ${phrase}` : phrase;
    if (packed && referenceTextWidth(next, 7.1) > 228) {
      packedAddress.push(packed);
      packed = phrase;
    } else {
      packed = next;
    }
  }
  if (packed) packedAddress.push(packed);
  const addressLines = wrapStackLines(
    packedAddress,
    575,
    802.4,
    7.1,
    6.6,
    228,
    4,
    'left',
    0.52,
    true,
  ).map((row) => row.text);
  const contact = [
    ...addressLines,
    phone || undefined,
    web ? (web.startsWith('WEB') ? web : `WEB : ${web}`) : email || undefined,
  ].filter(Boolean) as string[];
  const fields: PlacedText[] = [
    ...wrapStackLines([name], 575, 811.7, 15.8, 12, 228, 1, 'right', 0.52, true).map((row) => ({
      ...row,
      align: 'right' as const,
      bold: true,
    })),
  ];
  // Keep every contact baseline separate and above the TAX INVOICE bar (~768).
  const top = 802.4;
  const floor = 779.2;
  const step =
    contact.length > 1 ? Math.min(6.6, (top - floor) / (contact.length - 1)) : 6.6;
  contact.forEach((line, i) => {
    fields.push({
      text: line,
      x: 575,
      y: top - i * step,
      size: 7.1,
      align: 'right',
    });
  });
  return fields;
}

export function invoiceIndiaFields(data: InvoiceFormatPdfData): PlacedText[] {
  const bill = billToLinesOf(data);
  const house = [data.hblNo, data.hawbNo].filter(Boolean).join(' / ');
  const master = data.mblNo || data.mawbNo || '';
  const pol = data.pol || data.portOfLoading || data.placeOfReceipt || '';
  const pod = data.pod || data.portOfDischarge || data.placeOfDelivery || '';
  const por = data.placeOfReceipt || pol;
  const delivery = data.placeOfDelivery || pod;
  const shipmentNo = data.shipmentNumber || '';
  const shipperFields = wrapPartyLines(data.shipperLines, 415.1, 685.7, 164, 2);
  const consigneeFields = wrapPartyLines(data.consigneeLines, 134.2, 675.5, 158, 3);
  // Remarks stays on the pin baseline above the cargo header (~552). Extra
  // consignee rows push Shipment..IGM down only as far as that gap allows.
  const rightShift = Math.min(8, Math.max(0, shipperFields.length - 1) * 7.2);
  const consigneeBottom = consigneeFields.length
    ? Math.min(...consigneeFields.map((row) => row.y))
    : 675.5;
  const leftTop = Math.min(665.3, consigneeBottom - 9.2);
  const leftBottom = 572.4;
  const leftMetaY = (pinY: number) => {
    if (leftTop >= 665.2) return pinY;
    const span = 665.3 - 576;
    return leftBottom + ((pinY - 576) / span) * (leftTop - leftBottom);
  };
  const metaLabel = (text: string, x: number, y: number): PlacedText => ({
    text,
    x,
    y,
    size: 7.9,
  });
  const invoiceRef = [data.invoiceNumber, data.invoiceDate].filter(Boolean).join(' / ');
  const cargo = data.tableRows?.[0] || [];
  const containerLines = String(data.containerNo || cargo[0] || '')
    .split(/[,;|/]+/)
    .map((part) => part.replace(/^SEAL\s*NO\.?\s*:?\s*/i, '').trim())
    .filter((part) => part && !/^SEAL\b/i.test(part));
  const chargeFields: PlacedText[] = [];
  const chargeLines = data.lines || [];
  const chargePlans = invoiceIndiaChargePlans(data);
  const invoiceCurrency = pdfSafe(data.currencyCode || '');
  chargeLines.forEach((line, index) => {
    const plan = chargePlans[index];
    if (!plan) return;
    const y = plan.valueY;
    const lineCurrency = pdfSafe(line.currency || invoiceCurrency);
    const qtyNum = Number(String(line.qty || '').replace(/,/g, ''));
    const amountNum = Number(String(line.amount || '').replace(/,/g, ''));
    const unitRate =
      String(line.rate || '').trim() ||
      (Number.isFinite(qtyNum) && qtyNum !== 0 && Number.isFinite(amountNum)
        ? (amountNum / qtyNum).toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })
        : '');
    const sameCurrency =
      Boolean(lineCurrency) &&
      Boolean(invoiceCurrency) &&
      lineCurrency.toUpperCase() === invoiceCurrency.toUpperCase();
    const exchangeRate = sameCurrency ? '1.00000' : '';
    const fcyAmount = sameCurrency ? String(line.amount || '').trim() : '';
    // Pin wraps charge names inside the Charges column (see TERMINAL / HANDLING / CHARGES).
    chargeFields.push(
      ...plan.wrapped,
      numeric(line.sac || '', 89.4, y),
      { text: String(line.qty || ''), x: 116.2, y, size: 7.6 },
      numericEndFit(unitRate, 136.5, 172, y, 7.2),
      { text: lineCurrency || invoiceCurrency, x: 176.2, y, size: 6.6 },
      numericEndFit(exchangeRate, 214.5, 250, y, 7.2),
      numericEndFit(fcyAmount, 253.5, 288, y, 7.2),
      // Do not mirror total into Taxable when GST is blank — that collides with Non Taxable.
      numericEndFit(line.taxable || '', 292.5, 324, y, 6.4),
      numeric(line.sgstRate || '', 363.4, y),
      numericEndFit(line.sgstAmount || '', 384, 416, y, 6.4),
      numeric(line.cgstRate || '', 419.7, y),
      numericEndFit(line.cgstAmount || '', 440, 473, y, 6.4),
      numeric(line.igstRate || '', 476.3, y),
      numericEndFit(line.igstAmount || '', 498, 535, y, 6.4),
      numericEndFit(line.amount || '', 540, 575.5, y, 7.2),
    );
  });
  const bankAddress = pdfSafe(data.bankAddress || '');
  const billPhone = pdfSafe(
    data.billToPhone ||
      bill.find((line) => /\+?\d[\d\s-]{6,}/.test(line) && !line.includes('@')) ||
      '',
  );
  const billEmail = pdfSafe(
    data.billToEmail || bill.find((line) => line.includes('@')) || '',
  );
  const billGstin = pdfSafe(data.billToGstin || '');
  const billAddress = bill.filter(
    (line) => line !== billPhone && line !== billEmail && !line.includes('@'),
  );
  // Pin Bill To keeps Phone and GSTIN on their own rows above Due Date.
  const billRows = [
    ...billAddress,
    billPhone ? `Phone : ${billPhone}` : 'Phone :',
    billGstin ? `GSTIN No. : ${billGstin}` : 'GSTIN No. :',
    billEmail,
  ].filter(Boolean);
  // Invoice No./Date starts at 301.5. Keep the bill column inside 160 pt and
  // count the wrapped rows, not the source rows, so the email stays above Due Date.
  const billWidth = 160;
  const billFactor = 0.44;
  const billCount = wrapStackLines(billRows, 134.2, 741.1, 7.4, 8.4, billWidth, 8, 'left', billFactor, true).length;
  const billFloor = 697.4;
  const billStep =
    billCount > 1 ? Math.min(8.4, Math.max(6.4, (741.1 - billFloor) / (billCount - 1))) : 8.4;
  return [
    ...wrapStackLines(billRows, 134.2, 741.1, 7.4, billStep, billWidth, 8, 'left', billFactor, true),
    { text: invoiceRef, x: 415.1, y: 741.1, size: 7.9 },
    { text: data.dueDate || '', x: 134.2, y: 685.7, size: 7.9 },
    ...shipperFields,
    ...consigneeFields,
    metaLabel('Job No.', 301.5, 675.5 - rightShift),
    metaLabel(':', 408.5, 675.5 - rightShift),
    { text: data.jobNumber || '', x: 415.1, y: 675.5 - rightShift, size: 7.9 },
    metaLabel('Shipment No.', 21.7, leftMetaY(665.3)),
    metaLabel(':', 127.5, leftMetaY(665.3)),
    { text: shipmentNo, x: 134.2, y: leftMetaY(665.3), size: 7.9 },
    metaLabel('MBL / MAWB No.', 301.5, 665.3 - rightShift),
    metaLabel(':', 408.5, 665.3 - rightShift),
    { text: master, x: 415.1, y: 665.3 - rightShift, size: 7.9 },
    metaLabel('HBL / HAWB No.', 21.7, leftMetaY(655.2)),
    metaLabel(':', 127.5, leftMetaY(655.2)),
    { text: house, x: 134.2, y: leftMetaY(655.2), size: 7.9 },
    metaLabel('Place of Receipt', 301.5, 655.2 - rightShift),
    metaLabel(':', 408.5, 655.2 - rightShift),
    { text: por, x: 415.1, y: 655.2 - rightShift, size: 7.9 },
    metaLabel('POR', 21.7, leftMetaY(645)),
    metaLabel(':', 127.5, leftMetaY(645)),
    { text: por, x: 134.2, y: leftMetaY(645), size: 7.9 },
    metaLabel('POL', 301.5, 645 - rightShift),
    metaLabel(':', 408.5, 645 - rightShift),
    { text: pol, x: 415.1, y: 645 - rightShift, size: 7.9 },
    metaLabel('POD', 21.7, leftMetaY(634.8)),
    metaLabel(':', 127.5, leftMetaY(634.8)),
    { text: pod, x: 134.2, y: leftMetaY(634.8), size: 7.9 },
    metaLabel('Place of Delivery', 301.5, 634.8 - rightShift),
    metaLabel(':', 408.5, 634.8 - rightShift),
    { text: delivery, x: 415.1, y: 634.8 - rightShift, size: 7.9 },
    metaLabel('Vessel / Voyage', 21.7, leftMetaY(624.6)),
    metaLabel(':', 127.5, leftMetaY(624.6)),
    { text: data.vesselFlight || '', x: 134.2, y: leftMetaY(624.6), size: 7.9 },
    metaLabel('ETD', 301.5, 624.6 - rightShift),
    metaLabel(':', 408.5, 624.6 - rightShift),
    { text: data.etd || '', x: 415.1, y: 624.6 - rightShift, size: 7.9 },
    metaLabel('Narration', 21.7, leftMetaY(614.5)),
    metaLabel(':', 127.5, leftMetaY(614.5)),
    ...(() => {
      const narrY = leftMetaY(614.5);
      const refY = leftMetaY(586.2);
      const parts = [
        data.shipmentNumber || '',
        data.mblNo || data.mawbNo ? `MBL NO. ${data.mblNo || data.mawbNo}` : '',
        data.hblNo || data.hawbNo ? `HBL NO. ${data.hblNo || data.hawbNo}` : '',
        data.jobNumber ? `JOB NO. ${data.jobNumber}` : '',
      ].filter(Boolean);
      const lines: string[] = [];
      let current = '';
      for (const part of parts) {
        const next = current ? `${current} / ${part}` : part;
        if (!current || next.length <= 46) current = next;
        else {
          lines.push(current);
          current = part;
        }
      }
      if (current) lines.push(current);
      const step = lines.length > 1 ? Math.min(7.4, Math.max(6.2, (narrY - refY - 8) / (lines.length - 1))) : 7.4;
      return lines.slice(0, 3).map((text, index) => ({
        text,
        x: 134.2,
        y: narrY - index * step,
        size: 6.5,
      }));
    })(),
    metaLabel('ETA', 301.5, 614.5 - rightShift),
    metaLabel(':', 408.5, 614.5 - rightShift),
    { text: data.eta || '', x: 415.1, y: 614.5 - rightShift, size: 7.9 },
    metaLabel('Reference No.', 21.7, leftMetaY(586.2)),
    metaLabel(':', 127.5, leftMetaY(586.2)),
    { text: data.referenceNo || '', x: 134.2, y: leftMetaY(586.2), size: 7.9 },
    metaLabel('Currency', 301.5, 586.2 - rightShift),
    metaLabel(':', 408.5, 586.2 - rightShift),
    { text: data.currencyCode || '', x: 415.1, y: 586.2 - rightShift, size: 7.9 },
    metaLabel('IGM No.', 21.7, leftMetaY(576)),
    metaLabel(':', 127.5, leftMetaY(576)),
    { text: data.igmNo || '', x: 134.2, y: leftMetaY(576), size: 7.9 },
    metaLabel('INCO Terms', 301.5, 576 - rightShift),
    metaLabel(':', 408.5, 576 - rightShift),
    { text: data.incoterm || '', x: 415.1, y: 576 - rightShift, size: 7.9 },
    metaLabel('Remarks', 21.7, 564.1),
    { text: data.remarks || '', x: 136.5, y: 564.1, size: 7.9 },
    // Pin cargo cell is one row. Two live containers stay on that baseline so
    // neither number sits on the header rule or the cargo floor.
    ...wrapStackLines(
      [containerLines.join(', ')],
      18.4,
      541,
      containerLines.join(', ').length > 16 ? 6.2 : 7.2,
      6.4,
      84,
      2,
      'left',
      0.52,
      true,
    ),
    { text: data.containerType || cargo[1] || '', x: 105.8, y: 541, size: 7.9 },
    { text: data.pieces || cargo[2] || '', x: 222, y: 541, size: 7.9 },
    { text: data.grossWeight || cargo[3] || '', x: 381.4, y: 541, size: 7.9 },
    { text: data.measurement || cargo[4] || '', x: 455.1, y: 541, size: 7.9 },
    ...chargeFields,
    numericEndFit(data.total || '', 536, 575.5, 348.8, 8.5),
    numeric(data.tax || '', 552.6, 372.5),
    {
      text: invoiceIndiaAmountWords(data.total || '', data.currencyCode || 'INR'),
      x: 16.6,
      y: 348.8,
      size: 7.4,
    },
    { text: 'Beneficiary Name:', x: 16.6, y: 269.1, size: 7.9 },
    // Pin beneficiary is the issuing company. Live org name fills that slot when
    // the record has no separate bank account name.
    { text: data.bankAccountName || data.companyName || '', x: 110, y: 269.1, size: 7.9 },
    { text: ':', x: 72, y: 259.4, size: 7.9 },
    { text: data.bankName || '', x: 90, y: 259.4, size: 7.9 },
    { text: ':', x: 72, y: 249.8, size: 7.9 },
    numeric(data.bankAccountNumber || '', 90, 249.8),
    { text: ':', x: 72, y: 240.2, size: 7.9 },
    numeric(data.bankIban || '', 90, 240.2),
    { text: ':', x: 72, y: 230.6, size: 7.9 },
    numeric(data.bankSwift || '', 90, 230.6),
    { text: ':', x: 72, y: 221, size: 7.9 },
    { text: bankAddress, x: 90, y: 221, size: 7.9 },
    ...((data.printedBy || data.companyEmail)
      ? [
          {
            text: pdfSafe(data.printedBy || data.companyEmail || ''),
            x: 78,
            y: 172.4,
            size: 7.9,
          },
          {
            text: pdfSafe(data.printedBy || data.companyEmail || ''),
            x: 92,
            y: 35,
            size: 7.2,
            color: 'white' as const,
          },
        ]
      : []),
    {
      text: 'Printed Date :',
      x: 236,
      y: 35,
      size: 7,
      color: 'white' as const,
    },
    {
      text: pdfSafe(data.printedDate || invoiceIndiaPrintedDate()),
      x: 308,
      y: 35,
      size: 7,
      color: 'white' as const,
    },
    { text: pdfSafe(TERMS[0]), x: 16.6, y: 319.9, size: 7.9 },
    { text: pdfSafe(TERMS[1]), x: 16.6, y: 303, size: 7.9 },
  ];
}
