import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateCatalogLayoutPdf, prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';
import {
  generateInvoiceReportFormatFamilyPdf,
  isInvoiceReportFormatFamilyCode,
  resolveInvoiceReportFormatFamilyProfile,
} from './generateInvoiceReportFormatFamilyPdf';

const CODES = [
  'INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA',
  'INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA',
  'INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE',
  'INVOICE_REPORT_FORMAT_4_STANDARD_TAX_INVOICE',
  'INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA',
  'INVOICE_REPORT_FORMAT_6_SIMPLE_INVOICE_INDIA',
  'INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE',
  'INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC',
  'INVOICE_REPORT_FORMAT_9_STANDARD_INVOICE_USA',
  'INVOICE_REPORT_FORMAT_10_STANDARD_INVOICE',
  'INVOICE_REPORT_FORMAT_11_STANDARD_INVOICE_LAND',
  'INVOICE_REPORT_FORMAT_12_STANDARD_INVOICE_PREPRINTED',
  'INVOICE_REPORT_FORMAT_13_STANDARD_INVOICE_USA',
  'INVOICE_REPORT_FORMAT_14_INVOICE',
  'INVOICE_REPORT_FORMAT_15_INVOICE_FCY',
  'INVOICE_REPORT_FORMAT_16_STANDARD_TAX_INVOICE_PREPRINTED',
  'INVOICE_REPORT_FORMAT_17_INVOICE_JASPER',
  'INVOICE_REPORT_FORMAT_18_LAND_FREIGHT_TRANSPORTATION_INVOICE',
  'INVOICE_REPORT_FORMAT_19_DEBIT_NOTE_VIETNAM',
  'INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA',
  'INVOICE_REPORT_FORMAT_21_WAREHOUSE_INVOICE',
  'INVOICE_REPORT_FORMAT_22',
  'INVOICE_REPORT_FORMAT_54',
  'INVOICE_REPORT_FORMAT_85',
  'PROFORMA_INVOICE_REPORT_FORMAT_3',
  'PURCHASE_INVOICE_REPORT_FORMAT_1',
  'LEFTOVER_INVOICE_FORMAT7_JASPER_USA',
];

const LIVE = {
  entityBound: true as const,
  companyName: 'Zoyan Logistics',
  companyAddress:
    'QuickParcel hub - Dubai Airport Free Zone, Recipient - Khalifa City A, Abu Dhabi, Dubai, AE',
  companyPhone: '+971541266616',
  companyEmail: 'oliviacontentmarketing@gmail.com',
  invoiceNumber: 'JOB/FE/11/26/00029',
  jobNumber: 'JOB/FE/11/26/00029',
  billToLines: [
    'Hassan Ahmed',
    'house no p33, street 06, Peoples colony no 2, faisalabad, Pakistan',
    'Faisalabad, AE',
    '+97134878928',
    'hafsaanwaar8@gmail.com',
  ],
  consigneeLines: [
    'Hassan Ahmed, house no p33, street 06, Peoples colony no 2, faisalabad, Pakistan, Faisalabad, AE, +97134878928',
  ],
  shipperLines: ['Hassan Ahmed, house no p33, street 06, Peoples colony no 2, faisalabad, Pakistan'],
  mblNo: 'FEC128932',
  hblNo: 'XYZ98630',
  pol: 'AEAMU',
  pod: 'ATFG7',
  vesselFlight: 'LIBRA',
  etd: '24-NOV-2026',
  eta: '01-NOV-2026',
  currencyCode: 'AED',
  containerNo: 'CUD89304, FCIU828705',
  commodity: 'machines',
  pieces: '2',
  grossWeight: '200',
  measurement: '0.66',
  lines: [
    { description: 'Ocean Freight', qty: '1', rate: '12,000.00', amount: '12,000.00', currency: 'AED' },
    { description: 'Documentation charges for a long live shipment reference', qty: '1', rate: '150.00', amount: '150.00', currency: 'AED' },
  ],
  total: '12,150.00',
};

async function pdfText(blob: Blob): Promise<string> {
  const doc = await getDocument({ data: new Uint8Array(await blob.arrayBuffer()), useSystemFonts: true }).promise;
  let text = '';
  for (let p = 1; p <= doc.numPages; p += 1) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    text += ` ${content.items.map((item) => ('str' in item ? String(item.str) : '')).join(' ')}`;
  }
  await doc.destroy();
  return text;
}

describe('invoice catalogue family dynamic faces', () => {
  it('covers numbered, aliased, proforma, and purchase invoice codes', () => {
    for (const code of CODES) {
      expect(isInvoiceReportFormatFamilyCode(code), code).toBe(true);
      expect(resolveInvoiceReportFormatFamilyProfile(code), code).toBeTruthy();
      expect(prefersDedicatedClientPdfOverPack(code), code).toBe(true);
    }
    expect(isInvoiceReportFormatFamilyCode('QUOTATION_REPORT_FORMAT_1')).toBe(false);
    expect(resolveInvoiceReportFormatFamilyProfile('INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA')?.invoiceLabel).toBe(
      'Invoice No./Date',
    );
    expect(resolveInvoiceReportFormatFamilyProfile('INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA')?.landscape).toBe(true);
    expect(resolveInvoiceReportFormatFamilyProfile('INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC')?.chargeKind).toBe(
      'arabic',
    );
  });

  it.each(CODES)(
    '%s binds the live job, wraps parties, and totals the charge lines',
    { timeout: 60_000 },
    async (code) => {
      const generated = await generateCatalogLayoutPdf(code, LIVE, { purpose: 'generate' });
      expect(generated?.blob.size, code).toBeGreaterThan(2000);
      const text = await pdfText(generated!.blob);
      expect(text, code).toMatch(/Zoyan Logistics/i);
      expect(text, code).toMatch(/JOB\/FE\/11\/26\/00029/);
      expect(text, code).toMatch(/Hassan Ahmed/);
      expect(text, code).toMatch(/Peoples colony/);
      expect(text, code).toMatch(/Pakistan/);
      expect(text, code).toMatch(/Ocean Freight/);
      expect(text, code).toMatch(/Documentation charges/);
      expect(text, code).toMatch(/12,150\.00/);
      expect(text, code).toMatch(/CUD89304|FEC128932|LIBRA|machines/);
      expect(text.toLowerCase(), code).not.toContain('fresa');
      expect(text, code).not.toMatch(/HDFC|DEMO LOGISTICS|4G LOGISTICS|BOMINV/i);
      expect(text, code).not.toMatch(/\bN\/A\b/);
      expect(text, code).not.toMatch(/Created By\s*:\s*RAM/i);
    },
  );

  it('leaves bank details blank when the organization has none', async () => {
    const blob = await generateInvoiceReportFormatFamilyPdf('INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE', LIVE);
    const text = await pdfText(blob!);
    expect(text).toMatch(/Bank Details/);
    expect(text).not.toMatch(/HDFC|SWIFT ID|XXXXXXXX/i);
  });
});
