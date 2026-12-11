import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  SHIPMENT_FREIGHT_MANIFEST_CODE,
  generateShipmentFreightManifestPdf,
  isShipmentFreightManifestCode,
} from './generateShipmentFreightManifestPdf';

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

describe('generateShipmentFreightManifestPdf', () => {
  it('recognises the Shipment Freight Manifest code', () => {
    expect(isShipmentFreightManifestCode(SHIPMENT_FREIGHT_MANIFEST_CODE)).toBe(true);
    expect(
      isShipmentFreightManifestCode('FREIGHT_MANIFEST_LCL_EXPORTS_REPORT_FORMAT'),
    ).toBe(false);
  });

  it('matches Fresa sample structure without truncating parties or charges', async () => {
    const blob = await generateShipmentFreightManifestPdf(SHIPMENT_FREIGHT_MANIFEST_CODE, {
      companyName: 'Zoyan Logistics',
      companyAddress: 'Dubai, UAE',
      companyPhone: '+97140000000',
      companyEmail: 'ops@zoyan.example',
      companyWeb: 'www.zoyan.example',
      jobNumber: 'CAE190028',
      hblNo: 'MAA/DXB/1900014',
      referenceNo: '17623456882',
      vesselFlight: 'EK9876 / EK9876',
      etd: '20-FEB-19',
      eta: '20-FEB-19',
      carrier: 'EMIRATES',
      loadType: 'AIR',
      pol: 'CHENNAI, INDIA',
      pod: 'DUBAI INTERNATIONAL AIRPORT, UNITED ARAB EMIRATES',
      placeOfDelivery: 'DUBAI',
      containerNo: 'PACKAGES',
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
      notifyLines: [
        'AL NASER TRADING COMPANY LLC',
        '30 AL MAKTHOOM BUILDING',
        'NEAR MUBARAK CENTRE ROUND ABOUT',
        'AL NABHA SHARJAH',
        'UNITED ARAB EMIRATES',
      ],
      marks: 'CTN - 1-20',
      commodity: 'PAPER CUPS',
      pieces: '100',
      grossWeight: '1,250.00',
      measurement: '1.00',
      currencyCode: 'USD',
      lines: [{ description: 'FREIGHT CHARGE', amount: '2,500.00' }],
      printedBy: 'ops@zoyan.example',
    });
    expect(blob).toBeTruthy();
    expect(blob!.size).toBeGreaterThan(1_200);

    const { text } = await pdfTextAll(blob!);
    const page1 = text[0] || '';
    expect(page1).toMatch(/FREIGHT MANIFEST/i);
    expect(page1).toMatch(/BL No/i);
    expect(page1).toMatch(/MAA\/DXB\/1900014/);
    expect(page1).toMatch(/ZOYAN LOGISTICS|Zoyan Logistics/i);
    expect(page1).toMatch(/Job No/i);
    expect(page1).toMatch(/Shipper\s*\/\s*Consignee/i);
    expect(page1).toMatch(/Marks and Nos/i);
    expect(page1).toMatch(/Description of Goods/i);
    expect(page1).toMatch(/BABU SECTOR/i);
    expect(page1).toMatch(/AL NASER TRADING/i);
    expect(page1).toMatch(/NEELANKARAI/i);
    expect(page1).toMatch(/CTN\s*-\s*1-20/i);
    expect(page1).toMatch(/STC:\s*PAPER CUPS/i);
    expect(page1).toMatch(/FREIGHT CHARGE/i);
    expect(page1).toMatch(/2,500\.00|2500/);
    expect(page1).toMatch(/Currency/i);
    expect(page1).toMatch(/FCY Amount/i);
    expect(page1).toMatch(/KingFisher Wings/i);
    expect(page1).not.toMatch(/FRESA DEMO|Powered by Fresa|Powered By : Fresa/i);
  }, 30_000);

  it('grows row height for long shipper/consignee without collapsing', async () => {
    const longParty = Array.from({ length: 18 }, (_, i) => `Address line ${i + 1} detail block`).join(
      '\n',
    );
    const blob = await generateShipmentFreightManifestPdf(SHIPMENT_FREIGHT_MANIFEST_CODE, {
      companyName: 'Northwind Logistics',
      hblNo: 'BL-LONG-1',
      shipperLines: ['SHIPPER CO', ...longParty.split('\n').slice(0, 9)],
      consigneeLines: ['CONSIGNEE CO', ...longParty.split('\n').slice(9)],
      marks: 'MARKS-1',
      commodity: 'GENERAL CARGO PARTS AND ACCESSORIES WITH LONG DESCRIPTION',
      pieces: '12',
      grossWeight: '900.00',
      measurement: '2.40',
      lines: [
        { description: 'FREIGHT CHARGE', amount: '100.00' },
        { description: 'FUEL SURCHARGE', amount: '50.00' },
      ],
      entityBound: true,
    });
    expect(blob).toBeTruthy();
    const { text } = await pdfTextAll(blob!);
    const all = text.join(' ');
    expect(all).toMatch(/SHIPPER CO/);
    expect(all).toMatch(/CONSIGNEE CO/);
    expect(all).toMatch(/Address line 1/);
    expect(all).toMatch(/FUEL SURCHARGE/);
    expect(all).toMatch(/Total/i);
  }, 45_000);
});
