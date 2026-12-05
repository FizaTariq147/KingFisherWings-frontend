import type { InvoiceFormatPdfData } from '../../utils/invoiceFormatToInvoicePdfModel';
import type { PlacedText } from './drawReferenceForm';
import { stackLines } from './drawReferenceForm';

/** FCL quotation. Reference: fcl-quotation-report-format.pdf, 594×841.9 pt, 1 page. */
export const FCL_QUOTATION_REFERENCE_CODE = 'FCL_QUOTATION_REPORT_FORMAT';
export const FCL_QUOTATION_REFERENCE_FILE = 'fcl-quotation-report-format.pdf';

const LABELS = new Set([
  'FCL QUOTATION',
  '1/1',
  'To :',
  'Dear Sir,',
  'While thanking you for giving us an opportunity to quote for you requirement. Please find below our commercial proposal',
  'Quotation No :',
  'Quotation Validity :',
  'Origin :',
  'Port of Loding :',
  'Port of Discharge :',
  'Final Destination :',
  'Movement Type :',
  'Transit Time :',
  'PP/CC :',
  'Frequency :',
  'Remarks :',
  'Container Details',
  'Container',
  'No. of Containers',
  'Type',
  'Description',
  'Pkgs',
  'Volume',
  'Net Weight',
  'Gross Weight',
  'Volume Weight',
  'Charges',
  'Charge',
  'Unit',
  'Qty Currency',
  'Ex.Rate',
  'Amount/Unit',
  'FCY',
  'Amount',
  'Taxable',
  'Tax Group Tax Amount Total Amount',
  'Total :',
  'Terms & Conditions',
  '1. Rates Based On Prevailing Market Conditions. Any General Rate Increase Implemented By The Carriers At Time Of Shipmen',
  '2. Quote is Valid Only For Declared Dimensions And May Change If Actual Dimension Differ.',
  '3. Local Handling Charges Are Based On The Actual / Port / Government / Customs Tariff.',
  '4. Terms Are Applicable As Per Bill Of Lading / Air Way Bill.',
  'Thanks & Regards',
  'Sales Team',
]);

/** Long pin lines are often truncated mid-word in the measured face — match by prefix. */
const LABEL_PREFIXES = [...LABELS].filter((label) => label.length >= 36);

export function keepFclQuotationLabel(text: string): boolean {
  const cleaned = String(text || '').trim();
  if (!cleaned || /[<>]/.test(cleaned)) return false;
  // Colorful footer is restamped in white — never redraw pin User/date as black ink.
  if (/^User\s*:/i.test(cleaned)) return false;
  if (LABELS.has(cleaned)) return true;
  return LABEL_PREFIXES.some(
    (label) => cleaned.startsWith(label.slice(0, 36)) || label.startsWith(cleaned.slice(0, 36)),
  );
}

/** Banner title weight — pin draws FCL QUOTATION @ ~11.9pt bold on the cyan band. */
export function fclQuotationHeadingBold(text: string, size: number): boolean {
  return /^FCL\s+QUOTATION$/i.test(text) && size >= 10;
}

export function fclQuotationFields(data: InvoiceFormatPdfData): PlacedText[] {
  const party = data.billToName
    ? [data.billToName, ...(data.consigneeLines || [])]
    : data.consigneeLines;
  const quoteNo = [data.quotationNumber || data.invoiceNumber, data.invoiceDate]
    .filter(Boolean)
    .join(' / ');
  const chargeLines = data.lines || [];
  const chargeRowH =
    chargeLines.length <= 1
      ? 20
      : Math.min(20, Math.max(11, Math.floor(110 / Math.max(chargeLines.length, 1))));
  const chargeFields: PlacedText[] = [];
  chargeLines.forEach((line, index) => {
    const y = 454.5 - index * chargeRowH;
    chargeFields.push(
      { text: line.description || '', x: 22, y, size: 7.9 },
      { text: line.qty || '', x: 197.1, y, size: 7.9 },
      { text: data.currencyCode || '', x: 213.2, y, size: 7.9 },
      { text: line.rate || '', x: 304.5, y, size: 7.9 },
      { text: line.amount || '', x: 560, y, size: 7.9, align: 'right' },
    );
  });
  const chargeTotalY = 454.5 - Math.max(chargeLines.length, 1) * chargeRowH - 8;

  // Pin colorful footer @ y≈35 (fills @28.8 h=17): white User | date | Powered by.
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
  const footer: PlacedText[] = [];
  const userLine = user && !/fresa/i.test(user) ? `User : ${user}` : 'User :';
  footer.push({
    text: userLine.slice(0, 48),
    x: 20,
    y: 35,
    size: 6.8,
    color: 'white',
  });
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

  return [
    ...stackLines(party, 22, 718.5, 7.9, 9.1, 5),
    // Measured face truncates the intro mid-sentence after "proposal ".
    { text: 'for your kind perusal.', x: 22, y: 633.6, size: 7.9 },
    { text: quoteNo, x: 128, y: 620.1, size: 7.9 },
    { text: data.validUntil || '', x: 408.9, y: 620.1, size: 7.9 },
    { text: data.pol || '', x: 128, y: 609.9, size: 7.9 },
    { text: data.pol || '', x: 408.9, y: 609.9, size: 7.9 },
    { text: data.pod || '', x: 128, y: 599.8, size: 7.9 },
    { text: data.pod || '', x: 408.9, y: 599.8, size: 7.9 },
    { text: data.commodity || '', x: 128, y: 569.2, size: 7.9 },
    ...chargeFields,
    { text: data.total || '', x: 560, y: chargeTotalY, size: 8.5, align: 'right' },
    ...footer,
  ];
}
