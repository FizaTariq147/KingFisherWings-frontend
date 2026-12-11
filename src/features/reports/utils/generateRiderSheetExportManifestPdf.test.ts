import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  RIDER_SHEET_EXPORT_MANIFEST_CODE,
  generateRiderSheetExportManifestPdf,
  isRiderSheetExportManifestCode,
} from './generateRiderSheetExportManifestPdf';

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

describe('generateRiderSheetExportManifestPdf', () => {
  it('recognises Rider Sheet Export Manifest code and aliases', () => {
    expect(isRiderSheetExportManifestCode(RIDER_SHEET_EXPORT_MANIFEST_CODE)).toBe(true);
    expect(
      isRiderSheetExportManifestCode('RIDER_SHEET_FOR_EXPORT_MANIFEST_REPORT_20FORMAT'),
    ).toBe(true);
    expect(isRiderSheetExportManifestCode('IMPORT_CARGO_MANIFEST_REPORT_FORMAT')).toBe(false);
  });

  it('matches sample structure without truncating company or container cells', async () => {
    const blob = await generateRiderSheetExportManifestPdf(RIDER_SHEET_EXPORT_MANIFEST_CODE, {
      companyName: 'Zoyan Logistics',
      companyAddress: 'QuickParcel hub - Dubai Logistics Free Zone Building 7',
      companyPhone: '+97140000000',
      companyEmail: 'ops@zoyan.example',
      companyWeb: 'www.zoyan.example',
      jobNumber: 'CCDXBSI18000060',
      invoiceDate: '23-NOV-18',
      pol: 'CHENNAI (EX MADRAS), INDIA',
      pod: 'JEBEL ALI, UAE',
      carrier: 'CMA CGM & ANL LLC',
      vesselFlight: 'MAERSK CHARLIE / V033',
      containerNo: 'MAEU9876543',
      containerType: "20' STANDARD",
      sealNo: 'SL001234',
      commodity: 'CONSOLE CONTAINER',
      printedBy: 'ops@zoyan.example',
    });
    expect(blob).toBeTruthy();
    expect(blob!.size).toBeGreaterThan(800);

    const page1 = await pdfTextAll(blob!);
    expect(page1).toMatch(/RIDER SHEET FOR EXPORT MANIFEST/i);
    expect(page1).toMatch(/JOB NO/i);
    expect(page1).toMatch(/CCDXBSI18000060/);
    expect(page1).toMatch(/ZOYAN LOGISTICS|Zoyan Logistics/i);
    expect(page1).toMatch(/QuickParcel hub/i);
    expect(page1).toMatch(/Dubai Logistics Free Zone/i);
    expect(page1).toMatch(/Port of Loading/i);
    expect(page1).toMatch(/CHENNAI/);
    expect(page1).toMatch(/Port of Discharge/i);
    expect(page1).toMatch(/JEBEL ALI/i);
    expect(page1).toMatch(/Carrier/i);
    expect(page1).toMatch(/CMA CGM/i);
    expect(page1).toMatch(/Vessel\s*\/\s*Voyage/i);
    expect(page1).toMatch(/MAERSK CHARLIE/i);
    expect(page1).toMatch(/Container No/i);
    expect(page1).toMatch(/MAEU9876543/);
    expect(page1).toMatch(/20'\s*STANDARD/i);
    expect(page1).toMatch(/SL001234/);
    expect(page1).toMatch(/CONSOLE CONTAINER/i);
    expect(page1).toMatch(/KingFisher Wings/i);
    expect(page1).not.toMatch(/FRESA DEMO|Powered by Fresa|Powered By : Fresa/i);
  }, 30_000);

  it('grows description cell for long container text', async () => {
    const blob = await generateRiderSheetExportManifestPdf(RIDER_SHEET_EXPORT_MANIFEST_CODE, {
      companyName: 'Northwind Logistics',
      jobNumber: 'JOB-RIDER-1',
      tableRows: [
        [
          'CONT1234567',
          "40' HC",
          'SEAL999',
          'CONSOLE CONTAINER WITH EXTENDED DESCRIPTION THAT WRAPS ACROSS MULTIPLE LINES WITHOUT CLIPPING',
        ],
      ],
      entityBound: true,
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/CONT1234567/);
    expect(text).toMatch(/EXTENDED\s+DESCRIPTION/i);
    expect(text).toMatch(/WITHOUT\s+CLIPPING/i);
  }, 30_000);
});
