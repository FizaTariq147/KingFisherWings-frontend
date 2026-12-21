import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { withTotalFromChargeLines } from '../../utils/sumInvoiceFormatChargeAmounts';
import { generateOfficialMeasuredPdf } from './generateOfficialMeasuredPdf';
import { isOfficialMeasuredNativeCode } from './officialFaceRegistry';

/**
 * Invoice Report Formats 11–19: live job/invoice binding + charge Total sum.
 * Guards measured-native faces stamp bound data and wipe pin demo charges.
 */
const CODES = [
  'INVOICE_REPORT_FORMAT_11_STANDARD_INVOICE_LAND',
  'INVOICE_REPORT_FORMAT_12_STANDARD_INVOICE_PREPRINTED',
  'INVOICE_REPORT_FORMAT_13_STANDARD_INVOICE_USA',
  'INVOICE_REPORT_FORMAT_14_INVOICE',
  'INVOICE_REPORT_FORMAT_15_INVOICE_FCY',
  'INVOICE_REPORT_FORMAT_16_STANDARD_TAX_INVOICE_PREPRINTED',
  'INVOICE_REPORT_FORMAT_17_INVOICE_JASPER',
  'INVOICE_REPORT_FORMAT_18_LAND_FREIGHT_TRANSPORTATION_INVOICE',
  'INVOICE_REPORT_FORMAT_19_DEBIT_NOTE_VIETNAM',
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
  invoiceNumber: 'INV-BIND-1101',
  invoiceDate: '18-Dec-2026',
  jobNumber: 'JOB-BIND-1101',
  bookingNo: 'BK-BIND-11',
  hblNo: 'HBL-BIND-11',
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

const PIN_DEMO_CHARGE =
  /DELIVERY ORDER CHARGES|DOCUMENTATION CHARGES|HANDLING CHARGES|THC CHARGES|FREIGHT CHARGE|SEAL FEE|TERMINAL HANDLING CHARGES/i;

describe('Invoice Formats 11–19 bound generate', () => {
  it('all nine codes are measured-native (not InvoiceV2 / demo shells)', () => {
    for (const code of CODES) {
      expect(isOfficialMeasuredNativeCode(code), code).toBe(true);
    }
    expect(LIVE.total).toBe('1,200.00');
  });

  it.each(CODES)(
    '%s stamps live invoice/job charges and Total sum — no pin demo charges / Fresa',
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

      expect(text).toMatch(/INVOICE|DEBIT NOTE/i);
      expect(text).toMatch(/INV-BIND-1101|JOB-BIND-1101/);
      expect(text).toMatch(/King Fisher Wings|Live Bill To|Live Shipper|Live Consignee/i);
      // Live charge lines (Format-19 DESCRIPTION table may wrap tokens).
      expect(text).toMatch(/Ocean Freight|Terminal Handling|Documentation/i);
      expect(text).toMatch(/1[,.]?200\.00|1\s*,\s*200\.00|1[,.]?000\.00/);
      expect(text).not.toMatch(PIN_DEMO_CHARGE);
      expect(text).not.toMatch(/CEXP190148|MAAINV1900716|MAAINV1900720/i);
      expect(text.toLowerCase()).not.toContain('fresa');
      expect(text).not.toMatch(/Powered By\s*:\s*Fresa/i);
      expect(text).not.toMatch(/FRESA DEMO/i);

      await doc.destroy();
    },
  );
});
