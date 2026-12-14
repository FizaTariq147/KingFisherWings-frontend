import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  CARGO_ARRIVAL_NOTICE_SEA_FORMAT2_CODE,
  generateCargoArrivalNoticeSeaFormat2Pdf,
  isCargoArrivalNoticeSeaFormat2Code,
} from './generateCargoArrivalNoticeSeaFormat2Pdf';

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

describe('generateCargoArrivalNoticeSeaFormat2Pdf', () => {
  it('recognises Format-2 only', () => {
    expect(isCargoArrivalNoticeSeaFormat2Code(CARGO_ARRIVAL_NOTICE_SEA_FORMAT2_CODE)).toBe(
      true,
    );
    expect(
      isCargoArrivalNoticeSeaFormat2Code('CARGO_ARRIVAL_NOTICE_SEA_FORMAT_1'),
    ).toBe(false);
    expect(
      isCargoArrivalNoticeSeaFormat2Code('CARGO_ARRIVAL_NOTICE_SEA_FORMAT_3'),
    ).toBe(false);
  });

  it('matches reference with Consignee|Shipper, charges, terms, no truncation', async () => {
    const blob = await generateCargoArrivalNoticeSeaFormat2Pdf(
      CARGO_ARRIVAL_NOTICE_SEA_FORMAT2_CODE,
      {
        companyName: 'Zoyan Logistics',
        companyAddress: 'QuickParcel hub - Dubai Logistics Free Zone',
        companyPhone: '+97155355286',
        companyEmail: 'ops@zoyan.example',
        companyWeb: 'www.zoyan.example',
        jobNumber: 'CEXP190150',
        invoiceDate: '29-JAN-19',
        mawbNo: 'MBLCOPY87667888',
        hblNo: 'PLMAAJEA00081',
        consigneeLines: [
          'AL NASER TRADING COMPANY LLC',
          '30 AL MAKTHOOM BUILDING NEAR MUBARAK CENTRE ROUND ABOUT',
          'AL NABHA SHARJAH UAE',
        ],
        shipperLines: [
          '4G LOGISTICS INDIA PVT LTD',
          '10 DBS CENTRE NUNGAMBAKKAM HIGH ROAD',
          'NUNGAMBAKKAM CHENNAI TAMIL NADU 600084 INDIA',
          'EMAIL: ram@example.com',
        ],
        pol: 'CHENNAI (EX MADRAS), INDIA',
        pod: 'JEBEL ALI, UNITED ARAB EMIRATES',
        placeOfDelivery: 'JEBEL ALI, UNITED ARAB EMIRATES',
        etd: '29-JAN-19',
        eta: '07-FEB-19',
        carrier: 'CMA CGM',
        vesselFlight: 'CMA CGM / 9887',
        freightTermsNote: 'PREPAID',
        loadType: 'FCL',
        containerNo: 'ABCU9877666',
        containerType: "20' DC",
        commodity:
          'VALVE MATERIALS FOR MACHINERY PARTS FREIGHT PREPAID ALL DESTINATION CHARGES ARE CONSIGNEE\'S ACCOUNT',
        pieces: '125',
        measurement: '24.00',
        netWeight: '17,000.00',
        grossWeight: '18,000.00',
        printedBy: 'ops@zoyan.example',
      },
    );
    expect(blob).toBeTruthy();
    expect(blob!.size).toBeGreaterThan(2000);

    const page1 = await pdfTextAll(blob!);
    expect(page1).toMatch(/CARGO ARRIVAL NOTICE/);
    expect(page1).toMatch(/Consignee/);
    expect(page1).toMatch(/AL NASER TRADING/);
    expect(page1).toMatch(/Shipper/);
    expect(page1).toMatch(/4G LOGISTICS/);
    expect(page1).toMatch(/NUNGAMBAKKAM/);
    expect(page1).toMatch(/Job No/);
    expect(page1).toMatch(/MBLCOPY87667888/);
    expect(page1).toMatch(/PLMAAJEA00081/);
    expect(page1).toMatch(/Line \/ Subline/);
    expect(page1).toMatch(/VALVE MATERIALS FOR MACHINERY/);
    expect(page1).toMatch(/CONSIGNEE.?S ACCOUNT/);
    expect(page1).toMatch(/OTHER CHARGES|PALLET|REWORK/);
    expect(page1).toMatch(/265\.50/);
    expect(page1).toMatch(/Terms & Conditions/);
    expect(page1).toMatch(/AMOUNT WILL BE ACCEPTED IN CASH ONLY/);
    expect(page1).toMatch(/PLEASE CHECK WITH US FOR THE READINESS/);
    expect(page1).toMatch(/KingFisher Wings/);
    expect(page1).not.toMatch(/Client\s*:|Notify1|Forwarder|No\. of Container|Powered by Fresa|POLESTAR|FRESA DEMO/i);
  }, 45_000);

  it('grows cells when entity-bound without demo leak', async () => {
    const blob = await generateCargoArrivalNoticeSeaFormat2Pdf(
      CARGO_ARRIVAL_NOTICE_SEA_FORMAT2_CODE,
      {
        companyName: 'Northwind Logistics',
        consigneeLines: [
          'GULF CONSIGNEE WITH EXTENDED NAME THAT MUST WRAP WITHOUT CLIPPING',
          'AL QUOZ INDUSTRIAL',
        ],
        shipperLines: [
          'EXTENDED SHIPPER PRIVATE LIMITED WITH LONG ADDRESS LINE FOR WRAPPING',
        ],
        jobNumber: 'JOB-FMT2-2002',
        mawbNo: 'MBL-LONG-8888',
        hblNo: 'HBL-LONG-9999',
        pol: 'CHENNAI',
        pod: 'JEBEL ALI',
        vesselFlight: 'VESSEL / 100',
        containerNo: 'MSCU1234567',
        containerType: '40HC',
        commodity: 'ASSORTED INDUSTRIAL PARTS WITH LONG DESCRIPTION FOR WRAPPING TEST',
        pieces: '12',
        grossWeight: '900.00',
        lines: [
          {
            description: 'OTHER CHARGES - HANDLING',
            qty: '1',
            amount: '100.00',
            taxAmount: '18.00',
          },
        ],
        entityBound: true,
      },
    );
    expect(blob).toBeTruthy();
    const page1 = await pdfTextAll(blob!);
    expect(page1).toMatch(/CARGO ARRIVAL NOTICE/);
    expect(page1).toMatch(/GULF CONSIGNEE WITH EXTENDED\s+NAME/);
    expect(page1).toMatch(/EXTENDED SHIPPER PRIVATE LIMITED/);
    expect(page1).toMatch(/ASSORTED INDUSTRIAL PARTS/);
    expect(page1).toMatch(/MSCU1234567/);
    expect(page1).not.toMatch(
      /4G LOGISTICS|AL NASER TRADING|ABCU9877666|MBLCOPY87667888|CEXP190150/i,
    );
  }, 45_000);
});
