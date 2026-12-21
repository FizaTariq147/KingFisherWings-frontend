import { writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateOfficialMeasuredPdf } from './generateOfficialMeasuredPdf';

const CODE = 'INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE';
const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/invoice-format3-live-repro',
);

describe('Format-3 Summary Invoice — compact charges + cargo columns', () => {
  it(
    'one charge: no pin THC leftovers; Pcs under Pcs; full Job/Consignee; Remarks intact',
    { timeout: 120000 },
    async () => {
      mkdirSync(OUT, { recursive: true });
      const result = await generateOfficialMeasuredPdf(CODE, {
        entityBound: true,
        companyName: 'Zoyan Logistics',
        companyAddress: 'QuickParcel hub Dubai',
        companyPhone: '+971541266616',
        companyEmail: 'ops@zoyan.example',
        companyWeb: 'www.zoyan.example',
        invoiceNumber: 'INV/12/26/00013',
        jobNumber: 'JOB/FE/11/26/00029',
        currencyCode: 'AED',
        total: '1210.00',
        consigneeLines: ['Zoyan Logistics'],
        shipperLines: ['Live Shipper Trading LLC'],
        billToLines: ['Zoyan Logistics'],
        placeOfReceipt: 'AEJEA',
        portOfLoading: 'AEJEA',
        portOfDischarge: 'USNYC',
        placeOfDelivery: 'New York',
        vesselFlight: 'LIVE VESSEL / VY09',
        containerNo: 'STD40891',
        pieces: '1',
        grossWeight: '1116.000',
        commodity: 'GENERAL CARGO',
        lines: [
          {
            description: 'Ocean Freight',
            qty: '1',
            amount: '1,210.00',
            currency: 'AED',
          },
        ],
      });
      const bytes = Buffer.from(await result.blob.arrayBuffer());
      writeFileSync(path.join(OUT, 'GENERATED.pdf'), bytes);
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

      expect(text).toMatch(/Zoyan Logistics/);
      expect(text).toMatch(/Live Shipper Trading/);
      expect(text).toMatch(/JOB\/FE\/11\/26\/00029/);
      expect(text).toMatch(/Ocean Freight/);
      expect(text).toMatch(/\bTax\b/);
      expect(text).toMatch(/Amount \(AED\)/);
      expect(text).not.toMatch(/VAT-05/);
      expect(text).not.toMatch(/36\.010/);
      expect(text).toMatch(/STD40891/);
      expect(text).toMatch(/LIVE VESSEL/);
      expect(text).toMatch(/Remarks/i);
      expect(text).not.toMatch(/FRESA DEMO/i);
      expect(text).not.toMatch(/THC CHARGES/i);
      expect(text).not.toMatch(/DOCUMENTATION CHARGES/i);
      expect(text).not.toMatch(/HANDLING CHARGES/i);

      const consignee = items.find((i) => /Zoyan Logistics/i.test(i.str) && i.y > 640 && i.y < 660);
      expect(consignee).toBeTruthy();
      expect(consignee!.w).toBeGreaterThan(40);

      const job = items.find((i) => /JOB\/FE\/11\/26\/00029/i.test(i.str));
      expect(job).toBeTruthy();
      expect(job!.w).toBeGreaterThan(50);

      const pcsHeader = items.find((i) => /^Pcs$/i.test(i.str.trim()) && i.y > 420);
      const pcsVal = items.find(
        (i) => /^(1|1\.000)$/.test(i.str.trim()) && i.y > 400 && i.y < 430,
      );
      expect(pcsHeader).toBeTruthy();
      expect(pcsVal).toBeTruthy();
      expect(pcsVal!.x).toBeGreaterThan(350);
      expect(Math.abs(pcsVal!.x - pcsHeader!.x)).toBeLessThan(20);

      const weightVal = items.find(
        (i) => /1,?116/.test(i.str) && i.y > 400 && i.y < 430,
      );
      expect(weightVal).toBeTruthy();
      expect(weightVal!.x).toBeGreaterThan(400);

      // Single charge should sit under Charges; pin multi-row leftovers gone.
      const ocean = items.find((i) => /Ocean Freight/i.test(i.str));
      expect(ocean).toBeTruthy();
      expect(ocean!.y).toBeGreaterThan(480);
      expect(ocean!.y).toBeLessThan(525);

      await doc.destroy();
    },
  );
});
