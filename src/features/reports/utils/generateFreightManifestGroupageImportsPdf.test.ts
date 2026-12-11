import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  FREIGHT_MANIFEST_GROUPAGE_IMPORTS_CODE,
  generateFreightManifestGroupageImportsPdf,
  isFreightManifestGroupageImportsCode,
} from './generateFreightManifestGroupageImportsPdf';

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

describe('generateFreightManifestGroupageImportsPdf', () => {
  it('recognises the Groupage Imports freight manifest code and aliases', () => {
    expect(isFreightManifestGroupageImportsCode(FREIGHT_MANIFEST_GROUPAGE_IMPORTS_CODE)).toBe(
      true,
    );
    expect(
      isFreightManifestGroupageImportsCode(
        'FREIGHT_MANIFEST_FOR_GROUPAGE_IMPORTS_LCL_REPORT_20FORMAT',
      ),
    ).toBe(true);
    expect(
      isFreightManifestGroupageImportsCode('FREIGHT_MANIFEST_LCL_EXPORTS_REPORT_FORMAT'),
    ).toBe(false);
  });

  it('builds dynamic face with title, container strip, charges column, clean structure', async () => {
    const blob = await generateFreightManifestGroupageImportsPdf(
      FREIGHT_MANIFEST_GROUPAGE_IMPORTS_CODE,
      {
        companyName: 'Zoyan Logistics',
        companyAddress: 'Dubai, UAE',
        companyPhone: '+97140000000',
        companyEmail: 'ops@zoyan.example',
        companyWeb: 'www.zoyan.example',
        jobNumber: 'CCDXBSI18000060',
        hblNo: '50013805264',
        referenceNo: '98000001',
        vesselFlight: 'MAERSK CHARLIE / V033',
        etd: '17-NOV-18',
        eta: '23-NOV-18',
        carrier: 'CMA CGM',
        pol: 'CHENNAI (EX MADRAS), INDIA',
        pod: 'JEBEL ALI, UAE',
        placeOfReceipt: 'CHENNAI',
        placeOfDelivery: 'JEBEL ALI, UAE',
        containerNo: 'MAEU9876543',
        containerType: "20' STANDARD",
        sealNo: 'SL001234',
        shipperLines: ['4G LOGISTICS INDIA PVT LTD', 'CHENNAI INDIA'],
        consigneeLines: ['TEAM SHIPPING CO LLC', 'DUBAI'],
        notifyLines: ['TEAM SHIPPING CO LLC', 'DUBAI'],
        pieces: '17',
        measurement: '4.60',
        grossWeight: '4,500.00',
        currencyCode: 'USD',
        lines: [
          { description: 'DELIVERY ORDER CHARGES', amount: '275.00' },
          { description: 'CFS CHARGE', amount: '100.00' },
          { description: 'THC CHARGES', amount: '115.00' },
        ],
        remarks: '',
        printedBy: 'OPS',
      },
    );
    expect(blob).toBeTruthy();
    expect(blob!.size).toBeGreaterThan(1_200);

    const { text } = await pdfTextAll(blob!);
    const page1 = text[0] || '';
    expect(page1).toMatch(/FREIGHT MANIFEST/i);
    expect(page1).toMatch(/MBL No/i);
    expect(page1).toMatch(/98000001/);
    expect(page1).toMatch(/ZOYAN LOGISTICS|Zoyan Logistics/i);
    expect(page1).toMatch(/Consignee/i);
    expect(page1).toMatch(/Delivery Agent/i);
    expect(page1).toMatch(/Container No/i);
    expect(page1).toMatch(/MAEU9876543/);
    expect(page1).toMatch(/Seal No/i);
    expect(page1).toMatch(/BL No/i);
    expect(page1).toMatch(/Shipper\s*\/\s*Consignee/i);
    expect(page1).toMatch(/Charges/i);
    expect(page1).toMatch(/DELIVERY\s+ORDER\s+CHARGES/i);
    expect(page1).toMatch(/TEAM SHIPPING/i);
    expect(page1).toMatch(/KingFisher Wings/i);
    expect(page1).toMatch(/Printed By/i);
    expect(page1).toMatch(/Printed Date/i);
    expect(page1).not.toMatch(/FRESA DEMO|Powered by Fresa|Powered By : Fresa/i);
  }, 30_000);

  it('paginates with dynamic row heights without collapsing child rows', async () => {
    const manyRows = Array.from({ length: 10 }, (_, i) => [
      `MAA/JEA/180000${i}`,
      'INMAA',
      'AEJEA',
      `(CO) Consignee ${i + 1}\nLong address line that wraps for dynamic height\nMore contact detail EMAIL: user${i}@example.com`,
      '12',
      '3.20',
      '3,000.00',
      `Total Charges: 750.00\nDELIVERY ORDER CHARGES : 275.00\nCFS CHARGE : 100.00\nTHC CHARGES : ${100 + i * 5}.00\nLCL CHARGES : ${150 + i * 10}.00`,
      i % 2 === 0 ? 'TRANSSHIPMENT DO' : '',
    ]);

    const blob = await generateFreightManifestGroupageImportsPdf(
      FREIGHT_MANIFEST_GROUPAGE_IMPORTS_CODE,
      {
        companyName: 'Northwind Logistics',
        referenceNo: 'MBL-GROUP-1',
        jobNumber: 'JOB-GROUP-1',
        tableRows: manyRows,
        entityBound: true,
      },
    );
    expect(blob).toBeTruthy();
    const { pages, text } = await pdfTextAll(blob!);
    expect(pages).toBeGreaterThan(1);
    expect(text[0]).toMatch(/FREIGHT MANIFEST/i);
    expect(text[0]).toMatch(/Consignee|Delivery Agent/i);
    expect(text[pages - 1]).toMatch(/continued|BL No|Total/i);
  }, 45_000);
});
