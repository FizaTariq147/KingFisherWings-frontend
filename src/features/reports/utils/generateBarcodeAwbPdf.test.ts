import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  BARCODE_AWB_CODE,
  generateBarcodeAwbPdf,
  isBarcodeAwbCode,
} from './generateBarcodeAwbPdf';

async function pdfTextAll(blob: Blob): Promise<string> {
  const data = new Uint8Array(await blob.arrayBuffer());
  const doc = await getDocument({ data, useSystemFonts: true }).promise;
  const text: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    text.push(
      content.items.map((item) => ('str' in item ? String(item.str) : '')).join(' '),
    );
  }
  return text.join(' ');
}

describe('generateBarcodeAwbPdf', () => {
  it('recognises Barcode AWB code and aliases', () => {
    expect(isBarcodeAwbCode(BARCODE_AWB_CODE)).toBe(true);
    expect(isBarcodeAwbCode('BARCODE_AWB_REPORT_20FORMAT')).toBe(true);
    expect(isBarcodeAwbCode('BOOKING_CONFIRMATION_AIR_REPORT_FORMAT')).toBe(false);
  });

  it('matches reference label fields with dual barcode human-readable', async () => {
    const blob = await generateBarcodeAwbPdf(BARCODE_AWB_CODE, {
      companyName: 'Zoyan Logistics',
      companyAddress: 'Dubai Logistics Free Zone',
      companyEmail: 'ops@zoyan.example',
      carrier: 'American Airlines',
      mawbNo: '1760000128200001',
      hawbNo: 'MAA/DXB/1900014',
      pol: 'DXB - DUBAI',
      pod: 'MAA - CHENNAI',
      pieces: '3',
      grossWeight: '125.5 KGS',
      commodity: 'GEN',
      printedBy: 'ops@zoyan.example',
    });
    expect(blob).toBeTruthy();
    expect(blob!.size).toBeGreaterThan(800);

    const page1 = await pdfTextAll(blob!);
    expect(page1).toMatch(/ZOYAN LOGISTICS|Zoyan Logistics/i);
    expect(page1).toMatch(/AMERICAN AIRLINES/i);
    expect(page1).toMatch(/1760000128200001/);
    expect(page1).toMatch(/AIRWAY BILL NO/i);
    expect(page1).toMatch(/17600001282/);
    expect(page1).toMatch(/DESTINATION/i);
    expect(page1).toMatch(/\bMAA\b/);
    expect(page1).toMatch(/TOTAL NO\. OF PIECES/i);
    expect(page1).toMatch(/1\s*\/\s*3/);
    expect(page1).toMatch(/WEIGHT/i);
    expect(page1).toMatch(/125\.5/);
    expect(page1).toMatch(/HAWB NO/i);
    expect(page1).toMatch(/MAA\/DXB\/1900014/);
    expect(page1).toMatch(/PRODUCT CODE/i);
    expect(page1).toMatch(/ORIGIN\s+DXB/i);
    expect(page1).toMatch(/Printed By/i);
    expect(page1).not.toMatch(/FRESA DEMO|Powered by Fresa|Powered By : Fresa/i);
  }, 30_000);

  it('uses live MAWB/ports when entity-bound without demo fill', async () => {
    const blob = await generateBarcodeAwbPdf(BARCODE_AWB_CODE, {
      companyName: 'Northwind Logistics',
      mawbNo: '9991234567800001',
      pol: 'JFK',
      pod: 'LHR',
      pieces: '2',
      hawbNo: 'HAWB-99',
      entityBound: true,
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/9991234567800001/);
    expect(text).toMatch(/99912345678/);
    expect(text).toMatch(/\bLHR\b/);
    expect(text).toMatch(/\bJFK\b/);
    expect(text).toMatch(/HAWB-99/);
    expect(text).toMatch(/1\s*\/\s*2/);
    expect(text).not.toMatch(/17600001282/);
    expect(text).not.toMatch(/\bMAA\b/);
  }, 30_000);
});
