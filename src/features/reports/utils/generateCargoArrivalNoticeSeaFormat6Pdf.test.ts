import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  CARGO_ARRIVAL_NOTICE_SEA_FORMAT6_CODE,
  generateCargoArrivalNoticeSeaFormat6Pdf,
  isCargoArrivalNoticeSeaFormat6Code,
} from './generateCargoArrivalNoticeSeaFormat6Pdf';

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

describe('generateCargoArrivalNoticeSeaFormat6Pdf', () => {
  it('recognises Format-6 SEA code', () => {
    expect(isCargoArrivalNoticeSeaFormat6Code(CARGO_ARRIVAL_NOTICE_SEA_FORMAT6_CODE)).toBe(
      true,
    );
    expect(
      isCargoArrivalNoticeSeaFormat6Code(
        'ARRIVAL_NOTICE_REPORT_FORMAT_5_CARGO_ARRIVAL_NOTICE_SEA',
      ),
    ).toBe(false);
    expect(isCargoArrivalNoticeSeaFormat6Code('CARGO_ARRIVAL_NOTICE_AIR_REPORT_FORMAT')).toBe(
      false,
    );
  });

  it('matches reference layout without truncating parties or charges', async () => {
    const blob = await generateCargoArrivalNoticeSeaFormat6Pdf(
      CARGO_ARRIVAL_NOTICE_SEA_FORMAT6_CODE,
      {
        companyName: 'Zoyan Logistics',
        companyAddress: 'QuickParcel hub - Dubai Logistics Free Zone',
        companyPhone: '+97155355286',
        companyEmail: 'ops@zoyan.example',
        companyWeb: 'www.zoyan.example',
        jobNumber: 'CSFI190012',
        invoiceDate: '25-JAN-19',
        mawbNo: 'MBLCOPY87666666',
        hblNo: 'PLJEAMAA00001',
        billToName: '4G LOGISTICS INDIA PVT LTD',
        billToAddress:
          '10 DBS CENTRE NUNGAMBAKKAM HIGH ROAD NUNGAMBAKKAM CHENNAI TAMIL NADU 600084 INDIA',
        billToEmail: 'ram@example.com',
        consigneeLines: [
          '4G LOGISTICS INDIA PVT LTD',
          '10 DBS CENTRE NUNGAMBAKKAM HIGH ROAD',
          'NUNGAMBAKKAM CHENNAI TAMIL NADU 600084 INDIA',
          'EMAIL: ram@example.com',
        ],
        shipperLines: [
          'AL NASER TRADING COMPANY LLC',
          '30 AL MAKTHOOM BUILDING NEAR MUBARAK CENTRE ROUND ABOUT',
          'AL NABHA SHARJAH UNITED ARAB EMIRATES',
        ],
        placeOfReceipt: 'DUBAI',
        pol: 'JEBEL ALI, UNITED ARAB EMIRATES',
        pod: 'CHENNAI (EX MADRAS), INDIA',
        placeOfDelivery: 'CHENNAI',
        etd: '16-JAN-19',
        eta: '25-JAN-19',
        carrier: 'CMA CGM',
        vesselFlight: 'MSC MELINA / 987',
        freightTermsNote: 'PREPAID',
        igmNo: '98778798',
        voyageNo: '1234 / 128',
        containerNo: 'TENU9876666',
        containerType: "20' DC",
        commodity: 'VALVE MATERIALS',
        pieces: '100',
        measurement: '20.00',
        grossWeight: '18,000.00',
        remarks: 'CHENNAI ARRIVAL 1X20',
        printedBy: 'ops@zoyan.example',
        lines: [
          {
            description: 'TERMINAL HANDLING CHARGES',
            amount: '5000.00',
            taxAmount: '900.00',
            qty: '1',
          },
          {
            description: 'DELIVERY ORDER FEE',
            amount: '3000.00',
            taxAmount: '540.00',
            qty: '1',
          },
          {
            description: 'ALL INCL',
            amount: '756.50',
            taxAmount: '136.17',
            qty: '1',
          },
        ],
      },
    );
    expect(blob).toBeTruthy();
    expect(blob!.size).toBeGreaterThan(1000);

    const page1 = await pdfTextAll(blob!);
    expect(page1).toMatch(/CARGO ARRIVAL NOTICE/);
    expect(page1).toMatch(/Consignee/);
    expect(page1).toMatch(/4G LOGISTICS/);
    expect(page1).toMatch(/NUNGAMBAKKAM/);
    expect(page1).toMatch(/Shipper/);
    expect(page1).toMatch(/AL NASER TRADING/);
    expect(page1).toMatch(/Job No/);
    expect(page1).toMatch(/CSFI190012/);
    expect(page1).toMatch(/MBL No/);
    expect(page1).toMatch(/MBLCOPY87666666/);
    expect(page1).toMatch(/HBL No/);
    expect(page1).toMatch(/PLJEAMAA00001/);
    expect(page1).toMatch(/Port of Loading/);
    expect(page1).toMatch(/JEBEL ALI/);
    expect(page1).toMatch(/Vessel\s*\/\s*Voyage/);
    expect(page1).toMatch(/MSC MELINA/);
    expect(page1).toMatch(/Container/);
    expect(page1).toMatch(/TENU9876666/);
    expect(page1).toMatch(/Goods Description/);
    expect(page1).toMatch(/STC:\s*VALVE MATERIALS/i);
    expect(page1).toMatch(/Charge/);
    expect(page1).toMatch(/TERMINAL HANDLING/);
    expect(page1).toMatch(/DELIVERY ORDER FEE/);
    expect(page1).toMatch(/TOTAL/);
    expect(page1).toMatch(/Remarks/);
    expect(page1).toMatch(/CHENNAI ARRIVAL/);
    expect(page1).toMatch(/Terms & Conditions/);
    expect(page1).toMatch(/KingFisher Wings/);
    expect(page1).not.toMatch(/Powered by Fresa|Powered By : Fresa/i);
  }, 30_000);

  it('grows party cells when entity-bound with long addresses', async () => {
    const blob = await generateCargoArrivalNoticeSeaFormat6Pdf(
      CARGO_ARRIVAL_NOTICE_SEA_FORMAT6_CODE,
      {
        companyName: 'Northwind Logistics',
        consigneeLines: [
          'NORTHWIND CONSIGNEE WITH EXTENDED NAME THAT MUST WRAP WITHOUT CLIPPING',
          'INDUSTRIAL ESTATE PHASE TWO BLOCK C UNIT 14 MUMBAI',
        ],
        shipperLines: [
          'EXTENDED SHIPPER PRIVATE LIMITED WITH LONG ADDRESS LINE FOR WRAPPING',
          'WAREHOUSE COMPLEX NEAR HIGHWAY JUNCTION',
        ],
        hblNo: 'HBL-LONG-9999',
        mawbNo: 'MBL-LONG-8888',
        commodity: 'ASSORTED INDUSTRIAL PARTS',
        pieces: '12',
        containerNo: 'MSCU1234567',
        containerType: '40HC',
        grossWeight: '900.00',
        lines: [{ description: 'HANDLING FEE', amount: '100.00', taxAmount: '18.00' }],
        entityBound: true,
      },
    );
    expect(blob).toBeTruthy();
    const page1 = await pdfTextAll(blob!);
    expect(page1).toMatch(/CARGO ARRIVAL NOTICE/);
    expect(page1).toMatch(/NORTHWIND CONSIGNEE WITH EXTENDED\s+NAME/);
    expect(page1).toMatch(/EXTENDED SHIPPER PRIVATE LIMITED/);
    expect(page1).toMatch(/HBL-LONG-9999/);
    expect(page1).toMatch(/STC:\s*ASSORTED INDUSTRIAL PARTS/i);
    expect(page1).toMatch(/HANDLING FEE/);
    expect(page1).not.toMatch(/4G LOGISTICS|AL NASER TRADING|VALVE MATERIALS|Rupee Ten Thousand/i);
  }, 30_000);
});
