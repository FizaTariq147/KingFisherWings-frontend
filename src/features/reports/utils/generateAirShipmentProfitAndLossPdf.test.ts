import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  AIR_SHIPMENT_PROFIT_AND_LOSS_CODE,
  AIR_SHIPMENT_PROFIT_AND_LOSS_FORMAT_1_CODE,
  generateAirShipmentProfitAndLossPdf,
  isAirShipmentProfitAndLossCode,
  isAirShipmentProfitAndLossFormat1,
} from './generateAirShipmentProfitAndLossPdf';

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

describe('generateAirShipmentProfitAndLossPdf', () => {
  it('recognises Air Shipment P&L code and aliases', () => {
    expect(isAirShipmentProfitAndLossCode(AIR_SHIPMENT_PROFIT_AND_LOSS_CODE)).toBe(true);
    expect(isAirShipmentProfitAndLossCode(AIR_SHIPMENT_PROFIT_AND_LOSS_FORMAT_1_CODE)).toBe(
      true,
    );
    expect(
      isAirShipmentProfitAndLossCode('AIR_SHIPMENT_PROFIT_AND_LOSS_REPORT_20FORMAT'),
    ).toBe(true);
    expect(isAirShipmentProfitAndLossCode('BARCODE_AWB_REPORT_FORMAT')).toBe(false);
    expect(isAirShipmentProfitAndLossFormat1(AIR_SHIPMENT_PROFIT_AND_LOSS_CODE)).toBe(false);
    expect(isAirShipmentProfitAndLossFormat1(AIR_SHIPMENT_PROFIT_AND_LOSS_FORMAT_1_CODE)).toBe(
      true,
    );
  });

  it('matches reference layout without truncating parties or charges', async () => {
    const blob = await generateAirShipmentProfitAndLossPdf(
      AIR_SHIPMENT_PROFIT_AND_LOSS_CODE,
      {
        companyName: 'Zoyan Logistics',
        companyAddress: 'QuickParcel hub - Dubai Logistics Free Zone',
        companyPhone: '+97140000000',
        companyEmail: 'ops@zoyan.example',
        companyWeb: 'www.zoyan.example',
        shipmentNumber: 'B/AI/19/0041',
        jobNumber: 'CAI190005',
        mawbNo: 'MAWB98777777',
        hblNo: 'AWB91384768',
        invoiceDate: '18-FEB-19',
        billToName: '4G LOGISTICS INDIA PVT LTD',
        billToAddress:
          '10 DBS CENTRE NUNGAMBAKKAM HIGH ROAD NUNGAMBAKKAM CHENNAI TAMIL NADU 600084 INDIA',
        billToEmail: 'ram@example.com',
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
        commodity: 'VALVE MATERIALS',
        pieces: '5',
        grossWeight: '375.000',
        measurement: '3.700',
        netWeight: '360.000',
        printedBy: 'ops@zoyan.example',
      },
    );
    expect(blob).toBeTruthy();
    expect(blob!.size).toBeGreaterThan(1000);

    const page1 = await pdfTextAll(blob!);
    expect(page1).toMatch(/SHIPMENT PROFIT AND LOSS/i);
    expect(page1).toMatch(/SHIPMENT NO/i);
    expect(page1).toMatch(/B\/AI\/19\/0041/);
    expect(page1).toMatch(/ZOYAN LOGISTICS|Zoyan Logistics/i);
    expect(page1).toMatch(/Client/i);
    expect(page1).toMatch(/4G LOGISTICS/i);
    expect(page1).toMatch(/NUNGAMBAKKAM/);
    expect(page1).toMatch(/Shipper/i);
    expect(page1).toMatch(/AL NASER TRADING/i);
    expect(page1).toMatch(/Consignee/i);
    expect(page1).toMatch(/BABU SECTOR/i);
    expect(page1).toMatch(/NEELANKARAI/);
    expect(page1).toMatch(/Notify1/i);
    expect(page1).toMatch(/MBL No/i);
    expect(page1).toMatch(/MAWB98777777/);
    expect(page1).toMatch(/HBL No/i);
    expect(page1).toMatch(/AWB91384768/);
    expect(page1).toMatch(/Port of Loading/i);
    expect(page1).toMatch(/DUBAI INTERNATIONAL AIRPORT/i);
    expect(page1).toMatch(/Port of Discharge/i);
    expect(page1).toMatch(/CHENNAI/);
    expect(page1).toMatch(/Carrier/i);
    expect(page1).toMatch(/EMIRATES/);
    expect(page1).toMatch(/Vessel\s*\/\s*Voyage/i);
    expect(page1).toMatch(/Description/i);
    expect(page1).toMatch(/STC:\s*VALVE MATERIALS/i);
    expect(page1).toMatch(/375\.000/);
    expect(page1).toMatch(/Charge/i);
    expect(page1).toMatch(/MISC EXP CHARGE/i);
    expect(page1).toMatch(/DELIVERY ORDER FEE/i);
    expect(page1).toMatch(/DOCUMENTATION CHARGE/i);
    expect(page1).toMatch(/Net Profit/i);
    expect(page1).toMatch(/Gross Profit/i);
    expect(page1).toMatch(/Sale Organization/i);
    expect(page1).toMatch(/Cost Organization/i);
    expect(page1).toMatch(/KingFisher Wings/i);
    expect(page1).not.toMatch(/FRESA DEMO|Powered by Fresa|Powered By : Fresa/i);
  }, 30_000);

  it('grows party cells and uses live charge lines when entity-bound', async () => {
    const blob = await generateAirShipmentProfitAndLossPdf(
      AIR_SHIPMENT_PROFIT_AND_LOSS_CODE,
      {
        companyName: 'Northwind Logistics',
        shipmentNumber: 'B/AI/26/9999',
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
          { description: 'AIR FREIGHT', amount: '100.00' },
          { description: 'HANDLING FEE', amount: '25.50' },
        ],
        carrier: 'QATAR AIRWAYS',
        entityBound: true,
      },
    );
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/B\/AI\/26\/9999/);
    expect(text).toMatch(/WITHOUT\s+CLIPPING/i);
    expect(text).toMatch(/EXTENDED SHIPPER/i);
    expect(text).toMatch(/AIR FREIGHT/i);
    expect(text).toMatch(/HANDLING FEE/i);
    expect(text).toMatch(/QATAR AIRWAYS/i);
    expect(text).not.toMatch(/MISC EXP CHARGE/i);
  }, 30_000);
});
