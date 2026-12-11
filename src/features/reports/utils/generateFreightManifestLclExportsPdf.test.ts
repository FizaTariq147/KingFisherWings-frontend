import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  FREIGHT_MANIFEST_LCL_EXPORTS_CODE,
  generateFreightManifestLclExportsPdf,
  isFreightManifestLclExportsCode,
} from './generateFreightManifestLclExportsPdf';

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

describe('generateFreightManifestLclExportsPdf', () => {
  it('recognises the LCL Exports freight manifest code', () => {
    expect(isFreightManifestLclExportsCode(FREIGHT_MANIFEST_LCL_EXPORTS_CODE)).toBe(true);
    expect(isFreightManifestLclExportsCode('SHIPMENT_FREIGHT_MANIFEST_REPORT_FORMAT')).toBe(
      false,
    );
  });

  it('matches Fresa sample structure (Delivery Agent, pin columns, freight in commodity)', async () => {
    const blob = await generateFreightManifestLclExportsPdf(FREIGHT_MANIFEST_LCL_EXPORTS_CODE, {
      companyName: 'Zoyan Logistics',
      companyAddress: 'Dubai, United Arab Emirates',
      companyPhone: '+97140000000',
      companyEmail: 'ops@zoyan.example',
      jobNumber: 'B/EXP/19/0254',
      hblNo: 'PLMAAJEA00081',
      referenceNo: 'MBLCOPY87667888',
      vesselFlight: 'EVERGREEN MARINE / 9887',
      etd: '29-JAN-19',
      eta: '07-FEB-19',
      carrier: 'EVERGREEN',
      pol: 'CHENNAI (EX MADRAS), INDIA',
      pod: 'JEBEL ALI, UNITED ARAB EMIRATES',
      placeOfReceipt: 'CHENNAI (EX MADRAS), INDIA',
      placeOfDelivery: 'JEBEL ALI, UNITED ARAB EMIRATES',
      containerNo: 'TCNU9876577',
      containerType: "20' DC",
      sealNo: 'SL345566',
      shipperLines: ['4G LOGISTICS INDIA PVT LTD', 'CHENNAI INDIA'],
      notifyLines: ['AL NASER TRADING COMPANY LLC', 'SHARJAH UAE'],
      consigneeLines: ['AL NASER TRADING COMPANY LLC', 'SHARJAH UAE'],
      commodity: 'VALVE MATERIALS',
      freightTermsNote: 'FREIGHT PREPAID\nALL DESTINATION\nCHARGES ARE\nCONSIGNEE ACCOUNT',
      marks: '4G CARGO',
      pieces: '15',
      grossWeight: '2,400.000',
      measurement: '3.500',
      remarks: 'NON STACKABLE CARGO',
      currencyCode: 'USD',
      lines: [
        { description: 'Ocean Freight', amount: '450.00', currency: 'USD' },
        { description: 'THC', amount: '75.00', currency: 'USD' },
      ],
      printedBy: 'OPS',
    });
    expect(blob).toBeTruthy();
    expect(blob!.size).toBeGreaterThan(1_000);

    const { text } = await pdfTextAll(blob!);
    const page1 = text[0] || '';
    expect(page1).toMatch(/FREIGHT MANIFEST/i);
    expect(page1).toMatch(/Delivery Agent/i);
    expect(page1).toMatch(/ZOYAN LOGISTICS|Zoyan Logistics/i);
    expect(page1).toMatch(/PHONE:/i);
    expect(page1).toMatch(/EMAIL:/i);
    expect(page1).toMatch(/MBL No\./i);
    expect(page1).toMatch(/Vessel\s*\/\s*Voyage/i);
    expect(page1).toMatch(/PP\/CC/i);
    expect(page1).toMatch(/POR|POL|POD|POF/i);
    expect(page1).toMatch(/Container No\./i);
    expect(page1).toMatch(/Seal No\./i);
    expect(page1).toMatch(/BL No\./i);
    expect(page1).toMatch(/No\. of Pcs/i);
    expect(page1).toMatch(/Shipper & Address/i);
    expect(page1).toMatch(/Consignee & Address/i);
    expect(page1).toMatch(/Commodity Description/i);
    expect(page1).toMatch(/\bCharges\b/);
    expect(page1).toMatch(/Ocean Freight/i);
    expect(page1).toMatch(/\(SH\)4G\s*LOGISTICS/i);
    expect(page1).toMatch(/\(NT\)AL\s+NASER/i);
    expect(page1).toMatch(/FREIGHT PREPAID/i);
    expect(page1).toMatch(/Printed By/i);
    expect(page1).toMatch(/KingFisher Wings/i);
    expect(page1).not.toMatch(/FRESA DEMO|Powered by Fresa|Powered By : Fresa/i);
  }, 30_000);

  it('repeats header chrome on continuation pages like the sample', async () => {
    const manyRows = Array.from({ length: 12 }, (_, i) => [
      `PLMAAJEA${String(i + 1).padStart(4, '0')}`,
      'INMAA',
      'AEJEA',
      `(SH)Shipper ${i + 1}\nAddress line that wraps for dynamic row height\nMore address detail`,
      `Consignee ${i + 1}\nBuilding and street that also wraps`,
      `STC: GOODS ${i + 1}\nFREIGHT PREPAID`,
      `MARK-${i + 1}`,
      '10',
      '1,000.000',
      '2.000',
      i === 0 ? 'Ocean Freight USD 100.00' : '',
      `Remark ${i + 1}`,
    ]);

    const blob = await generateFreightManifestLclExportsPdf(FREIGHT_MANIFEST_LCL_EXPORTS_CODE, {
      companyName: 'Northwind Logistics',
      companyAddress: 'Dubai UAE',
      jobNumber: 'JOB-OVERFLOW',
      referenceNo: 'MBL-OVERFLOW-1',
      vesselFlight: 'TEST VESSEL / V1',
      etd: '01-JAN-26',
      eta: '15-JAN-26',
      tableRows: manyRows,
      entityBound: true,
    });
    expect(blob).toBeTruthy();

    const { pages, text } = await pdfTextAll(blob!);
    expect(pages).toBeGreaterThan(1);
    for (let i = 0; i < pages; i++) {
      expect(text[i]).toMatch(/FREIGHT MANIFEST/i);
      expect(text[i]).toMatch(/Delivery Agent/i);
      expect(text[i]).toMatch(/MBL No\./i);
      expect(text[i]).toMatch(/BL No\./i);
    }
    expect(text[pages - 1]).toMatch(/Total\s*:/i);
  }, 45_000);
});
