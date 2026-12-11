import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  IMPORT_CARGO_MANIFEST_CODE,
  generateImportCargoManifestPdf,
  isImportCargoManifestCode,
} from './generateImportCargoManifestPdf';

async function pdfTextAll(blob: Blob): Promise<{ pages: number; text: string[] }> {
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
  return { pages: doc.numPages, text };
}

describe('generateImportCargoManifestPdf', () => {
  it('recognises Import Cargo Manifest code and aliases', () => {
    expect(isImportCargoManifestCode(IMPORT_CARGO_MANIFEST_CODE)).toBe(true);
    expect(isImportCargoManifestCode('IMPORT_CARGO_MANIFEST_REPORT_20FORMAT')).toBe(true);
    expect(isImportCargoManifestCode('SHIPMENT_FREIGHT_MANIFEST_REPORT_FORMAT')).toBe(false);
  });

  it('matches sample structure without truncating parties or commodity', async () => {
    const blob = await generateImportCargoManifestPdf(IMPORT_CARGO_MANIFEST_CODE, {
      companyName: 'Zoyan Logistics',
      companyAddress: 'Dubai, UAE',
      companyPhone: '+97140000000',
      companyEmail: 'ops@zoyan.example',
      companyWeb: 'www.zoyan.example',
      jobNumber: 'CSI190007',
      invoiceDate: '10-FEB-19',
      referenceNo: 'MAEU9812678888',
      mawbNo: 'MAEU9812678888',
      hblNo: 'JEAMAA20190201',
      placeOfReceipt: 'DUBAI',
      pol: 'CHENNAI (EX MADRAS), INDIA',
      pod: 'CHENNAI (EX MADRAS), INDIA',
      placeOfDelivery: 'CHENNAI',
      etd: '01-FEB-19',
      eta: '10-FEB-19',
      carrier: 'SAFMARINE',
      vesselFlight: 'MSC MARINA / 982W',
      loadType: 'LCL',
      containerNo: 'TTNU1982735',
      sealNo: 'SL9878999',
      containerType: "20' DC",
      shipperLines: ['AL ANSARI LIGHTS AND DESIGN CO WLL'],
      consigneeLines: ['3M LOGISTICS SERVICE'],
      commodity: 'BINDING MATERIALS',
      freightTermsNote: "FREIGHT PREPAID ALL CHARGES ARE CONSIGNEE'S ACCOUNT",
      marks: 'MARKS',
      pieces: '20',
      grossWeight: '4,500.000',
      measurement: '4.560',
      printedBy: 'ops@zoyan.example',
    });
    expect(blob).toBeTruthy();
    expect(blob!.size).toBeGreaterThan(1_500);

    const { text } = await pdfTextAll(blob!);
    const page1 = text[0] || '';
    expect(page1).toMatch(/CARGO MANIFEST NO/i);
    expect(page1).toMatch(/CSI190007/);
    expect(page1).toMatch(/Delivery Agent/i);
    expect(page1).toMatch(/Routing Details/i);
    expect(page1).toMatch(/Container Details/i);
    expect(page1).toMatch(/TTNU1982735/);
    expect(page1).toMatch(/Shipper\s*\/\s*Consignee/i);
    expect(page1).toMatch(/AL ANSARI/i);
    expect(page1).toMatch(/3M LOGISTICS/i);
    expect(page1).toMatch(/STC:\s*BINDING MATERIALS/i);
    expect(page1).toMatch(/CONSIGNEE'?S\s+ACCOUNT/i);
    expect(page1).toMatch(/KingFisher Wings/i);
    expect(page1).not.toMatch(/FRESA DEMO|Powered by Fresa|Powered By : Fresa/i);
  }, 30_000);

  it('paginates cargo rows without mid-row slice', async () => {
    const many = Array.from({ length: 8 }, (_, i) => [
      `BL-${i + 1}`,
      '',
      'CHENNAI',
      `(Shipper) Shipper company ${i + 1}\nLong address line that wraps for dynamic height\n(Consignee) Consignee company ${i + 1}`,
      `STC: GOODS TYPE ${i + 1}\nFREIGHT PREPAID ALL CHARGES ARE CONSIGNEE'S ACCOUNT`,
      `MARK-${i + 1}`,
      String(10 + i),
      `${1000 + i * 100}.000`,
      `${1 + i * 0.5}`,
      i % 2 === 0 ? 'NOTE' : '',
    ]);
    const blob = await generateImportCargoManifestPdf(IMPORT_CARGO_MANIFEST_CODE, {
      companyName: 'Northwind Logistics',
      jobNumber: 'JOB-MANY',
      tableRows: many,
      entityBound: true,
    });
    expect(blob).toBeTruthy();
    const { pages, text } = await pdfTextAll(blob!);
    expect(pages).toBeGreaterThan(1);
    expect(text[0]).toMatch(/CARGO MANIFEST NO/i);
    expect(text.join(' ')).toMatch(/BL-1/);
    expect(text.join(' ')).toMatch(/Shipper company/);
    expect(text[pages - 1]).toMatch(/continued|Total|CARGO MANIFEST/i);
  }, 45_000);
});
