import type { InvoiceFormatPdfData } from '../../utils/invoiceFormatToInvoicePdfModel';
import type { PlacedText } from './drawReferenceForm';
import { pdfSafe, wrapStackLines } from './drawReferenceForm';

/** Cargo arrival notice Jasper. Reference: arrival-notice-report-format-1-cargo-arrival-notice-jasper.pdf, 595×842 pt. */
export const ARRIVAL_JASPER_REFERENCE_CODE = 'ARRIVAL_NOTICE_REPORT_FORMAT_1_CARGO_ARRIVAL_NOTICE_JASPER';
export const ARRIVAL_JASPER_REFERENCE_FILE =
  'arrival-notice-report-format-1-cargo-arrival-notice-jasper.pdf';

const LABELS = new Set([
  'ARRIVAL NOTICE',
  'Attention: Ocean Import - Shipping Dept.',
  'Please come before 12:30pm or after 2:00pm',
  'Shipper',
  'Consignee',
  'Notify 1',
  'MBL No.',
  'HBL No.',
  'ETD / ETA',
  'Vessel / Voyage No.',
  'Port of Loading',
  'Port of Discharge',
  'Final Destination',
  'Gross Weight',
  'Measurement',
  'No. of Pcs',
  'Freight',
  'BL Status',
  'Goods Available At',
  'Shipment No.',
  'Marks',
  'Description of Goods',
  'Container No.',
  'Type',
  'Actual Seal',
  'Commodity Desc',
  'No. of Pcs',
  'No. of',
  'Pallets',
  'G.Weight',
  'Volume',
  'Total :',
  'Charge Description',
  'Qty',
  'Currency',
  'Ex.Rate',
  'Amount/Qty',
  'FCY Amount',
  'Local Amount',
  'KGS',
  'CBM',
  ':',
  '1. Kindly contact our Imports Department/Customer Service for Actual Arrival.',
  '2. D.O Counter Timings - 10.00am to 01.00pm & 02.00pm to 4.30pm.',
  '4. Partial Payments are not acceptable.',
  '5. Free Days FCL- 5 Days (NON-DG), 3 Days (DG or IMCO)/ LCL - 5 Days Free Days',
  '6. After Free days storage charges applicable',
  'Yours faithfully ,',
  'Printed By :',
  'Printed Date :',
  'Page 1',
  'of 1',
]);

/** Pin Helvetica-Bold labels (measured face stores bold=0 for nearly all of these). */
const BOLD_LABELS = new Set([
  'ARRIVAL NOTICE',
  'Shipper',
  'Consignee',
  'Notify 1',
  'MBL No.',
  'HBL No.',
  'ETD / ETA',
  'Vessel / Voyage No.',
  'Port of Loading',
  'Port of Discharge',
  'Final Destination',
  'Gross Weight',
  'Measurement',
  'No. of Pcs',
  'Freight',
  'BL Status',
  'Goods Available At',
  'Shipment No.',
  'Marks',
  'Description of Goods',
  'Container No.',
  'Type',
  'Actual Seal',
  'Commodity Desc',
  'No. of',
  'Pallets',
  'G.Weight',
  'Volume',
  'Total :',
  'Charge Description',
  'Qty',
  'Currency',
  'Ex.Rate',
  'Amount/Qty',
  'FCY Amount',
  'Local Amount',
]);

export function keepArrivalJasperLabel(text: string): boolean {
  return LABELS.has(text);
}

/** Measured face bold flag is wrong — force pin Helvetica-Bold labels. */
export function arrivalHeadingBold(text: string, _size: number): boolean {
  return BOLD_LABELS.has(text);
}

/**
 * The measured face stores these notice lines at x=31.9 and "of 1" at x=539.9.
 * The pinned sample text is at x=23 and x=538. The face file is left unchanged.
 */
export function arrivalLabelX(text: string, x: number): number {
  if (
    text.startsWith('1. Kindly contact our Imports Department') ||
    text.startsWith('4. Partial Payments are not acceptable') ||
    text.startsWith('6. After Free days storage charges applicable')
  ) {
    return 23;
  }
  if (text === 'of 1') return 538;
  return x;
}

/** Left party column (~280pt) before the meta divider at x≈303. */
const PARTY_COL_WIDTH = 270;

function localAmountOf(line: {
  amount?: string;
  taxAmount?: string;
}): string {
  const amount = String(line.amount || '').replace(/,/g, '');
  const tax = String(line.taxAmount || '').replace(/,/g, '');
  const a = Number(amount);
  const t = Number(tax);
  if (!Number.isFinite(a)) return line.amount || '';
  if (!Number.isFinite(t) || t === 0) return line.amount || '';
  const sum = a + t;
  return sum.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function arrivalJasperFields(data: InvoiceFormatPdfData): PlacedText[] {
  const cargo = data.tableRows?.[0] || [];
  const etdEta = [data.etd, data.eta].filter(Boolean).join(' / ');
  const company = pdfSafe(data.companyName || '');
  const finalDestination =
    data.placeOfDelivery || data.portOfDischarge || data.pod || '';
  const freight = data.incoterm || data.freightPayableAt || data.freightTermsNote || '';
  const marks = data.marks || '';
  const commodity = data.commodity || cargo[3] || '';
  const pieces = data.pieces || cargo[4] || '';
  const weight = data.grossWeight || cargo[5] || '';
  const volume = data.measurement || cargo[6] || '';
  const pallets = cargo[7] || '';

  const chargeFields: PlacedText[] = [];
  (data.lines || []).slice(0, 6).forEach((line, index) => {
    const y = 387.5 - index * 13;
    const currency = line.currency || data.currencyCode || '';
    const amountQty = line.rate || line.amount || '';
    const fcy = line.amount || '';
    const local = localAmountOf(line);
    chargeFields.push(
      ...wrapStackLines([line.description || ''], 23, y, 7, 9, 185, 1),
      { text: line.qty || '', x: 217.8, y, size: 7 },
      { text: currency, x: 253.1, y, size: 7 },
      { text: amountQty || fcy ? '1.00000' : '', x: 315.1, y, size: 7 },
      { text: amountQty, x: 384.9, y, size: 7 },
      { text: fcy, x: 458.9, y, size: 7 },
      { text: local, x: 541.9, y, size: 7, align: 'right' },
    );
  });

  const printedBy = pdfSafe(data.printedBy || '');
  const printedDate = pdfSafe(data.printedDate || '');

  return [
    ...wrapStackLines(data.shipperLines, 23, 666.5, 7, 9.2, PARTY_COL_WIDTH, 5),
    ...wrapStackLines(data.consigneeLines, 23, 604.5, 7, 9.2, PARTY_COL_WIDTH, 5),
    ...wrapStackLines(data.notifyLines, 23, 539.5, 7, 9.2, PARTY_COL_WIDTH, 5),
    { text: data.mawbNo || data.referenceNo || '', x: 386, y: 675.7, size: 7 },
    { text: data.hblNo || '', x: 386, y: 664.7, size: 7 },
    { text: etdEta, x: 386, y: 653.7, size: 7 },
    { text: data.vesselFlight || '', x: 386, y: 641.7, size: 7 },
    ...wrapStackLines([data.pol || data.portOfLoading || ''], 386, 630.7, 7, 9, 185, 2),
    ...wrapStackLines([data.pod || data.portOfDischarge || ''], 386, 619.7, 7, 9, 185, 2),
    ...wrapStackLines([finalDestination], 386, 608.7, 7, 9, 185, 2),
    { text: weight, x: 386, y: 597.7, size: 7 },
    { text: volume, x: 386, y: 586.7, size: 7 },
    { text: pieces, x: 386, y: 575.7, size: 7 },
    { text: freight, x: 386, y: 564.7, size: 7 },
    // BL Status stays blank unless the record maps one (no invented CREATED).
    { text: data.shipmentNumber || '', x: 386, y: 541.7, size: 7 },
    // Goods Available At — blank when unmapped.
    ...wrapStackLines([marks], 23, 473.5, 7, 9, 260, 2),
    ...wrapStackLines([commodity], 302, 473.5, 7, 9, 260, 2),
    { text: data.containerNo || cargo[0] || '', x: 21, y: 432.1, size: 7 },
    { text: data.containerType || cargo[1] || '', x: 101, y: 432.1, size: 7 },
    { text: data.sealNo || cargo[2] || '', x: 161, y: 432.1, size: 7 },
    ...wrapStackLines([commodity], 231, 432.1, 7, 9, 130, 2),
    { text: pieces, x: 396.3, y: 432.1, size: 7 },
    { text: pallets, x: 445, y: 432.1, size: 7 },
    { text: weight, x: 483, y: 432.1, size: 7 },
    { text: volume, x: 551.6, y: 432.1, size: 7 },
    // Cargo total row mirrors pin totals when values exist.
    { text: pieces, x: 394.7, y: 417.7, size: 7 },
    { text: weight, x: 478, y: 417.7, size: 7 },
    { text: volume, x: 548.5, y: 417.7, size: 7 },
    ...chargeFields,
    { text: data.total || '', x: 541.9, y: 348.5, size: 8, align: 'right' },
    {
      text: company ? `3. Cheque in favor of "${company}".` : '',
      x: 23,
      y: 287,
      size: 8,
    },
    // Below signature rule @ y=213.5 (baseline must clear the stroke + ascent).
    { text: company, x: 29, y: 195, size: 9, bold: true },
    { text: printedBy, x: 78, y: 23.1, size: 7 },
    { text: printedDate, x: 250, y: 23.1, size: 7 },
  ];
}
