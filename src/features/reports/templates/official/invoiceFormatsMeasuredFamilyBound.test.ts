import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { withTotalFromChargeLines } from '../../utils/sumInvoiceFormatChargeAmounts';
import { generateOfficialMeasuredPdf } from './generateOfficialMeasuredPdf';
import { isFgRpmMeasuredInvoiceCode } from './brandingSlots';
import { listOfficialMeasuredFaces } from './officialFaceRegistry';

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

function isInvoiceFamilyCode(code: string): boolean {
  return (
    (/^INVOICE_REPORT_FORMAT_/i.test(code) ||
      /^PURCHASE_INVOICE_/i.test(code) ||
      /^PROFORMA_INVOICE_/i.test(code) ||
      /^LEFTOVER_INVOICE_/i.test(code) ||
      /^LEFTOVER_PROFORMA_INVOICE_/i.test(code) ||
      isFgRpmMeasuredInvoiceCode(code)) &&
    !/^OUTSTANDING_LETTER_/i.test(code)
  );
}

const FACES = listOfficialMeasuredFaces().filter((face) => isInvoiceFamilyCode(face.code));

describe('Measured invoice family bound generate', () => {
  it('lists measured invoice faces', () => {
    expect(FACES.length).toBeGreaterThanOrEqual(90);
    expect(LIVE.total).toBe('1,200.00');
  });

  it(
    'every measured invoice face binds live data, dynamic charges, and keeps Invoice No labels',
    { timeout: 900_000 },
    async () => {
      const fails: string[] = [];
      for (const face of FACES) {
        try {
          const result = await generateOfficialMeasuredPdf(face.code, LIVE);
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
          text = text.replace(/\s+/g, ' ');
          const reasons: string[] = [];
          if (!/INV-BIND-1140|JOB-BIND-1140/.test(text)) reasons.push('missing inv/job');
          if (!/Ocean Freight|Terminal Handling|Documentation/i.test(text)) {
            reasons.push('missing live charges');
          }
          if (!/1[,.]?200\.00|1\s*,\s*200\.00/.test(text)) reasons.push('missing charge-line total');
          if (/fresa/i.test(text)) reasons.push('fresa leftover');
          const pinInvoiceNo = face.pages.some((page) =>
            (page.texts || []).some((run) =>
              /Invoice\s*No|INVOICE\s*NO|INV\s*No|Invoice\s*Number|Invoice\s*#|INVOICE#/i.test(
              String(run[0] || ''),
            ),
            ),
          );
          if (
            pinInvoiceNo &&
            !/Invoice\s*No|INVOICE\s*NO|INV\s*No|Invoice\s*Number|Invoice\s*#|INVOICE#|فاتورة|ﻓﺎﺗﻮﺭﺓ|الفاتورة/i.test(
              text,
            )
          ) {
            reasons.push('Invoice No label missing');
          }
          if (reasons.length) fails.push(`${face.code}: ${reasons.join('; ')}`);
        } catch (err) {
          fails.push(`${face.code}: ${err instanceof Error ? err.message : String(err)}`);
        }
      }
      expect(fails, fails.join('\n')).toEqual([]);
    },
  );
});
