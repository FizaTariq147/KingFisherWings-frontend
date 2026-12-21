import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { FRESA_REPORT_REGISTRY } from '../../data/fresaReportRegistry';
import { withTotalFromChargeLines } from '../../utils/sumInvoiceFormatChargeAmounts';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';
import { getOfficialMeasuredFace } from './officialFaceRegistry';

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
    { description: 'Live Extra Charge Four', qty: '1', rate: '10.00', amount: '10.00' },
    { description: 'Live Extra Charge Five', qty: '1', rate: '15.00', amount: '15.00' },
    { description: 'Live Extra Charge Six', qty: '1', rate: '20.00', amount: '20.00' },
    { description: 'Live Extra Charge Seven', qty: '1', rate: '25.00', amount: '25.00' },
    { description: 'Live Extra Charge Eight', qty: '1', rate: '30.00', amount: '30.00' },
    { description: 'Live Extra Charge Nine', qty: '1', rate: '35.00', amount: '35.00' },
  ],
  total: '0.00',
});

function isCatalogueInvoiceCode(code: string): boolean {
  return /^(INVOICE_REPORT_FORMAT_|PURCHASE_INVOICE_REPORT_FORMAT_|PROFORMA_INVOICE_|LEFTOVER_INVOICE_|LEFTOVER_PROFORMA_INVOICE_)/i.test(
    code,
  );
}

const CODES = FRESA_REPORT_REGISTRY.map((row) => row.code)
  .filter(isCatalogueInvoiceCode)
  .sort();

async function pdfText(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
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
  return text.replace(/\s+/g, ' ');
}

function pinHasInvoiceNoLabel(code: string): boolean {
  const face = getOfficialMeasuredFace(code);
  if (!face) return false;
  return face.pages.some((page) =>
    (page.texts || []).some((run) =>
      /Invoice\s*No|INVOICE\s*NO|INV\s*No|Invoice\s*Number|Invoice\s*#/i.test(
        String(run[0] || ''),
      ),
    ),
  );
}

describe('Catalogue invoice formats bound generate', () => {
  it('covers the invoice catalogue family', () => {
    expect(CODES.length).toBeGreaterThanOrEqual(114);
    expect(LIVE.total).toBe('1,335.00');
  });

  it(
    'every catalogue invoice format binds live job/invoice, dynamic charges, and charge-line total',
    { timeout: 900_000 },
    async () => {
      const fails: string[] = [];
      for (const code of CODES) {
        try {
          const generated = await generateCatalogLayoutPdf(code, LIVE, {
            purpose: 'generate',
          });
          if (!generated?.blob || generated.blob.size < 3000) {
            fails.push(`${code}: empty/small PDF`);
            continue;
          }
          const text = await pdfText(generated.blob);
          const reasons: string[] = [];
          if (!/INV-BIND-1140|JOB-BIND-1140/.test(text)) reasons.push('missing inv/job');
          if (!/Ocean Freight|Terminal Handling|Documentation/i.test(text)) {
            reasons.push('missing live charges');
          }
          if (!/Live Extra Charge Nine/i.test(text)) reasons.push('charge table not dynamic (9th line missing)');
          if (!/1[,.]?335\.00|1\s*,\s*335\.00/.test(text)) reasons.push('missing charge-line total');
          if (/fresa/i.test(text)) reasons.push('fresa leftover');
          if (/BOMINV230500382|DEMO LOGISTICS|4G LOGISTICS|MAAINV1900717/i.test(text)) {
            reasons.push('pin demo leftover');
          }
          if (
            pinHasInvoiceNoLabel(code) &&
            !/Invoice\s*No|INVOICE\s*NO|INV\s*No|Invoice\s*Number|Invoice\s*#|INVOICE#|فاتورة|ﻓﺎﺗﻮﺭﺓ|الفاتورة/i.test(
              text,
            )
          ) {
            reasons.push('Invoice No label missing');
          }
          if (/INVOICE\s*-\s*INV-BIND-1140/i.test(text) && /Invoice No\.\/Date/i.test(
            (getOfficialMeasuredFace(code)?.pages[0]?.texts || [])
              .map((run) => String(run[0] || ''))
              .join(' '),
          ) && !/Invoice No\.\/Date/i.test(text)) {
            reasons.push('Invoice No./Date label overwritten');
          }
          if (reasons.length) {
            fails.push(`${code}: ${reasons.join('; ')} :: ${text.slice(0, 220)}`);
          }
        } catch (err) {
          fails.push(`${code}: ${err instanceof Error ? err.message : String(err)}`);
        }
      }
      expect(fails, fails.join('\n')).toEqual([]);
    },
  );
});
