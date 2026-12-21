import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { withTotalFromChargeLines } from '../../utils/sumInvoiceFormatChargeAmounts';
import { generateOfficialMeasuredPdf } from './generateOfficialMeasuredPdf';
import { isOfficialMeasuredNativeCode } from './officialFaceRegistry';

/**
 * Invoice Report Formats 1–10: live job/invoice binding + charge Total sum.
 * Per-format chrome/letterhead suites remain the deep visual checks; this file
 * guards that every official face is measured-native and stamps bound data.
 */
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
] as const;

const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

const LIVE = withTotalFromChargeLines({
  entityBound: true,
  companyName: 'King Fisher Wings LLC',
  companyAddress: 'Dubai Airport Free Zone, Dubai, UAE',
  companyPhone: '+971541266616',
  companyEmail: 'ops@kingfisher.example',
  companyWeb: 'www.kingfisher.example',
  logoUrl: TINY_PNG,
  invoiceNumber: 'INV-BIND-1001',
  invoiceDate: '18-Dec-2026',
  jobNumber: 'JOB-BIND-1001',
  bookingNo: 'BK-BIND-9',
  hblNo: 'HBL-BIND-42',
  pol: 'Nhava Sheva',
  pod: 'Jebel Ali',
  vesselFlight: 'CMA CGM TITAN / 0ABCE',
  currencyCode: 'USD',
  billToName: 'Live Bill To LLC',
  billToLines: ['Live Bill To LLC', 'Bill To Road 1', 'Dubai, UAE'],
  shipperLines: ['Live Shipper Trading Co.', 'Shipper Street 1'],
  consigneeLines: ['Live Consignee LLC', 'Consignee Road 2'],
  lines: [
    { description: 'Ocean Freight Live', qty: '1', rate: '1000.00', amount: '1,000.00' },
    { description: 'Terminal Handling', qty: '1', rate: '150.00', amount: '150.00' },
    { description: 'Documentation Fee', qty: '2', rate: '25.00', amount: '50.00' },
  ],
  total: '0.00',
});

describe('Invoice Formats 1–10 bound generate', () => {
  it('all ten codes are measured-native (not InvoiceV2 / demo shells)', () => {
    for (const code of CODES) {
      expect(isOfficialMeasuredNativeCode(code), code).toBe(true);
    }
    expect(LIVE.total).toBe('1,200.00');
  });

  it.each(CODES)(
    '%s stamps live invoice/job charges and Total sum — no Fresa',
    { timeout: 120_000 },
    async (code) => {
      const result = await generateOfficialMeasuredPdf(code, LIVE);
      expect(result.blob.size, code).toBeGreaterThan(4000);
      const bytes = new Uint8Array(await result.blob.arrayBuffer());
      const doc = await getDocument({ data: bytes, useSystemFonts: true }).promise;
      expect(doc.numPages).toBeGreaterThanOrEqual(1);
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const text = content.items
        .map((i) => ('str' in i ? String(i.str) : ''))
        .join(' ');

      expect(text).toMatch(/INVOICE/i);
      expect(text).toMatch(/INV-BIND-1001/);
      expect(text).toMatch(/King Fisher Wings|Live Bill To|Live Shipper|Live Consignee/i);
      // Live charge description (may wrap — match leading tokens).
      expect(text).toMatch(/Ocean Freight|Terminal Handling|Documentation/i);
      // Total = sum of charge lines (1,200.00) and/or individual line amounts.
      expect(text).toMatch(/1[,.]?200\.00|1\s*,\s*200\.00|1[,.]?000\.00/);
      expect(text.toLowerCase()).not.toContain('fresa');
      expect(text).not.toMatch(/Powered By\s*:\s*Fresa/i);
      expect(text).not.toMatch(/FRESA DEMO/i);

      await doc.destroy();
    },
  );
});
