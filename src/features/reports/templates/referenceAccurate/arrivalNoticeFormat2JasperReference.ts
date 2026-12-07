import type { InvoiceFormatPdfData } from '../../utils/invoiceFormatToInvoicePdfModel';
import type { PlacedText } from './drawReferenceForm';
import { pdfSafe, wrapStackLines } from './drawReferenceForm';

/** Format-2 Cargo Arrival Notice Jasper. Pin: arrival-notice-report-format-2-cargo-arrival-notice-jasper.pdf, 595×842. */
export const ARRIVAL_JASPER_FORMAT2_REFERENCE_CODE =
  'ARRIVAL_NOTICE_REPORT_FORMAT_2_CARGO_ARRIVAL_NOTICE_JASPER';
export const ARRIVAL_JASPER_FORMAT2_REFERENCE_FILE =
  'arrival-notice-report-format-2-cargo-arrival-notice-jasper.pdf';

const LABELS = new Set([
  'CARGO ARRIVAL NOTICE',
  'Attention: Ocean Import - Shipping Dept.',
  'Please come before 12:30pm or after 2:00pm',
  'Shipper',
  'Consignee',
  'Notify 1',
  'MBL No.',
  'HBL No.',
  'ETD',
  'ETA',
  'Vessel / Voyage No.',
  'Port of Loading',
  'Port of Discharge',
  'Final Destination',
  'Gross Weight',
  'Measurement',
  'No. of Pcs',
  'Freight',
  'BL Status',
  'Service Type',
  'Shipment No.',
  'Item / Line No.',
  'CFS',
  'Marks',
  'Container No.',
  'Type',
  'Seal',
  'Commodity Desc',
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
  ':',
  '1. Kindly contact our Imports Department/Customer Service for Actual Arrival.',
  '2. D.O Counter Timings - 10.00am to 01.00pm & 02.00pm to 4.30pm.',
  '4. Partial Payments are not acceptable.',
  '5. Free Days FCL- 5 Days (NON-DG), 3 Days (DG or IMCO)/ LCL - 5 Days Free Days',
  '6. After Free days storage charges applicable',
  'This is a computer generated document and hence requires no signature',
  'Printed By :',
  'Printed Date :',
  'Page 1',
  'of 1',
]);

/** Pin Helvetica-Bold labels + charge headers (ArialUnicode in face, bold on pin). */
const BOLD_LABELS = new Set([
  'CARGO ARRIVAL NOTICE',
  'Shipper',
  'Consignee',
  'Notify 1',
  'MBL No.',
  'HBL No.',
  'ETD',
  'ETA',
  'Vessel / Voyage No.',
  'Port of Loading',
  'Port of Discharge',
  'Final Destination',
  'Gross Weight',
  'Measurement',
  'No. of Pcs',
  'Freight',
  'BL Status',
  'Service Type',
  'Shipment No.',
  'Item / Line No.',
  'CFS',
  'Marks',
  'Container No.',
  'Type',
  'Seal',
  'Commodity Desc',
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

export function keepArrivalJasperFormat2Label(text: string): boolean {
  return LABELS.has(text);
}

export function arrivalFormat2HeadingBold(text: string, _size: number): boolean {
  return BOLD_LABELS.has(text);
}

export function arrivalFormat2LabelX(text: string, x: number): number {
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

const PARTY_COL_WIDTH = 270;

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

export function arrivalJasperFormat2Fields(data: InvoiceFormatPdfData): PlacedText[] {
  const cargo = data.tableRows?.[0] || [];
  const company = pdfSafe(data.companyName || '');
  const finalDestination =
    data.placeOfDelivery || data.portOfDischarge || data.pod || '';
  const freight = data.incoterm || data.freightPayableAt || data.freightTermsNote || '';
  const serviceType = data.loadType || '';
  const marks = data.marks || '';
  const commodity = data.commodity || cargo[3] || '';
  const pieces = data.pieces || cargo[4] || '';
  const weight = data.grossWeight || cargo[5] || '';
  const volume = data.measurement || cargo[6] || '';

  const chargeFields: PlacedText[] = [];
  (data.lines || []).slice(0, 6).forEach((line, index) => {
    const y = 390.5 - index * 13;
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

  return [
    ...wrapStackLines(data.shipperLines, 23, 666.5, 7, 9.2, PARTY_COL_WIDTH, 5),
    ...wrapStackLines(data.consigneeLines, 23, 604.5, 7, 9.2, PARTY_COL_WIDTH, 5),
    ...wrapStackLines(data.notifyLines, 23, 539.5, 7, 9.2, PARTY_COL_WIDTH, 5),
    { text: data.mawbNo || data.referenceNo || '', x: 386, y: 675.7, size: 7 },
    { text: data.hblNo || '', x: 386, y: 664.7, size: 7 },
    { text: data.etd || '', x: 386, y: 653.7, size: 7 },
    { text: data.eta || '', x: 386, y: 642.7, size: 7 },
    { text: data.vesselFlight || '', x: 386, y: 631.7, size: 7 },
    ...wrapStackLines([data.pol || data.portOfLoading || ''], 386, 620.7, 7, 9, 185, 2),
    ...wrapStackLines([data.pod || data.portOfDischarge || ''], 386, 609.7, 7, 9, 185, 2),
    ...wrapStackLines([finalDestination], 386, 598.7, 7, 9, 185, 2),
    { text: weight, x: 386, y: 587.7, size: 7 },
    { text: volume, x: 386, y: 576.7, size: 7 },
    { text: pieces, x: 386, y: 565.7, size: 7 },
    { text: freight, x: 386, y: 554.7, size: 7 },
    { text: serviceType, x: 386, y: 531.7, size: 7 },
    { text: data.shipmentNumber || '', x: 386, y: 520.7, size: 7 },
    { text: data.referenceNo || '', x: 386, y: 509.7, size: 7 },
    ...wrapStackLines([marks], 23, 473.5, 7, 9, 540, 2),
    { text: data.containerNo || cargo[0] || '', x: 21, y: 437.1, size: 7 },
    { text: data.containerType || cargo[1] || '', x: 120.7, y: 437.1, size: 7 },
    { text: data.sealNo || cargo[2] || '', x: 186.8, y: 437.1, size: 7 },
    ...wrapStackLines([commodity], 288.3, 437.1, 7, 9, 150, 2),
    { text: pieces, x: 446.3, y: 437.1, size: 7 },
    { text: weight, x: 483, y: 437.1, size: 7 },
    { text: volume, x: 551.6, y: 437.1, size: 7 },
    { text: pieces, x: 444.7, y: 422.7, size: 7 },
    { text: weight, x: 478, y: 422.7, size: 7 },
    { text: volume, x: 548.5, y: 422.7, size: 7 },
    ...chargeFields,
    { text: data.total || '', x: 541.9, y: 349.9, size: 8, align: 'right' },
    {
      // Pin term-3 baseline (face FRESA cheque is stripped — restamp org name here).
      text: company ? `3. Cheque in favor of "${company}".` : '',
      x: 23,
      y: 303.3,
      size: 8,
    },
    { text: pdfSafe(data.printedBy || ''), x: 78, y: 23.1, size: 7 },
    { text: pdfSafe(data.printedDate || ''), x: 310, y: 23.1, size: 7 },
  ];
}
