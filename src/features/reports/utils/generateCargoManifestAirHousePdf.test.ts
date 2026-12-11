import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  CARGO_MANIFEST_AIR_HOUSE_CODE,
  generateCargoManifestAirHousePdf,
  isCargoManifestAirHouseCode,
} from './generateCargoManifestAirHousePdf';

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

describe('generateCargoManifestAirHousePdf', () => {
  it('recognises Cargo Manifest Air House code and aliases', () => {
    expect(isCargoManifestAirHouseCode(CARGO_MANIFEST_AIR_HOUSE_CODE)).toBe(true);
    expect(isCargoManifestAirHouseCode('CARGO_MANIFEST_AIR_HOUSE_REPORT_20FORMAT')).toBe(
      true,
    );
    expect(isCargoManifestAirHouseCode('IMPORT_CARGO_MANIFEST_REPORT_FORMAT')).toBe(false);
  });

  it('matches sample structure without truncating parties or goods', async () => {
    const blob = await generateCargoManifestAirHousePdf(CARGO_MANIFEST_AIR_HOUSE_CODE, {
      companyName: 'Zoyan Logistics',
      companyAddress: 'QuickParcel hub - Dubai Logistics Free Zone Building 7',
      companyPhone: '+97140000000',
      companyEmail: 'ops@zoyan.example',
      companyWeb: 'www.zoyan.example',
      hawbNo: 'MAA/DXB/1900014',
      jobNumber: 'CCDXBAE19000014',
      mawbNo: '176-12345678',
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
      notifyLines: [
        'AL NASER TRADING COMPANY LLC',
        '30 AL MAKTHOOM BUILDING',
        'NEAR MUBARAK CENTRE ROUND ABOUT',
        'AL NABHA SHARJAH',
        'UNITED ARAB EMIRATES',
      ],
      placeOfReceipt: 'CHENNAI',
      pol: 'CHENNAI, INDIA',
      pod: 'DUBAI INTERNATIONAL AIRPORT, UNITED ARAB EMIRATES',
      placeOfDelivery: 'DUBAI',
      etd: '20-FEB-19',
      eta: '20-FEB-19',
      carrier: 'EMIRATES',
      vesselFlight: 'EK9876 / EK9876',
      incoterm: 'PREPAID',
      commodity: 'PAPER CUPS',
      pieces: '100',
      grossWeight: '1,250.00',
      measurement: '1,250.00',
      remarks: 'DAILY FLIGHT TO DXB',
      printedBy: 'ops@zoyan.example',
    });
    expect(blob).toBeTruthy();
    expect(blob!.size).toBeGreaterThan(800);

    const page1 = await pdfTextAll(blob!);
    expect(page1).toMatch(/AIR CARGO MANIFEST\s*\/\s*HAWB NO/i);
    expect(page1).toMatch(/MAA\/DXB\/1900014/);
    expect(page1).toMatch(/ZOYAN LOGISTICS|Zoyan Logistics/i);
    expect(page1).toMatch(/QuickParcel hub/i);
    expect(page1).toMatch(/Shipper/i);
    expect(page1).toMatch(/BABU SECTOR/i);
    expect(page1).toMatch(/NEELANKARAI/);
    expect(page1).toMatch(/Consignee/i);
    expect(page1).toMatch(/AL NASER TRADING/i);
    expect(page1).toMatch(/Delivery Agent/i);
    expect(page1).toMatch(/Notify/i);
    expect(page1).toMatch(/Booking No/i);
    expect(page1).toMatch(/HAWB No/i);
    expect(page1).toMatch(/Job No/i);
    expect(page1).toMatch(/CCDXBAE19000014/);
    expect(page1).toMatch(/MAWB No/i);
    expect(page1).toMatch(/176-12345678/);
    expect(page1).toMatch(/Place of Receipt/i);
    expect(page1).toMatch(/CHENNAI/);
    expect(page1).toMatch(/Port of Arrival/i);
    expect(page1).toMatch(/DUBAI INTERNATIONAL AIRPORT/i);
    expect(page1).toMatch(/Port of Departure/i);
    expect(page1).toMatch(/Place of Delivery/i);
    expect(page1).toMatch(/Airline/i);
    expect(page1).toMatch(/EMIRATES/);
    expect(page1).toMatch(/Flight Name\s*\/\s*No/i);
    expect(page1).toMatch(/EK9876/);
    expect(page1).toMatch(/PP\/CC/i);
    expect(page1).toMatch(/PREPAID/i);
    expect(page1).toMatch(/Goods Description/i);
    expect(page1).toMatch(/STC:\s*PAPER CUPS/i);
    expect(page1).toMatch(/No of Pkgs/i);
    expect(page1).toMatch(/\b100\b/);
    expect(page1).toMatch(/G\.Weight/i);
    expect(page1).toMatch(/1,250\.00/);
    expect(page1).toMatch(/V\.Weight/i);
    expect(page1).toMatch(/Remarks/i);
    expect(page1).toMatch(/DAILY FLIGHT TO DXB/i);
    expect(page1).toMatch(/Terms and Conditions/i);
    expect(page1).toMatch(/KingFisher Wings/i);
    expect(page1).not.toMatch(/FRESA DEMO|Powered by Fresa|Powered By : Fresa/i);
  }, 30_000);

  it('grows party and goods cells for long live text', async () => {
    const blob = await generateCargoManifestAirHousePdf(CARGO_MANIFEST_AIR_HOUSE_CODE, {
      companyName: 'Northwind Logistics',
      hawbNo: 'BOM/DXB/9900099',
      jobNumber: 'JOB-AIR-1',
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
        'STC: ASSORTED PAPER PRODUCTS INCLUDING CUPS PLATES AND PACKAGING MATERIALS FOR RETAIL DISTRIBUTION',
      pieces: '250',
      grossWeight: '3,450.75',
      measurement: '3,800.00',
      entityBound: true,
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/BOM\/DXB\/9900099/);
    expect(text).toMatch(/EXTENDED ADDRESS LINE/i);
    expect(text).toMatch(/WITHOUT CLIPPING/i);
    expect(text).toMatch(/ASSORTED PAPER PRODUCTS/i);
    expect(text).toMatch(/RETAIL DISTRIBUTION/i);
    expect(text).toMatch(/3,450\.75/);
  }, 30_000);
});
