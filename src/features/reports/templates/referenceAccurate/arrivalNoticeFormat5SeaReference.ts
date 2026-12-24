import { liveTaxRate } from '../../utils/arrivalNoticeLiveTax';
import type { InvoiceFormatPdfData } from '../../utils/invoiceFormatToInvoicePdfModel';
import type { PlacedText } from './drawReferenceForm';
import { pdfSafe, wrapStackLines } from './drawReferenceForm';

/** Format-5 Cargo Arrival Notice SEA. Pin: arrival-notice-report-format-5-cargo-arrival-notice-sea.pdf, 594×841.9. */
export const ARRIVAL_NOTICE_SEA_FORMAT5_REFERENCE_CODE =
  'ARRIVAL_NOTICE_REPORT_FORMAT_5_CARGO_ARRIVAL_NOTICE_SEA';
export const ARRIVAL_NOTICE_SEA_FORMAT5_REFERENCE_FILE =
  'arrival-notice-report-format-5-cargo-arrival-notice-sea.pdf';

const LABELS = new Set([
  'Client',
  'Shipper',
  'Consignee',
  'Notify1',
  'Forwarder',
  ':',
  'Job No. :',
  'MBL No. :',
  'HBL No. :',
  'Place of Receipt :',
  'Port of Loading :',
  'Port of Discharge :',
  'Port of Final Destination :',
  'Place of Delivery :',
  'ETD :',
  'ETA :',
  'Carrier :',
  'Vessel / Voyage :',
  'Service Type :',
  'Freight :',
  'IGM No. :',
  'Line / Subline No. :',
  'Container',
  'Type',
  'Goods Description',
  'No. of Pkgs',
  'Volume',
  'Net Weight',
  'Gross Weight',
  'Volume Weight',
  'Charge',
  'Unit',
  'Currency',
  'Amount',
  'Taxable',
  'Tax',
  'Total',
  'TOTAL',
  'Tax Total:',
  'Remarks :',
  'Terms & Conditions',
  '1/1',
]);

/** Pin Helvetica-Bold labels (measured face stores bold=0 for nearly all). */
const BOLD_LABELS = new Set([
  'Client',
  'Shipper',
  'Consignee',
  'Notify1',
  'Forwarder',
  ':',
  'Job No. :',
  'MBL No. :',
  'HBL No. :',
  'Place of Receipt :',
  'Port of Loading :',
  'Port of Discharge :',
  'Port of Final Destination :',
  'Place of Delivery :',
  'ETD :',
  'ETA :',
  'Carrier :',
  'Vessel / Voyage :',
  'Service Type :',
  'Freight :',
  'IGM No. :',
  'Line / Subline No. :',
  'Container',
  'Type',
  'Goods Description',
  'No. of Pkgs',
  'Volume',
  'Net Weight',
  'Gross Weight',
  'Volume Weight',
  'Charge',
  'Unit',
  'Currency',
  'Amount',
  'Taxable',
  'Tax',
  'Total',
  'TOTAL',
  'Tax Total:',
  'Remarks :',
  'Terms & Conditions',
  'Qty',
  'Ex.Rate',
  'Amount/Qty',
]);

export function keepArrivalNoticeSeaFormat5Label(text: string): boolean {
  const cleaned = String(text || '').trim();
  if (!cleaned) return false;
  // Title embeds demo HBL — restamp with live HBL.
  if (/^CARGO ARRIVAL NOTICE/i.test(cleaned)) return false;
  // Colorful footer restamped in white.
  if (/^User\s*:/i.test(cleaned)) return false;
  // Terms restamped complete (ASCII + org cheque).
  if (/^\d+\.\s/.test(cleaned)) return false;
  // Mangled charge-header join from measure — restamp separate columns.
  if (cleaned === 'Qty Currency Ex.Rate Amount/Qty') return false;
  // Demo amount-in-words / page chrome crumbs.
  if (/^Rupee\b/i.test(cleaned)) return false;
  if (/^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(cleaned)) return false;
  if (/^Cargo Arrival Notice-/i.test(cleaned)) return false;
  return LABELS.has(cleaned);
}

export function arrivalNoticeSeaFormat5HeadingBold(text: string, size: number): boolean {
  if (/^CARGO ARRIVAL NOTICE/i.test(text) && size >= 10) return true;
  return BOLD_LABELS.has(text);
}

const LEFT_PARTY_X = 134.2;
const RIGHT_PARTY_X = 415.1;
const LEFT_META_X = 128;
const RIGHT_META_X = 408.9;
const LEFT_PARTY_W = 230;
const RIGHT_PARTY_W = 160;
const PARTY_STEP = 9.1;
const META_SIZE = 7.9;

function joinWithDate(primary?: string, date?: string): string {
  const a = pdfSafe(primary || '');
  const b = pdfSafe(date || '');
  if (a && b) return `${a} / ${b}`;
  return a || b;
}

function localAmountOf(line: { amount?: string; taxAmount?: string }): string {
  const amount = String(line.amount || '').replace(/,/g, '');
  const tax = String(line.taxAmount || '').replace(/,/g, '');
  const a = Number(amount);
  const t = Number(tax);
  if (!Number.isFinite(a)) return line.amount || '';
  if (!Number.isFinite(t) || t === 0) return line.amount || '';
  return (a + t).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function taxTotalOf(lines: InvoiceFormatPdfData['lines']): string {
  let sum = 0;
  let any = false;
  for (const line of lines || []) {
    const t = Number(String(line.taxAmount || '').replace(/,/g, ''));
    if (Number.isFinite(t)) {
      sum += t;
      any = true;
    }
  }
  if (!any) return '';
  return sum.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function clientLines(data: InvoiceFormatPdfData): string[] {
  if (data.billToName) {
    return [data.billToName, data.billToAddress, data.billToEmail].filter(Boolean) as string[];
  }
  return data.consigneeLines || [];
}

function forwarderLines(data: InvoiceFormatPdfData): string[] {
  const name = pdfSafe(data.companyName || '');
  const addr = pdfSafe(data.companyAddress || '');
  const phone = data.companyPhone ? `PHONE: ${pdfSafe(data.companyPhone)}` : '';
  const email = data.companyEmail ? `EMAIL: ${pdfSafe(data.companyEmail)}` : '';
  return [name, addr, [phone, email].filter(Boolean).join(' ')].filter(Boolean);
}

function rupeeWords(total?: string): string {
  const n = Number(String(total || '').replace(/,/g, ''));
  if (!Number.isFinite(n) || n <= 0) return '';
  const whole = Math.floor(n + 1e-8);
  const paisa = Math.round((n - whole) * 100);
  const small = [
    'Zero',
    'One',
    'Two',
    'Three',
    'Four',
    'Five',
    'Six',
    'Seven',
    'Eight',
    'Nine',
    'Ten',
    'Eleven',
    'Twelve',
    'Thirteen',
    'Fourteen',
    'Fifteen',
    'Sixteen',
    'Seventeen',
    'Eighteen',
    'Nineteen',
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const under100 = (value: number): string => {
    if (value < 20) return small[value];
    const ten = Math.floor(value / 10);
    const rest = value % 10;
    return rest ? `${tens[ten]}-${small[rest]}` : tens[ten];
  };
  const under1000 = (value: number): string => {
    if (value < 100) return under100(value);
    const hundred = Math.floor(value / 100);
    const rest = value % 100;
    return rest ? `${under100(hundred)} Hundred ${under100(rest)}` : `${under100(hundred)} Hundred`;
  };
  const indian = (value: number): string => {
    if (value === 0) return 'Zero';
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
  };
  const words = indian(whole);
  if (paisa > 0) {
    return `Rupee ${words} and ${under100(paisa)} PAISA Only`;
  }
  return `Rupee ${words} Only`;
}

export function arrivalNoticeSeaFormat5Fields(data: InvoiceFormatPdfData): PlacedText[] {
  const cargo = data.tableRows?.[0] || [];
  const company = pdfSafe(data.companyName || '');
  const hbl = pdfSafe(data.hblNo || '');
  const title = hbl
    ? `CARGO ARRIVAL NOTICE / HBL No. - ${hbl}`
    : 'CARGO ARRIVAL NOTICE / HBL No. -';
  const jobDate = data.invoiceDate || data.printedDate || '';
  const finalDestination =
    data.placeOfDelivery || data.portOfDischarge || data.pod || '';
  const freight = data.incoterm || data.freightPayableAt || data.freightTermsNote || '';
  const pieces = data.pieces || cargo[3] || cargo[1] || '';
  const volume = data.measurement || cargo[4] || '';
  const netWeight = data.netWeight || '';
  const grossWeight = data.grossWeight || cargo[5] || cargo[3] || '';
  const commodity = data.commodity || cargo[2] || cargo[0] || '';
  const remarks = data.marks || '';
  const taxTotal = taxTotalOf(data.lines);

  const chargeFields: PlacedText[] = [];
  (data.lines || []).slice(0, 6).forEach((line, index) => {
    const y = 426.2 - index * 15.3;
    const currency = line.currency || data.currencyCode || '';
    const amountQty = line.rate || line.amount || '';
    const fcy = line.amount || '';
    const taxable = line.taxable || line.amount || '';
    const taxAmt = line.taxAmount || '';
    const local = localAmountOf(line);
    chargeFields.push(
      ...wrapStackLines([line.description || ''], 17.2, y, META_SIZE, 9, 115, 2),
      { text: line.qty || '', x: 218, y, size: META_SIZE },
      { text: currency, x: 224.1, y, size: META_SIZE },
      { text: amountQty || fcy ? '1.00000' : '', x: 262.6, y, size: META_SIZE },
      { text: amountQty, x: 309.7, y, size: META_SIZE },
      { text: fcy, x: 372.5, y, size: META_SIZE },
      { text: taxable, x: 429.6, y, size: META_SIZE },
      { text: liveTaxRate(taxable, taxAmt), x: 462.1, y, size: META_SIZE },
      { text: taxAmt, x: 505.1, y, size: META_SIZE },
      { text: local, x: 546, y, size: META_SIZE },
    );
  });

  const user =
    String(data.printedBy || data.companyEmail || '').trim() ||
    String(data.companyName || '').trim();
  const printed =
    String(data.printedDate || '').trim() ||
    new Date().toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  const footer: PlacedText[] = [
    {
      text: (user && !/fresa/i.test(user) ? `User : ${user}` : 'User :').slice(0, 48),
      x: 20,
      y: 35,
      size: 6.8,
      color: 'white',
    },
  ];
  if (printed && !/fresa/i.test(printed)) {
    footer.push({
      text: printed.slice(0, 40),
      x: 220,
      y: 35,
      size: 6.8,
      color: 'white',
    });
  }
  footer.push({
    text: 'Powered by KingFisher Wings',
    x: 410,
    y: 35,
    size: 6.8,
    color: 'white',
  });

  const words = rupeeWords(data.total);

  return [
    { text: title, x: 140.5, y: 752.4, size: 11.9, bold: true },
    ...wrapStackLines(clientLines(data), LEFT_PARTY_X, 725.3, META_SIZE, PARTY_STEP, LEFT_PARTY_W, 5),
    ...wrapStackLines(data.shipperLines, RIGHT_PARTY_X, 725.3, META_SIZE, PARTY_STEP, RIGHT_PARTY_W, 5),
    ...wrapStackLines(
      data.consigneeLines,
      LEFT_PARTY_X,
      674.4,
      META_SIZE,
      PARTY_STEP,
      LEFT_PARTY_W,
      5,
    ),
    ...wrapStackLines(data.notifyLines, RIGHT_PARTY_X, 674.4, META_SIZE, PARTY_STEP, RIGHT_PARTY_W, 5),
    ...wrapStackLines(forwarderLines(data), LEFT_PARTY_X, 623.5, META_SIZE, PARTY_STEP, LEFT_PARTY_W, 6),
    {
      text: joinWithDate(data.jobNumber || data.shipmentNumber, jobDate),
      x: LEFT_META_X,
      y: 555.1,
      size: META_SIZE,
    },
    {
      text: joinWithDate(data.mawbNo || data.referenceNo, jobDate),
      x: RIGHT_META_X,
      y: 555.1,
      size: META_SIZE,
    },
    { text: joinWithDate(hbl, jobDate), x: LEFT_META_X, y: 544.9, size: META_SIZE },
    { text: pdfSafe(data.placeOfReceipt || ''), x: RIGHT_META_X, y: 544.9, size: META_SIZE },
    ...wrapStackLines(
      [data.pol || data.portOfLoading || ''],
      LEFT_META_X,
      534.7,
      META_SIZE,
      9,
      200,
      2,
    ),
    ...wrapStackLines(
      [data.pod || data.portOfDischarge || ''],
      RIGHT_META_X,
      534.7,
      META_SIZE,
      9,
      170,
      2,
    ),
    ...wrapStackLines([finalDestination], LEFT_META_X, 524.6, META_SIZE, 9, 200, 2),
    {
      text: pdfSafe(data.placeOfDelivery || data.pod || data.portOfDischarge || ''),
      x: RIGHT_META_X,
      y: 524.6,
      size: META_SIZE,
    },
    { text: pdfSafe(data.etd || ''), x: LEFT_META_X, y: 514.4, size: META_SIZE },
    { text: pdfSafe(data.eta || ''), x: RIGHT_META_X, y: 514.4, size: META_SIZE },
    { text: pdfSafe(data.carrier || ''), x: LEFT_META_X, y: 504.2, size: META_SIZE },
    { text: pdfSafe(data.vesselFlight || ''), x: RIGHT_META_X, y: 504.2, size: META_SIZE },
    { text: pdfSafe(data.loadType || ''), x: LEFT_META_X, y: 494, size: META_SIZE },
    { text: pdfSafe(freight), x: RIGHT_META_X, y: 494, size: META_SIZE },
    // IGM / Line-Subline stay blank when the record has no mapped values.
    { text: data.containerNo || cargo[0] || '', x: 17.2, y: 460.7, size: META_SIZE },
    { text: data.containerType || cargo[1] || '', x: 85, y: 460.7, size: META_SIZE },
    ...wrapStackLines([commodity], 117.2, 460.7, META_SIZE, 9, 170, 2),
    { text: pieces, x: 331.3, y: 460.7, size: META_SIZE },
    { text: volume, x: 362, y: 460.7, size: META_SIZE },
    { text: netWeight, x: 410, y: 460.7, size: META_SIZE },
    { text: grossWeight, x: 467.6, y: 460.7, size: META_SIZE },
    // Charge column headers that measure joined into one run.
    { text: 'Qty', x: 209, y: 441.5, size: META_SIZE, bold: true },
    { text: 'Currency', x: 224.2, y: 441.5, size: META_SIZE, bold: true },
    { text: 'Ex.Rate', x: 262.4, y: 441.5, size: META_SIZE, bold: true },
    { text: 'Amount/Qty', x: 295, y: 441.5, size: META_SIZE, bold: true },
    ...chargeFields,
    { text: data.total || '', x: 536.6, y: 379.3, size: 9, bold: true },
    { text: taxTotal ? 'VAT' : '', x: 505.4, y: 348.2, size: META_SIZE, bold: true },
    { text: taxTotal, x: 546, y: 348.2, size: META_SIZE, bold: true },
    { text: taxTotal, x: 546, y: 337.5, size: META_SIZE, bold: true },
    { text: words, x: 204.6, y: 324.5, size: 8.5, bold: true },
    { text: data.total || '', x: 539.7, y: 324.5, size: 8.5, bold: true },
    { text: pdfSafe(remarks), x: 133.6, y: 312.6, size: META_SIZE },
    {
      text: '1. Kindly contact our Imports Department/Customer Service for Actual Arrival.',
      x: 30.2,
      y: 261.1,
      size: META_SIZE,
    },
    {
      text: '2. D.O Counter Timings - 10.00am to 01.00pm & 02.00pm to 4.30pm.',
      x: 30.2,
      y: 252.1,
      size: META_SIZE,
    },
    {
      text: company ? `3. Cheque in favor of "${company}".` : '',
      x: 30.2,
      y: 243,
      size: META_SIZE,
    },
    {
      text: '4. Partial Payments are not acceptable.',
      x: 30.2,
      y: 234,
      size: META_SIZE,
    },
    {
      text: '5. Free Days FCL- 5 Days (NON-DG), 3 Days (DG or IMCO)/ LCL - 5 Days Free Days',
      x: 30.2,
      y: 225,
      size: META_SIZE,
    },
    {
      text: '6. After Free days storage charges applicable',
      x: 30.2,
      y: 215.9,
      size: META_SIZE,
    },
    ...footer,
  ];
}
