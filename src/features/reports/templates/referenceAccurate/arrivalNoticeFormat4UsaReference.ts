import type { InvoiceFormatPdfData } from '../../utils/invoiceFormatToInvoicePdfModel';
import type { PlacedText } from './drawReferenceForm';
import { pdfSafe, wrapStackLines } from './drawReferenceForm';

export const ARRIVAL_NOTICE_USA_FORMAT4_REFERENCE_CODE =
  'ARRIVAL_NOTICE_REPORT_FORMAT_4_ARRIVAL_NOTICE_USA';

const LABELS = new Set([
  'ARRIVAL NOTICE & INVOICE',
  'To (or Consignee)',
  'Invoice No.',
  'Invoice Date',
  'Prepared By',
  "Preparer's Email",
  'MBL No. (or Carrier BL)',
  'File No.',
  'Shipper (s)',
  'HBL No.(s)',
  'AMS No.(s)',
  'Carrier',
  'Tracking Website',
  'Notify Party or Broker',
  'Vessel Name (arriving)',
  'Voyage Number',
  'Port of Discharge',
  'ETA Port of Discharge',
  'Custom Clearance Location',
  'Final Place of Delivery',
  'ETA Final Place of Delivery',
  'Port of Loading (Origin):',
  'Place of Receipt (Origin)',
  'Customs Firms Code',
  'IT Number',
  'IT Date',
  'Freight and',
  'Terminal Location',
  'Port of IT',
  'IT Destination',
  'Service Type',
  'Delivery Type',
  'Container Return Depot',
  'Last Free Date (LFD)',
  'General Order( G.O.) Date',
  'Important Remarks',
  'Pickup No',
  'Load No',
  'Freight Terms',
  'BL Requirements',
  'Description of Goods',
  'No. of Packages',
  'Marks & Nos/ Container No. (s)',
  'Gross Weight',
  'Measurement',
  'Total :',
  'Particulars/Charges',
  'Basis',
  'Amount (',
  'USD',
  ')',
  '*** TOTAL DUE (',
  ')***',
  'Printed By :',
  'Printed Date :',
  'Page 1',
  'of 1',
]);

const BOLD_LABELS = new Set([
  'ARRIVAL NOTICE & INVOICE',
  'To (or Consignee)',
  'Invoice No.',
  'Invoice Date',
  'Prepared By',
  "Preparer's Email",
  'MBL No. (or Carrier BL)',
  'File No.',
  'Shipper (s)',
  'HBL No.(s)',
  'AMS No.(s)',
  'Carrier',
  'Tracking Website',
  'Notify Party or Broker',
  'Vessel Name (arriving)',
  'Voyage Number',
  'Port of Discharge',
  'ETA Port of Discharge',
  'Custom Clearance Location',
  'Final Place of Delivery',
  'ETA Final Place of Delivery',
  'Port of Loading (Origin):',
  'Place of Receipt (Origin)',
  'Customs Firms Code',
  'IT Number',
  'IT Date',
  'Freight and',
  'Terminal Location',
  'Port of IT',
  'IT Destination',
  'Service Type',
  'Delivery Type',
  'Container Return Depot',
  'Last Free Date (LFD)',
  'General Order( G.O.) Date',
  'Important Remarks',
  'Pickup No',
  'Load No',
  'Freight Terms',
  'BL Requirements',
  'Description of Goods',
  'No. of Packages',
  'Marks & Nos/ Container No. (s)',
  'Gross Weight',
  'Measurement',
  'Total :',
  'Particulars/Charges',
  'Basis',
  'Amount (',
  'USD',
  ')',
  '*** TOTAL DUE (',
  ')***',
]);

export function keepArrivalNoticeUsaFormat4Label(text: string): boolean {
  return LABELS.has(text) || text.startsWith('*** TOTAL DUE (');
}

export function arrivalNoticeUsaFormat4HeadingBold(text: string): boolean {
  return BOLD_LABELS.has(text) || text.startsWith('*** TOTAL DUE (');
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

function vesselName(data: InvoiceFormatPdfData): string {
  const raw = String(data.vesselFlight || '').trim();
  if (!raw) return '';
  const parts = raw.split('/');
  return pdfSafe(parts[0] || raw);
}

function voyageNo(data: InvoiceFormatPdfData): string {
  const raw = String(data.vesselFlight || '').trim();
  if (!raw.includes('/')) return '';
  return pdfSafe(raw.split('/').slice(1).join('/').trim());
}

export function arrivalNoticeUsaFormat4Fields(data: InvoiceFormatPdfData): PlacedText[] {
  const cargo = data.tableRows?.[0] || [];
  const consignee = data.consigneeLines || [];
  const shipper = data.shipperLines || [];
  const notify = data.notifyLines || [];
  const company = pdfSafe(data.companyName || '');
  const pol = data.pol || data.portOfLoading || '';
  const pod = data.pod || data.portOfDischarge || '';
  const receipt = data.placeOfReceipt || '';
  const delivery = data.placeOfDelivery || pod;
  const pieces = data.pieces || cargo[1] || '';
  const weight = data.grossWeight || cargo[3] || '';
  const volume = data.measurement || cargo[4] || '';
  const commodity = data.commodity || cargo[0] || '';
  const container = [data.containerNo || cargo[2] || '', data.containerType || '']
    .filter(Boolean)
    .join('-');
  const seal = data.sealNo || '';
  const freightTerms = data.incoterm || data.freightPayableAt || '';
  const clearance = data.freightPayableAt || '';
  const remarks = data.marks || '';

  const chargeFields: PlacedText[] = [];
  (data.lines || []).slice(0, 6).forEach((line, index) => {
    const y = 280 - index * 12;
    chargeFields.push(
      ...wrapStackLines([line.description || ''], 299.3, y, 7, 8.5, 160, 1),
      { text: localAmountOf(line), x: 571, y, size: 7, align: 'right' },
    );
  });

  return [
    ...wrapStackLines(consignee, 21.4, 716.1, 7, 9, 260, 4),
    { text: data.invoiceNumber || data.jobNumber || data.shipmentNumber || '', x: 299.3, y: 715.3, size: 7 },
    { text: data.invoiceDate || '', x: 436.9, y: 715.3, size: 7 },
    { text: pdfSafe(data.printedBy || '').split('@')[0] || '', x: 299.3, y: 693.3, size: 7 },
    { text: pdfSafe(data.printedBy || data.companyEmail || ''), x: 436.9, y: 693.3, size: 7 },
    { text: data.mawbNo || '', x: 299.3, y: 671.3, size: 7 },
    { text: data.shipmentNumber || data.jobNumber || '', x: 436.9, y: 671.3, size: 7 },
    ...wrapStackLines(shipper, 21.4, 650.1, 7, 9, 260, 4),
    { text: data.hblNo || '', x: 299.3, y: 650.1, size: 7 },
    { text: data.referenceNo || '', x: 436.9, y: 650.1, size: 7 },
    { text: data.carrier || '', x: 299.3, y: 594.1, size: 7 },
    ...wrapStackLines([data.companyWeb || ''], 436.9, 595.8, 6, 7.5, 130, 3),
    ...wrapStackLines(notify, 21.4, 582.8, 7, 8.6, 260, 4),
    { text: vesselName(data), x: 299.3, y: 562.3, size: 7 },
    { text: voyageNo(data), x: 436.9, y: 562.3, size: 7 },
    ...wrapStackLines([pod], 299.3, 540.3, 7, 8.5, 132, 2),
    { text: data.eta || '', x: 436.9, y: 540.3, size: 7 },
    ...wrapStackLines([clearance], 21.4, 519, 7, 8.5, 260, 2),
    ...wrapStackLines([delivery], 299.3, 517.3, 7, 8.5, 132, 2),
    { text: data.eta || '', x: 436.9, y: 517.3, size: 7 },
    ...wrapStackLines([pol], 299.3, 495.3, 7, 8.5, 132, 2),
    ...wrapStackLines([receipt], 436.9, 495.3, 7, 8.5, 80, 2),
    ...wrapStackLines([clearance], 21.4, 452.7, 7, 8.5, 260, 2),
    { text: data.loadType || '', x: 299.3, y: 429.3, size: 7 },
    ...wrapStackLines([remarks], 21.4, 384.9, 7, 8.5, 260, 2),
    {
      text: freightTerms ? (freightTerms.startsWith('Freight') ? freightTerms : `Freight ${freightTerms}`) : '',
      x: 299.3,
      y: 361.3,
      size: 7,
    },
    {
      text: data.shipmentNumber || data.referenceNo || data.hblNo ? 'CREATED' : '',
      x: 436.9,
      y: 361.3,
      size: 7,
    },
    ...wrapStackLines([commodity], 21.4, 336.2, 7, 8.5, 200, 2),
    { text: pieces, x: 275.7, y: 336.2, size: 7 },
    { text: container, x: 291.4, y: 336.2, size: 7 },
    { text: seal ? 'SEAL NO:' : '', x: 291.4, y: 327.2, size: 7 },
    { text: seal, x: 291.4, y: 317.7, size: 7 },
    { text: weight, x: 466.9, y: 336.2, size: 7 },
    { text: volume, x: 550.5, y: 336.2, size: 7 },
    { text: pieces, x: 274, y: 306.2, size: 7 },
    { text: weight, x: 461.9, y: 306.2, size: 7 },
    { text: volume, x: 547.4, y: 306.2, size: 7 },
    ...chargeFields,
    {
      text: '1. Kindly contact our Imports Department/Customer Service for Actual Arrival.',
      x: 30.1,
      y: 287.2,
      size: 7,
    },
    {
      text: '2. D.O Counter Timings - 10.00am to 01.00pm & 02.00pm to 4.30pm.',
      x: 30.1,
      y: 276.6,
      size: 7,
    },
    {
      text: company ? `3. Cheque in favor of "${company}".` : '3. Cheque in favor of organization.',
      x: 30.1,
      y: 267.6,
      size: 7,
    },
    {
      text: '4. Partial Payments are not acceptable.',
      x: 30.1,
      y: 258.6,
      size: 7,
    },
    {
      text: '5. Free Days FCL- 5 Days (NON-DG), 3 Days (DG or IMCO)/ LCL - 5 Days Free',
      x: 30.1,
      y: 249.6,
      size: 7,
    },
    { text: 'Days', x: 30.1, y: 240.6, size: 7 },
    {
      text: '6. After Free days storage charges applicable',
      x: 30.1,
      y: 231.6,
      size: 7,
    },
    {
      text: data.total ? '*** TOTAL DUE (USD )***' : '',
      x: 362.4,
      y: 243.4,
      size: 8,
      bold: true,
    },
    { text: data.total || '', x: 571, y: 242.4, size: 7, align: 'right' },
    { text: 'Printed Date :', x: 245.2, y: 27.6, size: 7 },
    { text: pdfSafe(data.printedBy || ''), x: 65.1, y: 27.6, size: 7 },
    { text: pdfSafe(data.printedDate || ''), x: 295, y: 27.6, size: 7 },
    { text: 'Powered By : KingFisher Wings', x: 400, y: 27.6, size: 7 },
  ];
}
