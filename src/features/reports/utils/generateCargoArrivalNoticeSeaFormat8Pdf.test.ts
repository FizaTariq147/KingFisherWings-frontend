import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  CARGO_ARRIVAL_NOTICE_SEA_FORMAT8_CODE,
  generateCargoArrivalNoticeSeaFormat8Pdf,
  isCargoArrivalNoticeSeaFormat8Code,
} from './generateCargoArrivalNoticeSeaFormat8Pdf';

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

describe('generateCargoArrivalNoticeSeaFormat8Pdf', () => {
  it('recognises Format-8 Without Charges code', () => {
    expect(isCargoArrivalNoticeSeaFormat8Code(CARGO_ARRIVAL_NOTICE_SEA_FORMAT8_CODE)).toBe(
      true,
    );
    expect(
      isCargoArrivalNoticeSeaFormat8Code(
        'ARRIVAL_NOTICE_REPORT_FORMAT_7_CARGO_ARRIVAL_NOTICE_SEA',
      ),
    ).toBe(false);
    expect(
      isCargoArrivalNoticeSeaFormat8Code(
        'ARRIVAL_NOTICE_REPORT_FORMAT_9_CARGO_ARRIVAL_NOTICE_SEA_WITHOUT_CHARGES',
      ),
    ).toBe(false);
  });

  it('matches reference without charges and without truncating parties', async () => {
    const blob = await generateCargoArrivalNoticeSeaFormat8Pdf(
      CARGO_ARRIVAL_NOTICE_SEA_FORMAT8_CODE,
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
        notifyLines: [
          '4G LOGISTICS INDIA PVT LTD',
          '10 DBS CENTRE NUNGAMBAKKAM HIGH ROAD',
          'NUNGAMBAKKAM CHENNAI TAMIL NADU 600084 INDIA',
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
        containerNo: 'TENU9876666',
        containerType: "20' DC",
        commodity: 'VALVE MATERIALS',
        pieces: '100',
        measurement: '20.00',
        grossWeight: '18,000.00',
        remarks: 'CHENNAI ARRIVAL 1X20',
        printedBy: 'ops@zoyan.example',
      },
    );
    expect(blob).toBeTruthy();
    expect(blob!.size).toBeGreaterThan(1000);

    const page1 = await pdfTextAll(blob!);
    expect(page1).toMatch(/CARGO ARRIVAL NOTICE/);
    expect(page1).toMatch(/Shipper/);
    expect(page1).toMatch(/AL NASER TRADING/);
    expect(page1).toMatch(/Consignee/);
    expect(page1).toMatch(/4G LOGISTICS/);
    expect(page1).toMatch(/Notify1/);
    expect(page1).toMatch(/NUNGAMBAKKAM/);
    expect(page1).toMatch(/Job No/);
    expect(page1).toMatch(/CSFI190012/);
    expect(page1).toMatch(/MBL No/);
    expect(page1).toMatch(/HBL No/);
    expect(page1).toMatch(/PP\s*\/\s*CC/);
    expect(page1).toMatch(/PREPAID/);
    expect(page1).toMatch(/Container/);
    expect(page1).toMatch(/TENU9876666/);
    expect(page1).toMatch(/STC:\s*VALVE MATERIALS/i);
    expect(page1).toMatch(/Remarks/);
    expect(page1).toMatch(/CHENNAI ARRIVAL/);
    expect(page1).toMatch(/clear the cargoes on your behalf/i);
    expect(page1).toMatch(/KingFisher Wings/);
    expect(page1).not.toMatch(
      /TERMINAL HANDLING|DELIVERY ORDER FEE|Taxable Amount|Currency Amount|Powered by Fresa|Powered By : Fresa/i,
    );
  }, 30_000);

  it('grows party cells when entity-bound', async () => {
    const blob = await generateCargoArrivalNoticeSeaFormat8Pdf(
      CARGO_ARRIVAL_NOTICE_SEA_FORMAT8_CODE,
      {
        companyName: 'Northwind Logistics',
        shipperLines: [
          'EXTENDED SHIPPER PRIVATE LIMITED WITH LONG ADDRESS LINE FOR WRAPPING',
          'WAREHOUSE COMPLEX NEAR HIGHWAY JUNCTION',
        ],
        consigneeLines: [
          'NORTHWIND CONSIGNEE WITH EXTENDED NAME THAT MUST WRAP WITHOUT CLIPPING',
          'INDUSTRIAL ESTATE PHASE TWO BLOCK C UNIT 14 MUMBAI',
        ],
        notifyLines: ['NOTIFY PARTY LLC', 'DOCKSIDE OFFICE'],
        hblNo: 'HBL-LONG-9999',
        mawbNo: 'MBL-LONG-8888',
        commodity: 'ASSORTED INDUSTRIAL PARTS',
        pieces: '12',
        containerNo: 'MSCU1234567',
        containerType: '40HC',
        grossWeight: '900.00',
        entityBound: true,
      },
    );
    expect(blob).toBeTruthy();
    const page1 = await pdfTextAll(blob!);
    expect(page1).toMatch(/CARGO ARRIVAL NOTICE/);
    expect(page1).toMatch(/EXTENDED SHIPPER PRIVATE LIMITED/);
    expect(page1).toMatch(/NORTHWIND CONSIGNEE WITH EXTENDED\s+NAME/);
    expect(page1).toMatch(/Notify1/);
    expect(page1).toMatch(/NOTIFY PARTY LLC/);
    expect(page1).toMatch(/HBL-LONG-9999/);
    expect(page1).not.toMatch(
      /4G LOGISTICS|AL NASER TRADING|VALVE MATERIALS|TERMINAL HANDLING|Rupee Ten Thousand/i,
    );
  }, 30_000);
});
