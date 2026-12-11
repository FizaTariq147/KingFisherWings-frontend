import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateOfficialMeasuredPdf } from './generateOfficialMeasuredPdf';

const CODE = 'INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE';
const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/invoice-format7-simple',
);

const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

describe('INVOICE_REPORT_FORMAT_7 Simple Invoice', () => {
  it(
    'job-bound: Bill To present; charges not overwipe totals; no pin THC',
    { timeout: 120000 },
    async () => {
      mkdirSync(OUT, { recursive: true });
      const logoBytes = existsSync('public/kingfisher-logo.png')
        ? readFileSync('public/kingfisher-logo.png')
        : null;
      const logoUrl = logoBytes
        ? `data:image/png;base64,${logoBytes.toString('base64')}`
        : TINY_PNG;

      const result = await generateOfficialMeasuredPdf(CODE, {
        entityBound: true,
        companyName: 'Zoyan Logistics',
        companyAddress: 'QuickParcel hub Dubai, Dubai Airport Free Zone, Dubai, UAE',
        companyPhone: '+971541266616',
        companyEmail: 'ops@zoyan.example',
        companyWeb: 'www.zoyan.example',
        logoUrl,
        invoiceNumber: 'INV/12/26/00013',
        jobNumber: 'JOB/FE/11/26/00029',
        currencyCode: 'AED',
        total: '1210.00',
        billToLines: [
          'Live Bill To Trading LLC',
          'Bill To Road 12, Dubai',
          'Phone : +97150000000',
        ],
        shipperLines: ['Live Shipper LLC'],
        consigneeLines: ['Live Consignee LLC'],
        remarks: 'LIVE REMARKS FOR FORMAT 7',
        lines: [
          {
            description: 'Ocean Freight',
            qty: '1',
            rate: '1210.00',
            amount: '1,210.00',
            currency: 'AED',
            unit: 'PER SHIPMENT',
          },
        ],
      });
      expect(result.blob.size).toBeGreaterThan(5000);
      const bytes = Buffer.from(await result.blob.arrayBuffer());
      writeFileSync(path.join(OUT, 'GENERATED-job-bound.pdf'), bytes);

      const doc = await getDocument({ data: new Uint8Array(bytes) }).promise;
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const items = content.items
        .filter((i): i is { str: string; transform: number[]; width?: number } =>
          Boolean(i && 'str' in i && i.str),
        )
        .map((i) => ({
          str: String(i.str),
          x: Number(i.transform[4] || 0),
          y: Number(i.transform[5] || 0),
          w: Number(i.width || 0),
        }));
      const text = items.map((i) => i.str).join(' ');

      expect(text).toMatch(/Live Bill To Trading/i);
      expect(text).toMatch(/Ocean Freight/i);
      expect(text).toMatch(/1,?210\.00/);
      expect(text).not.toMatch(/FRESA DEMO|ADUL AZIZ|THC CHARGES|DELIVERY ORDER CHARGES/i);

      const billTo = items.find(
        (i) => /Live Bill To Trading/i.test(i.str) && i.y > 690,
      );
      expect(billTo).toBeTruthy();
      expect(billTo!.w).toBeGreaterThan(40);

      const ocean = items.find((i) => /Ocean Freight/i.test(i.str));
      expect(ocean).toBeTruthy();
      expect(ocean!.y).toBeGreaterThan(500);
      expect(ocean!.y).toBeLessThan(590);

      // Qty must not sit on the Unit column (~207).
      const qty = items.find(
        (i) =>
          i.str.trim() === '1' &&
          ocean != null &&
          Math.abs(i.y - ocean.y) <= 3,
      );
      if (qty) {
        expect(qty.x).toBeGreaterThan(240);
      }

      await doc.destroy();
    },
  );
});
