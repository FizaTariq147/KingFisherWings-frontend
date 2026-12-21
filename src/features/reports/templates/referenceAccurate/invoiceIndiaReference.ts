import type { InvoiceFormatPdfData } from '../../utils/invoiceFormatToInvoicePdfModel';
import type { PlacedText } from './drawReferenceForm';
import { pdfSafe, wrapStackLines } from './drawReferenceForm';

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
const CHARGE_DESC_MAX_LINES = 3;
const CHARGE_ROW_H = 16;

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

function numeric(text: string, x: number, y: number, size = 7.9): PlacedText {
  return { text, x, y, size, mono: Boolean(text.trim()) };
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
  const maxW = Math.max(10, right - left - 1.5);
  // Courier advance is ~0.6em; keep a safety margin so 12,000.00 never crosses Vs.
  let drawSize = size;
  while (drawSize > 4.6 && raw.length * drawSize * 0.68 > maxW) drawSize -= 0.2;
  const width = Math.min(maxW, raw.length * drawSize * 0.68);
  return numeric(raw, right - width, y, drawSize);
}

/** Wrap the full party string. Never drop the tail of a live Shipper/Consignee. */
function wrapPartyLines(
  lines: Array<string | undefined> | undefined,
  x: number,
  y: number,
  maxWidth: number,
): PlacedText[] {
  const joined = (lines || [])
    .map((line) => pdfSafe(line || '').replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join(', ');
  if (!joined) return [];
  return wrapStackLines([joined], x, y, 5.6, 6.2, maxWidth, 3);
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
  const contact = [
    ...wrapStackLines(address ? [address] : [], 353, 800.4, 7.4, 8.2, 220, 2).map(
      (row) => row.text,
    ),
    phone || undefined,
    web ? (web.startsWith('WEB') ? web : `WEB : ${web}`) : email || undefined,
  ].filter(Boolean) as string[];
  const fields: PlacedText[] = [
    ...wrapStackLines([name], 353, 811.7, 15.8, 12, 220, 2),
  ];
  contact.slice(0, 4).forEach((line, i) => {
    fields.push(
      ...wrapStackLines([line], 353, 800.4 - i * 8.2, 7.4, 8.2, 220, 1),
    );
  });
  return fields;
}

export function invoiceIndiaFields(data: InvoiceFormatPdfData): PlacedText[] {
  const bill = data.billToName
    ? [data.billToName, ...(data.consigneeLines || []).filter((line) => line !== data.billToName)]
    : data.consigneeLines;
  const house = [data.hblNo, data.hawbNo].filter(Boolean).join(' / ');
  const master = data.mblNo || data.mawbNo || '';
  const pol = data.pol || data.portOfLoading || data.placeOfReceipt || '';
  const pod = data.pod || data.portOfDischarge || data.placeOfDelivery || '';
  const por = data.placeOfReceipt || pol;
  const delivery = data.placeOfDelivery || pod;
  const shipmentNo = data.shipmentNumber || '';
  const shipperFields = wrapPartyLines(data.shipperLines, 415.1, 685.7, 158);
  const consigneeFields = wrapPartyLines(data.consigneeLines, 134.2, 675.5, 158);
  // Keep Remarks above the cargo header (~549). Extra wrap uses a tighter leading
  // so the shift stays inside the gap instead of landing on Container No.
  const rightShift = Math.min(7, Math.max(0, shipperFields.length - 1) * 6.2);
  const leftShift = Math.min(7, Math.max(0, consigneeFields.length - 1) * 6.2);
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
  const containerJoined = containerLines.join('  ');
  const containerOneLine = containerJoined.length > 0 && containerJoined.length <= 22;
  const chargeFields: PlacedText[] = [];
  const chargeLines = data.lines || [];
  const chargeRowH =
    chargeLines.length * CHARGE_ROW_H > 128
      ? Math.max(8.5, 128 / Math.max(1, chargeLines.length))
      : CHARGE_ROW_H;
  const invoiceCurrency = pdfSafe(data.currencyCode || '');
  chargeLines.forEach((line, index) => {
    const y = 487.8 - index * chargeRowH;
    const desc = pdfSafe(line.description || '');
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
      ...wrapStackLines([desc], 18.9, y, 7.9, 9, CHARGE_DESC_MAX_W, CHARGE_DESC_MAX_LINES),
      numeric(line.sac || '', 89.4, y),
      numeric(line.qty || '', 125.3, y),
      numericEndFit(unitRate, 136.5, 172, y, 6.4),
      { text: lineCurrency || invoiceCurrency, x: 176.2, y, size: 6.6 },
      numericEndFit(exchangeRate, 214.5, 250, y, 6.4),
      numericEndFit(fcyAmount, 253.5, 288, y, 6.4),
      // Do not mirror total into Taxable when GST is blank — that collides with Non Taxable.
      numericEndFit(line.taxable || '', 292.5, 324, y, 6.4),
      numeric(line.sgstRate || '', 363.4, y),
      numericEndFit(line.sgstAmount || '', 384, 416, y, 6.4),
      numeric(line.cgstRate || '', 419.7, y),
      numericEndFit(line.cgstAmount || '', 440, 473, y, 6.4),
      numeric(line.igstRate || '', 476.3, y),
      numericEndFit(line.igstAmount || '', 498, 535, y, 6.4),
      numericEndFit(line.amount || '', 540, 575.5, y, 6.4),
    );
  });
  const bankAddress = pdfSafe(data.bankAddress || '');
  return [
    ...wrapStackLines(bill, 134.2, 741.1, 7.9, 9.1, 158, 5),
    { text: invoiceRef, x: 415.1, y: 741.1, size: 7.9 },
    { text: data.dueDate || '', x: 134.2, y: 685.7, size: 7.9 },
    ...shipperFields,
    ...consigneeFields,
    metaLabel('Job No.', 301.5, 675.5 - rightShift),
    metaLabel(':', 408.5, 675.5 - rightShift),
    { text: data.jobNumber || '', x: 415.1, y: 675.5 - rightShift, size: 7.9 },
    metaLabel('Shipment No.', 21.7, 665.3 - leftShift),
    metaLabel(':', 127.5, 665.3 - leftShift),
    { text: shipmentNo, x: 134.2, y: 665.3 - leftShift, size: 7.9 },
    metaLabel('MBL / MAWB No.', 301.5, 665.3 - rightShift),
    metaLabel(':', 408.5, 665.3 - rightShift),
    { text: master, x: 415.1, y: 665.3 - rightShift, size: 7.9 },
    metaLabel('HBL / HAWB No.', 21.7, 655.2 - leftShift),
    metaLabel(':', 127.5, 655.2 - leftShift),
    { text: house, x: 134.2, y: 655.2 - leftShift, size: 7.9 },
    metaLabel('Place of Receipt', 301.5, 655.2 - rightShift),
    metaLabel(':', 408.5, 655.2 - rightShift),
    { text: por, x: 415.1, y: 655.2 - rightShift, size: 7.9 },
    metaLabel('POR', 21.7, 645 - leftShift),
    metaLabel(':', 127.5, 645 - leftShift),
    { text: por, x: 134.2, y: 645 - leftShift, size: 7.9 },
    metaLabel('POL', 301.5, 645 - rightShift),
    metaLabel(':', 408.5, 645 - rightShift),
    { text: pol, x: 415.1, y: 645 - rightShift, size: 7.9 },
    metaLabel('POD', 21.7, 634.8 - leftShift),
    metaLabel(':', 127.5, 634.8 - leftShift),
    { text: pod, x: 134.2, y: 634.8 - leftShift, size: 7.9 },
    metaLabel('Place of Delivery', 301.5, 634.8 - rightShift),
    metaLabel(':', 408.5, 634.8 - rightShift),
    { text: delivery, x: 415.1, y: 634.8 - rightShift, size: 7.9 },
    metaLabel('Vessel / Voyage', 21.7, 624.6 - leftShift),
    metaLabel(':', 127.5, 624.6 - leftShift),
    { text: data.vesselFlight || '', x: 134.2, y: 624.6 - leftShift, size: 7.9 },
    metaLabel('ETD', 301.5, 624.6 - rightShift),
    metaLabel(':', 408.5, 624.6 - rightShift),
    { text: data.etd || '', x: 415.1, y: 624.6 - rightShift, size: 7.9 },
    metaLabel('Narration', 21.7, 614.5 - leftShift),
    metaLabel(':', 127.5, 614.5 - leftShift),
    metaLabel('ETA', 301.5, 614.5 - rightShift),
    metaLabel(':', 408.5, 614.5 - rightShift),
    { text: data.eta || '', x: 415.1, y: 614.5 - rightShift, size: 7.9 },
    metaLabel('Reference No.', 21.7, 586.2 - leftShift),
    metaLabel(':', 127.5, 586.2 - leftShift),
    { text: data.referenceNo || '', x: 134.2, y: 586.2 - leftShift, size: 7.9 },
    metaLabel('Currency', 301.5, 586.2 - rightShift),
    metaLabel(':', 408.5, 586.2 - rightShift),
    { text: data.currencyCode || '', x: 415.1, y: 586.2 - rightShift, size: 7.9 },
    metaLabel('IGM No.', 21.7, 576 - leftShift),
    metaLabel(':', 127.5, 576 - leftShift),
    { text: data.igmNo || '', x: 134.2, y: 576 - leftShift, size: 7.9 },
    metaLabel('INCO Terms', 301.5, 576 - rightShift),
    metaLabel(':', 408.5, 576 - rightShift),
    { text: data.incoterm || '', x: 415.1, y: 576 - rightShift, size: 7.9 },
    metaLabel('Remarks', 21.7, 564.1 - leftShift),
    { text: data.remarks || '', x: 136.5, y: 564.1 - leftShift, size: 7.9 },
    ...(containerOneLine
      ? [{ text: containerJoined, x: 18.4, y: 542.2, size: 6.1 }]
      : containerLines.flatMap((ctn, index) =>
          wrapStackLines(
            [ctn],
            18.4,
            545.2 - index * 5.3,
            5.5,
            5.4,
            78,
            1,
          ),
        )),
    { text: data.containerType || cargo[1] || '', x: 105.8, y: 541, size: 7.9 },
    { text: data.pieces || cargo[2] || '', x: 222, y: 541, size: 7.9 },
    { text: data.grossWeight || cargo[3] || '', x: 381.4, y: 541, size: 7.9 },
    { text: data.measurement || cargo[4] || '', x: 455.1, y: 541, size: 7.9 },
    ...chargeFields,
    numeric(data.total || '', 542.4, 348.8, 8.5),
    numeric(data.tax || '', 552.6, 372.5),
    { text: 'Beneficiary Name:', x: 16.6, y: 269.1, size: 7.9 },
    { text: data.bankAccountName || '', x: 110, y: 269.1, size: 7.9 },
    { text: data.bankName || '', x: 90, y: 259.4, size: 7.9 },
    numeric(data.bankAccountNumber || '', 90, 249.8),
    numeric(data.bankIban || '', 90, 240.2),
    numeric(data.bankSwift || '', 90, 230.6),
    { text: bankAddress, x: 90, y: 221, size: 7.9 },
    { text: pdfSafe(TERMS[0]), x: 16.6, y: 319.9, size: 7.9 },
    { text: pdfSafe(TERMS[1]), x: 16.6, y: 303, size: 7.9 },
  ];
}
