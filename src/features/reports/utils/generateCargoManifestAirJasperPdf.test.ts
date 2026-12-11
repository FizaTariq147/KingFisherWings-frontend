import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  CARGO_MANIFEST_AIR_JASPER_CODE,
  generateCargoManifestAirJasperPdf,
  isCargoManifestAirJasperCode,
} from './generateCargoManifestAirJasperPdf';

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

describe('generateCargoManifestAirJasperPdf', () => {
  it('recognises Cargo Manifest Air Jasper code and aliases', () => {
    expect(isCargoManifestAirJasperCode(CARGO_MANIFEST_AIR_JASPER_CODE)).toBe(true);
    expect(isCargoManifestAirJasperCode('CARGO_MANIFEST_AIR_JASPER_REPORT_20FORMAT')).toBe(
      true,
    );
    expect(isCargoManifestAirJasperCode('CARGO_MANIFEST_AIR_HOUSE_REPORT_FORMAT')).toBe(false);
  });

  it('matches sample structure with larger letterhead and no clipped parties', async () => {
    const blob = await generateCargoManifestAirJasperPdf(CARGO_MANIFEST_AIR_JASPER_CODE, {
      companyName: 'Zoyan Logistics',
      companyAddress: 'QuickParcel hub - Dubai Logistics Free Zone Building 7',
      companyPhone: '+97140000000',
      companyEmail: 'ops@zoyan.example',
      companyWeb: 'www.zoyan.example',
      hawbNo: 'MAA/DXB/1900014',
      jobNumber: 'CAE250025',
      mawbNo: '17623565652',
      invoiceDate: '18-FEB-19',
      shipperLines: [
        'BABU SECTOR PTLTD',
        '144/78B GKM TOWERS',
        'MUTHUSAMY STREET, NEAR A2B SIGNAL, NEELANKARAI',
        'CHENNAI TAMILNADU INDIA',
      ],
      consigneeLines: [
        'AL NASER TRADING COMPANY LLC',
        '30 AL MAKTHOOM BUILDING',
        'NEAR MUBARAK CENTRE ROUND ABOUT',
        'AL NABHA SHARJAH',
        'UNITED ARAB EMIRATES',
      ],
      pol: 'CHENNAI, INDIA',
      pod: 'DUBAI INTERNATIONAL AIRPORT, UNITED ARAB EMIRATES',
      placeOfDelivery: 'DXB',
      etd: '20-FEB-19',
      carrier: 'EMIRATES',
      vesselFlight: 'EK8567/EK5676',
      commodity: 'PAPER CUPS',
      pieces: '100',
      grossWeight: '1,250.000',
      printedBy: 'ops@zoyan.example',
    });
    expect(blob).toBeTruthy();
    expect(blob!.size).toBeGreaterThan(800);

    const page1 = await pdfTextAll(blob!);
    expect(page1).toMatch(/AIR CARGO MANIFEST/i);
    expect(page1).toMatch(/ZOYAN LOGISTICS|Zoyan Logistics/i);
    expect(page1).toMatch(/QuickParcel hub/i);
    expect(page1).toMatch(/Owner Operator/i);
    expect(page1).toMatch(/EMIRATES/);
    expect(page1).toMatch(/Flight No\.\s*\/\s*Date/i);
    expect(page1).toMatch(/EK8567/);
    expect(page1).toMatch(/Port of Loading/i);
    expect(page1).toMatch(/CHENNAI/);
    expect(page1).toMatch(/Port of Unloading/i);
    expect(page1).toMatch(/DUBAI INTERNATIONAL AIRPORT/i);
    expect(page1).toMatch(/Consolidator/i);
    expect(page1).toMatch(/Delivery Agent/i);
    expect(page1).toMatch(/MAWB NO/i);
    expect(page1).toMatch(/17623565652/);
    expect(page1).toMatch(/JOB NO/i);
    expect(page1).toMatch(/CAE250025/);
    expect(page1).toMatch(/HAWB NO/i);
    expect(page1).toMatch(/MAA\/DXB\/1900\s*014/);
    expect(page1).toMatch(/NO OF\s+PCS/i);
    expect(page1).toMatch(/\b100\b/);
    expect(page1).toMatch(/WT\.IN KG\/LB/i);
    expect(page1).toMatch(/1,250\.000/);
    expect(page1).toMatch(/SHIPPER NAME/i);
    expect(page1).toMatch(/BABU SECTOR/i);
    expect(page1).toMatch(/NEELANKARAI/);
    expect(page1).toMatch(/CONSIGNEE NAME/i);
    expect(page1).toMatch(/AL NASER TRADING/i);
    expect(page1).toMatch(/NATURE OF GOODS/i);
    expect(page1).toMatch(/STC:\s*PAPER CUPS/i);
    expect(page1).toMatch(/AGENT\s*\/\s*DEST/i);
    expect(page1).toMatch(/TOTAL NO OF HAWB/i);
    expect(page1).toMatch(/Printed By/i);
    expect(page1).toMatch(/KingFisher Wings/i);
    expect(page1).not.toMatch(/FRESA DEMO|Powered by Fresa|Powered By : Fresa/i);
  }, 30_000);

  it('grows shipper/consignee cells for long live text', async () => {
    const blob = await generateCargoManifestAirJasperPdf(CARGO_MANIFEST_AIR_JASPER_CODE, {
      companyName: 'Northwind Logistics',
      hawbNo: 'BOM/DXB/9900099',
      jobNumber: 'JOB-JASPER-1',
      shipperLines: [
        'NORTHWIND SHIPPER PRIVATE LIMITED WITH EXTENDED ADDRESS LINE FOR WRAPPING',
        'INDUSTRIAL ESTATE PHASE TWO BLOCK C UNIT 14 NEAR HIGHWAY JUNCTION',
        'MUMBAI MAHARASHTRA INDIA 400001',
      ],
      consigneeLines: [
        'GULF CONSIGNEE TRADING LLC WITH EXTENDED NAME THAT MUST WRAP WITHOUT CLIPPING',
        'WAREHOUSE 12 AL QUOZ INDUSTRIAL AREA',
        'DUBAI UNITED ARAB EMIRATES',
      ],
      commodity:
        'STC: ASSORTED PAPER PRODUCTS INCLUDING CUPS PLATES AND PACKAGING MATERIALS',
      pieces: '250',
      grossWeight: '3,450.750',
      entityBound: true,
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/BOM\/DXB\/9900\s*099/);
    expect(text).toMatch(/EXTENDED ADDRESS LINE/i);
    expect(text).toMatch(/WITHOUT\s+CLIPPING/i);
    expect(text).toMatch(/ASSORTED\s+PAPER\s+PRODUCTS/i);
    expect(text).toMatch(/3,450\.750/);
  }, 30_000);
});
