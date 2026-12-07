import type { InvoiceFormatPdfData } from '../../utils/invoiceFormatToInvoicePdfModel';
import type { PlacedText } from './drawReferenceForm';
import { pdfSafe, wrapStackLines } from './drawReferenceForm';

export const ARRIVAL_NOTICE_USA_REFERENCE_CODE = 'ARRIVAL_NOTICE_REPORT_FORMAT_3_ARRIVAL_NOTICE_USA';

const LABELS = new Set([
  'ARRIVAL NOTICE / FREIGHT BILL',
  'TO',
  'HOUSE B/L NO.',
  'EXPORT MANIFEST NO.',
  'IMPORT HOUSE DOC. NO.',
  'IMPORT FILE NO.',
  'MASTER B/L NO.',
  'AMS REF NO.',
  'BROKER',
  'DOCUMENT NO.',
  'ISF NO.',
  'CARRIER',
  'VESSEL / VOYAGE',
  'PORT OF LOADING',
  'PLACE OF RECEIPT',
  'SHIPPER',
  'PORT OF DISCHARGE',
  'ETD',
  'ETA POD',
  'NOTIFY PARTY',
  'FINAL PLACE OF DELIVERY',
  'ETA FINAL PLACE OF DELIVERY',
  'FREIGHT LOCATION',
  'LAST FREE DATE',
  'G.O. DATE',
  'I.T. No.',
  'I.T. DATE',
  'I.T. City',
  'I.T. DESTINATION',
  'SERVICE TYPE',
  'DELIVERY MODE',
  'REMARKS',
  'PICK UP NO.',
  'LOAD NO.',
  'TERMS',
  'Container No.',
  'Type',
  'Actual Seal',
  'Commodity Desc',
  'No of Pcs',
  'No of Pallet',
  'G.Wt.(KGS)',
  'G.Wt.(LBS)',
  'Vol. (CBM)',
  'Vol.(CFT)',
  'Total :',
  'Charge Description',
  'Amount',
  // Terms are fragmented on the pin face — stamp complete lines in fields instead.
  'Printed By :',
  'Page 1',
  'of 1',
]);

const BOLD_LABELS = new Set([
  'ARRIVAL NOTICE / FREIGHT BILL',
  'TO',
  'HOUSE B/L NO.',
  'EXPORT MANIFEST NO.',
  'IMPORT HOUSE DOC. NO.',
  'IMPORT FILE NO.',
  'MASTER B/L NO.',
  'AMS REF NO.',
  'BROKER',
  'DOCUMENT NO.',
  'ISF NO.',
  'CARRIER',
  'VESSEL / VOYAGE',
  'PORT OF LOADING',
  'PLACE OF RECEIPT',
  'SHIPPER',
  'PORT OF DISCHARGE',
  'ETD',
  'ETA POD',
  'NOTIFY PARTY',
  'FINAL PLACE OF DELIVERY',
  'ETA FINAL PLACE OF DELIVERY',
  'FREIGHT LOCATION',
  'LAST FREE DATE',
  'G.O. DATE',
  'I.T. No.',
  'I.T. DATE',
  'I.T. City',
  'I.T. DESTINATION',
  'SERVICE TYPE',
  'DELIVERY MODE',
  'REMARKS',
  'PICK UP NO.',
  'LOAD NO.',
  'TERMS',
  'Container No.',
  'Type',
  'Actual Seal',
  'Commodity Desc',
  'No of Pcs',
  'No of Pallet',
  'G.Wt.(KGS)',
  'G.Wt.(LBS)',
  'Vol. (CBM)',
  'Vol.(CFT)',
  'Total :',
  'Charge Description',
  'Amount',
  '*** TOTAL DUE (',
]);

export function keepArrivalNoticeUsaLabel(text: string): boolean {
  return LABELS.has(text) || text.startsWith('*** TOTAL DUE (');
}

export function arrivalNoticeUsaHeadingBold(text: string): boolean {
  return BOLD_LABELS.has(text) || text.startsWith('*** TOTAL DUE (');
}

export function arrivalNoticeUsaLabelX(text: string, x: number): number {
  if (
    text.startsWith('1. Kindly contact our Imports Department') ||
    text.startsWith('4. Partial Payments are not acceptable') ||
    text.startsWith('6. After Free days storage charges applicable')
  ) {
    return 32;
  }
  return x;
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

function brokerLines(data: InvoiceFormatPdfData): string[] {
  return [
    data.companyName,
    data.companyAddress,
    [data.companyPhone ? `PHONE: ${data.companyPhone}` : '', data.companyEmail ? `EMAIL: ${data.companyEmail}` : '']
      .filter(Boolean)
      .join(' '),
  ]
    .map((v) => pdfSafe(v || ''))
    .filter(Boolean);
}

function weightLbs(kgText: string): string {
  const num = Number(String(kgText || '').replace(/,/g, '').replace(/[^\d.]/g, ''));
  if (!Number.isFinite(num)) return '';
  return (num * 2.20462262).toLocaleString('en-US', {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  });
}

function volumeCft(cbmText: string): string {
  const num = Number(String(cbmText || '').replace(/,/g, '').replace(/[^\d.]/g, ''));
  if (!Number.isFinite(num)) return '';
  return (num * 35.3146667).toLocaleString('en-US', {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  });
}

export function arrivalNoticeUsaFields(data: InvoiceFormatPdfData): PlacedText[] {
  const cargo = data.tableRows?.[0] || [];
  const consignee = data.consigneeLines || [];
  const notify = data.notifyLines || [];
  const shipper = data.shipperLines || [];
  const broker = brokerLines(data);
  const loadType = data.loadType || '';
  const finalDelivery = data.placeOfDelivery || data.portOfDischarge || data.pod || '';
  const pod = data.pod || data.portOfDischarge || '';
  const pol = data.pol || data.portOfLoading || '';
  const receipt = data.placeOfReceipt || '';
  const weight = data.grossWeight || cargo[6] || '';
  const weightLbsText = weightLbs(weight);
  const volume = data.measurement || cargo[8] || '';
  const volumeCftText = volumeCft(volume);
  const pieces = data.pieces || cargo[4] || '';
  const termsFreight = data.incoterm || data.freightPayableAt || '';
  const remarks = data.marks || '';

  const chargeFields: PlacedText[] = [];
  (data.lines || []).slice(0, 6).forEach((line, index) => {
    const y = 340.3 - index * 12;
    chargeFields.push(
      ...wrapStackLines([line.description || ''], 299.3, y, 7, 8.5, 230, 1),
      { text: localAmountOf(line), x: 571, y, size: 7, align: 'right' },
    );
  });

  return [
    ...wrapStackLines(consignee, 21.4, 715.3, 7, 8.4, 260, 4),
    { text: data.hblNo || '', x: 299.3, y: 715.3, size: 7 },
    { text: data.shipmentNumber || '', x: 437.9, y: 715.3, size: 7 },
    { text: data.referenceNo || '', x: 299.3, y: 693.3, size: 7 },
    { text: data.jobNumber || data.shipmentNumber || '', x: 437.9, y: 693.3, size: 7 },
    { text: data.mawbNo || '', x: 299.3, y: 671.3, size: 7 },
    ...wrapStackLines(broker, 21.4, 649.8, 7, 8.4, 260, 5),
    { text: data.carrier || '', x: 299.3, y: 627.3, size: 7 },
    { text: data.vesselFlight || '', x: 299.3, y: 605.2, size: 7 },
    ...wrapStackLines([pol], 299.3, 583.3, 7, 8.4, 132, 2),
    ...wrapStackLines([receipt], 436.9, 583.3, 7, 8.4, 80, 2),
    ...wrapStackLines(shipper, 21.4, 561.3, 7, 8.4, 260, 3),
    ...wrapStackLines([pod], 299.3, 561.3, 7, 8.4, 132, 2),
    { text: data.etd || '', x: 436.9, y: 561.3, size: 7 },
    { text: data.eta || '', x: 509.9, y: 561.3, size: 7 },
    ...wrapStackLines(notify, 21.4, 539.2, 7, 8.4, 260, 3),
    ...wrapStackLines([finalDelivery], 299.3, 539.2, 7, 8.4, 132, 2),
    { text: data.eta || '', x: 436.9, y: 539.2, size: 7 },
    ...wrapStackLines([data.freightPayableAt || ''], 21.4, 517.2, 7, 8.4, 260, 2),
    { text: loadType, x: 299.3, y: 451.3, size: 7 },
    ...wrapStackLines([remarks], 21.4, 428.1, 7, 8.4, 260, 2),
    { text: data.containerNo || cargo[0] || '', x: 21.4, y: 381.2, size: 7 },
    { text: data.containerType || cargo[1] || '', x: 81.4, y: 381.2, size: 7 },
    { text: data.sealNo || cargo[2] || '', x: 141.4, y: 381.2, size: 7 },
    ...wrapStackLines([data.commodity || cargo[3] || ''], 191.3, 381.2, 7, 8.4, 132, 2),
    { text: pieces, x: 326, y: 381.2, size: 7 },
    { text: weight, x: 414.8, y: 381.2, size: 7 },
    { text: weightLbsText, x: 453.8, y: 381.2, size: 7 },
    { text: volume, x: 506.5, y: 381.2, size: 7 },
    { text: volumeCftText, x: 547.5, y: 381.2, size: 7 },
    { text: pieces, x: 337.8, y: 366.2, size: 7 },
    { text: weight, x: 409.8, y: 366.2, size: 7 },
    { text: weightLbsText, x: 449.4, y: 366.2, size: 7 },
    { text: volume, x: 503.5, y: 366.2, size: 7 },
    { text: volumeCftText, x: 547.5, y: 366.2, size: 7 },
    ...chargeFields,
    {
      text: termsFreight ? `√ Freight ${termsFreight}` : '',
      x: 315.6,
      y: 407,
      size: 7,
    },
    {
      text: data.shipmentNumber || data.referenceNo ? '√ CREATED' : '',
      x: 450.8,
      y: 407,
      size: 7,
    },
    // Pin stores terms as glyph crumbs — restamp complete lines at pin baselines.
    {
      text: '1. Kindly contact our Imports Department/Customer Service for Actual Arrival.',
      x: 31.1,
      y: 342.1,
      size: 7,
    },
    {
      text: '2. D.O Counter Timings - 10.00am to 01.00pm & 02.00pm to 4.30pm.',
      x: 31.1,
      y: 331.4,
      size: 7,
    },
    {
      text: pdfSafe(data.companyName || '')
        ? `3. Cheque in favor of "${pdfSafe(data.companyName || '')}".`
        : '3. Cheque in favor of organization.',
      x: 31.1,
      y: 322.4,
      size: 7,
    },
    {
      text: '4. Partial Payments are not acceptable.',
      x: 31.1,
      y: 313.4,
      size: 7,
    },
    {
      text: '5. Free Days FCL- 5 Days (NON-DG), 3 Days (DG or IMCO)/ LCL - 5 Days Free',
      x: 31.1,
      y: 304.3,
      size: 7,
    },
    { text: 'Days', x: 31.1, y: 295.3, size: 7 },
    {
      text: '6. After Free days storage charges applicable',
      x: 31.1,
      y: 286.3,
      size: 7,
    },
    {
      text: data.total ? `*** TOTAL DUE (USD )***` : '',
      x: 401.5,
      y: 303.6,
      size: 8,
      bold: true,
    },
    { text: data.total || '', x: 571, y: 303.6, size: 7, align: 'right' },
    // Footer labels (pin "Printed Date :07" / Fresa Powered By are not kept).
    { text: 'Printed Date :', x: 245.2, y: 30.8, size: 7 },
    { text: pdfSafe(data.printedBy || ''), x: 63, y: 30.8, size: 7 },
    { text: pdfSafe(data.printedDate || ''), x: 295, y: 30.8, size: 7 },
    { text: 'Powered By : KingFisher Wings', x: 400, y: 30.8, size: 7 },
  ];
}
