import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  CARGO_ARRIVAL_NOTICE_AIR_CODE,
  generateCargoArrivalNoticeAirPdf,
  isCargoArrivalNoticeAirCode,
} from './generateCargoArrivalNoticeAirPdf';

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

describe('generateCargoArrivalNoticeAirPdf', () => {
  it('recognises Cargo Arrival Notice Air code and aliases', () => {
    expect(isCargoArrivalNoticeAirCode(CARGO_ARRIVAL_NOTICE_AIR_CODE)).toBe(true);
    expect(isCargoArrivalNoticeAirCode('CARGO_ARRIVAL_NOTICE_AIR_RPM_REF_49')).toBe(true);
    expect(
      isCargoArrivalNoticeAirCode('CARGO_ARRIVAL_NOTICE_AIR_REPORT_20FORMAT'),
    ).toBe(true);
    expect(
      isCargoArrivalNoticeAirCode('CARGO_ARRIVAL_NOTICE_AIR_WITHOUT_CHARGES_REPORT_FORMAT'),
    ).toBe(false);
    expect(isCargoArrivalNoticeAirCode('AIR_SHIPMENT_PROFIT_AND_LOSS_REPORT_FORMAT')).toBe(
      false,
    );
  });

  it('matches reference layout without truncating parties or charges', async () => {
    const blob = await generateCargoArrivalNoticeAirPdf(CARGO_ARRIVAL_NOTICE_AIR_CODE, {
      companyName: 'Zoyan Logistics',
      companyAddress: 'QuickParcel hub - Dubai Logistics Free Zone',
      companyPhone: '+97140000000',
      companyEmail: 'ops@zoyan.example',
      companyWeb: 'www.zoyan.example',
      jobNumber: 'CAI190005',
      mawbNo: 'MAWB98777777',
      hawbNo: 'AWB91384768',
      invoiceDate: '18-FEB-19',
      billToName: 'BABU SECTOR PTLTD',
      billToAddress: '144/8 NALLATHAMBI STREET, NEELANKARAI CHENNAI',
      shipperLines: [
        'AL NASER TRADING COMPANY LLC',
        '30 AL MAKTHOOM BUILDING',
        'NEAR MUBARAK CENTRE ROUND ABOUT',
        'AL NABHA SHARJAH',
        'UNITED ARAB EMIRATES',
      ],
      consigneeLines: [
        'BABU SECTOR PTLTD',
        '144/8 NALLATHAMBI STREET, NEELANKARAI',
        'CHENNAI TAMIL NADU INDIA',
      ],
      notifyLines: [
        'BABU SECTOR PTLTD',
        '144/8 NALLATHAMBI STREET, NEELANKARAI',
        'CHENNAI TAMIL NADU INDIA',
      ],
      placeOfReceipt: 'DUBAI',
      pol: 'DUBAI INTERNATIONAL AIRPORT, UNITED ARAB EMIRATES',
      pod: 'CHENNAI, INDIA',
      placeOfDelivery: 'CHENNAI AIRPORT',
      etd: '18-FEB-19',
      eta: '19-FEB-19',
      carrier: 'EMIRATES',
      vesselFlight: 'EK / 176',
      freightTermsNote: 'PREPAID',
      igmNo: '9876777',
      voyageNo: '1289 / 127',
      commodity: 'VALVE MATERIALS',
      pieces: '5',
      grossWeight: '375.000',
      measurement: '375.000',
      printedBy: 'ops@zoyan.example',
      remarks: 'VALVES',
    });
    expect(blob).toBeTruthy();
    expect(blob!.size).toBeGreaterThan(1000);

    const page1 = await pdfTextAll(blob!);
    expect(page1).toMatch(/CARGO ARRIVAL NOTICE/i);
    expect(page1).toMatch(/HAWB/);
    expect(page1).toMatch(/AWB91384768/);
    expect(page1).toMatch(/ZOYAN LOGISTICS|Zoyan Logistics/i);
    expect(page1).toMatch(/Client/i);
    expect(page1).toMatch(/BABU SECTOR/i);
    expect(page1).toMatch(/Shipper/i);
    expect(page1).toMatch(/AL NASER TRADING/i);
    expect(page1).toMatch(/Consignee/i);
    expect(page1).toMatch(/NEELANKARAI/);
    expect(page1).toMatch(/Notify1/i);
    expect(page1).toMatch(/Job No/i);
    expect(page1).toMatch(/CAI190005/);
    expect(page1).toMatch(/MAWB No/i);
    expect(page1).toMatch(/MAWB98777777/);
    expect(page1).toMatch(/Port of Loading/i);
    expect(page1).toMatch(/DUBAI INTERNATIONAL AIRPORT/i);
    expect(page1).toMatch(/Port of Discharge/i);
    expect(page1).toMatch(/CHENNAI/);
    expect(page1).toMatch(/Airline/i);
    expect(page1).toMatch(/EMIRATES/);
    expect(page1).toMatch(/Flight Name/i);
    expect(page1).toMatch(/EK\s*\/\s*176/);
    expect(page1).toMatch(/Goods Description/i);
    expect(page1).toMatch(/STC:\s*VALVE MATERIALS/i);
    expect(page1).toMatch(/375\.000/);
    expect(page1).toMatch(/Charge/i);
    expect(page1).toMatch(/DELIVERY ORDER FEE/i);
    expect(page1).toMatch(/Terms & Conditions/i);
    expect(page1).toMatch(/Remarks/i);
    expect(page1).toMatch(/VALVES/);
    expect(page1).toMatch(/KingFisher Wings/i);
    expect(page1).not.toMatch(/FRESA DEMO|Powered by Fresa|Powered By : Fresa/i);
  }, 30_000);

  it('grows party cells and uses live charge lines when entity-bound', async () => {
    const blob = await generateCargoArrivalNoticeAirPdf(CARGO_ARRIVAL_NOTICE_AIR_CODE, {
      companyName: 'Northwind Logistics',
      hawbNo: 'HAWB-LONG-9999',
      billToName: 'NORTHWIND CLIENT WITH EXTENDED NAME THAT MUST WRAP WITHOUT CLIPPING',
      billToAddress: 'INDUSTRIAL ESTATE PHASE TWO BLOCK C UNIT 14 MUMBAI',
      shipperLines: [
        'EXTENDED SHIPPER PRIVATE LIMITED WITH LONG ADDRESS LINE FOR WRAPPING',
        'WAREHOUSE COMPLEX NEAR HIGHWAY JUNCTION',
      ],
      consigneeLines: ['GULF CONSIGNEE LLC', 'AL QUOZ INDUSTRIAL AREA'],
      commodity: 'ASSORTED PARTS',
      pieces: '12',
      grossWeight: '900.000',
      lines: [
        { description: 'DELIVERY ORDER FEE', amount: '2500.00', taxAmount: '450.00' },
        { description: 'HANDLING FEE', amount: '100.00', taxAmount: '18.00' },
      ],
      carrier: 'QATAR AIRWAYS',
      entityBound: true,
    });
    expect(blob).toBeTruthy();
    const page1 = await pdfTextAll(blob!);
    expect(page1).toMatch(/CARGO ARRIVAL NOTICE/i);
    expect(page1).toMatch(/HAWB-LONG-9999/);
    expect(page1).toMatch(/NORTHWIND CLIENT WITH EXTENDED NAME/);
    expect(page1).toMatch(/EXTENDED SHIPPER PRIVATE LIMITED/);
    expect(page1).toMatch(/GULF CONSIGNEE/);
    expect(page1).toMatch(/STC:\s*ASSORTED PARTS/i);
    expect(page1).toMatch(/DELIVERY ORDER FEE/);
    expect(page1).toMatch(/HANDLING FEE/);
    expect(page1).toMatch(/QATAR AIRWAYS/);
    expect(page1).not.toMatch(/BABU SECTOR|AL NASER TRADING|VALVE MATERIALS/i);
  }, 30_000);
});
