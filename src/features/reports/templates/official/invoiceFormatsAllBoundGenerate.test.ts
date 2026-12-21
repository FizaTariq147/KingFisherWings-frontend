import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { withTotalFromChargeLines } from '../../utils/sumInvoiceFormatChargeAmounts';
import { generateOfficialMeasuredPdf } from './generateOfficialMeasuredPdf';
import { isOfficialMeasuredNativeCode } from './officialFaceRegistry';

const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

const LIVE = withTotalFromChargeLines({
  entityBound: true,
  companyName: 'King Fisher Wings LLC',
  companyAddress: 'Dubai Airport Free Zone, Dubai, UAE',
  companyPhone: '+971541266616',
  companyEmail: 'ops@kingfisher.example',
  logoUrl: TINY_PNG,
  invoiceNumber: 'INV-BIND-1140',
  invoiceDate: '18-Dec-2026',
  jobNumber: 'JOB-BIND-1140',
  bookingNo: 'BK-BIND-114',
  hblNo: 'HBL-BIND-114',
  pol: 'Nhava Sheva',
  pod: 'Jebel Ali',
  vesselFlight: 'CMA CGM TITAN / 0ABCE',
  currencyCode: 'USD',
  billToName: 'Live Bill To LLC',
  billToLines: ['Live Bill To LLC', 'Bill To Road 1', 'Dubai, UAE'],
  shipperLines: ['Live Shipper Trading Co.', 'Shipper Street 1'],
  consigneeLines: ['Live Consignee LLC', 'Consignee Road 2'],
  commodity: 'Live commodity widgets',
  pieces: '12',
  grossWeight: '100.00',
  measurement: '1.20',
  lines: [
    { description: 'Ocean Freight Live', qty: '1', rate: '1000.00', amount: '1,000.00' },
    { description: 'Terminal Handling', qty: '1', rate: '150.00', amount: '150.00' },
    { description: 'Documentation Fee', qty: '2', rate: '25.00', amount: '50.00' },
  ],
  total: '0.00',
});

const CODES = [
  'INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA',
  'INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA',
  'INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE',
  'INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE',
  'INVOICE_REPORT_FORMAT_11_STANDARD_INVOICE_LAND',
  'INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA',
  'INVOICE_REPORT_FORMAT_21_WAREHOUSE_INVOICE',
  'INVOICE_REPORT_FORMAT_22',
  'INVOICE_REPORT_FORMAT_26',
  'INVOICE_REPORT_FORMAT_34',
  'INVOICE_REPORT_FORMAT_54',
  'INVOICE_REPORT_FORMAT_71',
  'INVOICE_REPORT_FORMAT_85',
  'LEFTOVER_INVOICE_FORMAT7_JASPER_USA',
  'PROFORMA_INVOICE_REPORT_FORMAT_3',
  'PURCHASE_INVOICE_REPORT_FORMAT_1',
  'FG_INVOICE_FORMAT7_RPM_REF_894',
  'FG_TAX_INVOICE_INDIA_RPM_REF_237',
  'FG_KSA_INVOICE_ARABIC_RPM_REF_1161',
  'FG_STANDARD_TAX_INVOICE_FORMAT16_CUM_AN_RPM_REF_1186',
  'LAND_FREIGHT_TRANSPORTATION_INVOICEFORMAT1_RPM_REF_1485',
] as const;

async function pdfText(code: string): Promise<string> {
  const result = await generateOfficialMeasuredPdf(code, LIVE);
  expect(result.blob.size, code).toBeGreaterThan(4000);
  const bytes = new Uint8Array(await result.blob.arrayBuffer());
  const doc = await getDocument({ data: bytes, useSystemFonts: true }).promise;
  let text = '';
  for (let p = 1; p <= doc.numPages; p += 1) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    text +=
      ' ' +
      content.items.map((item) => ('str' in item ? String(item.str) : '')).join(' ');
  }
  await doc.destroy();
  return text;
}

describe('Invoice formats bound generate (catalogue + FG twins)', () => {
  it('alias and measured invoice codes resolve as native faces', () => {
    for (const code of CODES) {
      expect(isOfficialMeasuredNativeCode(code), code).toBe(true);
    }
    expect(LIVE.total).toBe('1,200.00');
  });

  it.each(CODES)(
    '%s stamps live invoice/job, dynamic charges, and charge-line total',
    { timeout: 120_000 },
    async (code) => {
      const text = await pdfText(code);
      expect(text, code).toMatch(/INV-BIND-1140|JOB-BIND-1140/);
      expect(text, code).toMatch(/King Fisher Wings|Live Bill To|Live Shipper|Live Consignee/i);
      expect(text, code).toMatch(/Ocean Freight|Terminal Handling|Documentation/i);
      expect(text, code).toMatch(/1[,.]?200\.00|1\s*,\s*200\.00/);
      expect(text.toLowerCase(), code).not.toContain('fresa');
      expect(text, code).not.toMatch(/BOMINV230500382|DEMO LOGISTICS|4G LOGISTICS/i);
    },
  );
});
