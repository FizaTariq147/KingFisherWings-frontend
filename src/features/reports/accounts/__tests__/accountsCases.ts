/** Eight data cases every routed Accounts format must survive. Neutral sample data only. */
import type { AccountsPdfData } from '../buildAccountsValues';

/** Unpaid invoices of the customer, printed only by the formats that list them. */
const unpaid = (n: number, currency = 'AED'): AccountsPdfData['outstanding'] => ({
  rows: Array.from({ length: n }, (_, i) => ({ date: '01-OCT-26', voucher: `INV/26/${String(i + 101).padStart(5, '0')}`, narration: `JOB NO. JOB/FE/10/26/${String(i + 101).padStart(5, '0')}`, currency, amount: '1,250,000.00', os: '1,250,000.00', days: '83' })),
  aging: { currency, os: '3,750,000.00', b1: '1,250,000.00', b3: '2,500,000.00' },
});

const base: AccountsPdfData = {
  entityBound: true, companyName: 'Test Logistics LLC', companyAddress: 'Unit 5, Airport Free Zone, Dubai, AE', companyPhone: '+971 4 000 0000', companyEmail: 'ops@example.com',
  invoiceNumber: 'INV/26/00029', jobNumber: 'JOB/FE/11/26/00029', billToLines: ['Sample Trading', 'House 33, Street 06, Sample City'], billToGstin: '100200300400003', billToPhone: '+92 300 0000000',
  consigneeLines: ['Sample Trading, House 33'], shipperLines: ['Sample Shipper, Street 1'], mblNo: 'MBL128932', hblNo: 'HBL98630', pol: 'Jebel Ali', pod: 'Karachi', placeOfReceipt: 'Jebel Ali', placeOfDelivery: 'Karachi',
  vesselFlight: 'LIBRA / 021E', etd: '24-NOV-2026', eta: '01-DEC-2026', invoiceDate: '20-NOV-2026', dueDate: '20-DEC-2026', currencyCode: 'AED', containerNo: 'TEMU8930412', containerType: "40' HC", commodity: 'Machines',
  pieces: '2', grossWeight: '200.000', measurement: '0.660', remarks: 'HANDLE WITH CARE', referenceNo: 'PO 987890', incoterm: 'CFR', bankName: 'Sample Bank', bankAccountName: 'Test Logistics LLC', bankAccountNumber: '0123456789',
  bankIban: 'AE000000000123456789012', bankSwift: 'SMPLAEAD', bankAddress: 'Dubai', printedBy: 'ops@example.com', printedDate: '23-Dec-26 11:00 AM', outstanding: unpaid(3),
  lines: [
    { description: 'ZL01 Ocean Freight', qty: '1', rate: '12,000.00', amount: '12,000.00', taxAmount: '0.00', currency: 'AED' },
    { description: 'ZL02 Documentation', qty: '1', rate: '150.00', amount: '150.00', taxAmount: '7.50', currency: 'AED' },
  ],
};
const line = (i: number, over: object = {}) => ({ description: `ZL${String(i + 1).padStart(2, '0')} Terminal handling`, qty: '1', rate: '100.00', amount: '100.00', taxAmount: '5.00', currency: 'AED', ...over });

export type AccountsCase = { name: string; data: AccountsPdfData; customer: string; total: string; lines: number; multiPage?: boolean };
export const ACCOUNTS_CASES: AccountsCase[] = [
  { name: 'normal', data: base, customer: 'Sample Trading', total: '12,157.50', lines: 2 },
  {
    name: 'long names', customer: 'Sample Global Industrial Machinery Manufacturing and Trading Company Private Limited', total: '12,157.50', lines: 2,
    data: {
      ...base, companyName: 'Test International Freight Forwarding and Logistics Services LLC', companyAddress: 'Warehouse 14B, Logistics Boulevard, Dubai South Free Zone, Al Maktoum International Airport, P.O. Box 118822, Dubai, United Arab Emirates',
      billToLines: ['Sample Global Industrial Machinery Manufacturing and Trading Company Private Limited', 'Plot 114-A, Phase II Extension, Sample Industrial Estate, Near Main Grid Station', 'Sample Province 22620'],
      consigneeLines: ['Sample Global Industrial Machinery Manufacturing and Trading Company Private Limited', 'Plot 114-A, Phase II Extension'], shipperLines: ['Sample Overseas Heavy Equipment Exporters and Consolidators GmbH', 'Industriestrasse 118'],
      vesselFlight: 'MSC MEDITERRANEAN EXPLORER / 2126E', pol: 'Jebel Ali Free Zone Terminal 2', pod: 'Karachi International Container Terminal', commodity: 'Industrial CNC machines with spare parts and hydraulic accessories',
    },
  },
  { name: 'many lines', data: { ...base, outstanding: unpaid(30), lines: Array.from({ length: 14 }, (_, i) => line(i, { description: `ZL${String(i + 1).padStart(2, '0')} Destination terminal handling and customs documentation charges` })) }, customer: 'Sample Trading', total: '1,470.00', lines: 14 },
  { name: 'large amounts', data: { ...base, lines: [line(0, { rate: '98,765,432.10', amount: '98,765,432.10', taxAmount: '4,938,271.61' })] }, customer: 'Sample Trading', total: '103,703,703.71', lines: 1 },
  { name: 'other currency', data: { ...base, currencyCode: 'USD', lines: [line(0, { currency: 'USD' })], storedTotals: { subtotal: 100, tax: 5, total: 105, exchangeRate: 3.6725, lineSum: 100 } }, customer: 'Sample Trading', total: '105.00', lines: 1 },
  { name: 'split tax', data: { ...base, currencyCode: 'INR', lines: [line(0, { currency: 'INR', taxAmount: undefined, sgstRate: '9.00', sgstAmount: '9.00', cgstRate: '9.00', cgstAmount: '9.00' })] }, customer: 'Sample Trading', total: '118.00', lines: 1 },
  { name: 'missing optional fields', data: { entityBound: true, companyName: 'Test Logistics LLC', invoiceNumber: 'INV/26/00029', billToName: 'Sample Trading', currencyCode: 'AED', lines: [line(0, { taxAmount: undefined })] }, customer: 'Sample Trading', total: '100.00', lines: 1 },
  { name: 'multi-page', data: { ...base, outstanding: unpaid(60), lines: Array.from({ length: 70 }, (_, i) => line(i)) }, customer: 'Sample Trading', total: '7,350.00', lines: 70, multiPage: true },
];
