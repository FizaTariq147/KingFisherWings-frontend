import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  CARGO_ARRIVAL_NOTICE_REPORT_FORMAT_1_CODE,
  generateCargoArrivalNoticeReportFormat1Pdf,
  isCargoArrivalNoticeReportFormat1Code,
} from './generateCargoArrivalNoticeReportFormat1Pdf';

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

describe('generateCargoArrivalNoticeReportFormat1Pdf', () => {
  it('recognises Format-1 report code only', () => {
    expect(
      isCargoArrivalNoticeReportFormat1Code(CARGO_ARRIVAL_NOTICE_REPORT_FORMAT_1_CODE),
    ).toBe(true);
    expect(isCargoArrivalNoticeReportFormat1Code('ARRIVAL_NOTICE_REPORT_FORMAT_1')).toBe(
      true,
    );
    expect(
      isCargoArrivalNoticeReportFormat1Code(
        'ARRIVAL_NOTICE_REPORT_FORMAT_1_CARGO_ARRIVAL_NOTICE_JASPER',
      ),
    ).toBe(false);
    expect(
      isCargoArrivalNoticeReportFormat1Code('CARGO_ARRIVAL_NOTICE_SEA_FORMAT_1'),
    ).toBe(false);
    expect(
      isCargoArrivalNoticeReportFormat1Code('ARRIVAL_NOTICE_REPORT_FORMAT_2'),
    ).toBe(false);
  });

  it('draws org header, badge, letter, parties, charges, colorful footer', async () => {
    const blob = await generateCargoArrivalNoticeReportFormat1Pdf(
      CARGO_ARRIVAL_NOTICE_REPORT_FORMAT_1_CODE,
      {
        companyName: 'Zoyan Logistics',
        companyAddress: '473A - SAI SHAHI, 10TH STREET MUMBAI',
        companyWeb: 'www.zoyan.example',
        shipperLines: [
          'AL NASER TRADING COMPANY LLC',
          '30 AL MAKTHOOM BUILDING NEAR MUBARAK CENTRE ROUND ABOUT',
        ],
        consigneeLines: ['4G LOGISTICS INDIA PVT LTD', '10 DBS CENTRE NUNGAMBAKKAM'],
        notifyLines: ['4G LOGISTICS INDIA PVT LTD'],
        hblNo: 'PLJEAMAA00001',
        mawbNo: 'MBLCOPY87666666',
        invoiceDate: '16-JAN-19',
        pol: 'JEBEL ALI, UNITED ARAB EMIRATES',
        pod: 'CHENNAI (EX MADRAS), INDIA',
        vesselFlight: 'MSC MELINA / 987',
        etd: '16-JAN-19',
        eta: '25-JAN-19',
        pieces: '100',
        measurement: '20.000',
        grossWeight: '18,000.00',
        containerNo: 'TENU9876666',
        containerType: "20' DC",
        commodity: 'VALVE MATERIALS',
        freightTermsNote: 'PREPAID',
        printedBy: 'ops@zoyan.example',
      },
    );
    expect(blob).toBeTruthy();
    expect(blob!.size).toBeGreaterThan(1500);

    const page1 = await pdfTextAll(blob!);
    expect(page1).toMatch(/ARRIVAL NOTICE/);
    expect(page1).toMatch(/FORMAT-1 JASPER/);
    expect(page1).toMatch(/ZOYAN LOGISTICS/);
    expect(page1).toMatch(/Dear Sir\/Madam/);
    expect(page1).toMatch(/Attention: Ocean Import/);
    expect(page1).toMatch(/SHIPPER/);
    expect(page1).toMatch(/AL NASER TRADING/);
    expect(page1).toMatch(/CONSIGNEE/);
    expect(page1).toMatch(/NOTIFY1/);
    expect(page1).toMatch(/MBL No/);
    expect(page1).toMatch(/HBL No/);
    expect(page1).toMatch(/PLJEAMAA00001/);
    expect(page1).toMatch(/Container No/);
    expect(page1).toMatch(/TENU9876666/);
    expect(page1).toMatch(/VALVE MATERIALS/);
    expect(page1).toMatch(/Charges/);
    expect(page1).toMatch(/TERMINAL HANDLING|DELIVERY ORDER/);
    expect(page1).toMatch(/Terms & Conditions/);
    expect(page1).toMatch(/Yours faithfully/);
    expect(page1).toMatch(/KingFisher Wings/);
    expect(page1).not.toMatch(/Powered by Fresa|FRESA DEMO/i);
  }, 30_000);

  it('grows cells when entity-bound without demo leak', async () => {
    const blob = await generateCargoArrivalNoticeReportFormat1Pdf(
      CARGO_ARRIVAL_NOTICE_REPORT_FORMAT_1_CODE,
      {
        companyName: 'Northwind Logistics',
        billToName: 'NORTHWIND CLIENT WITH EXTENDED NAME THAT MUST WRAP',
        billToAddress: 'INDUSTRIAL ESTATE PHASE TWO',
        shipperLines: [
          'EXTENDED SHIPPER PRIVATE LIMITED WITH LONG ADDRESS LINE FOR WRAPPING',
        ],
        consigneeLines: ['GULF CONSIGNEE LLC'],
        notifyLines: ['NOTIFY PARTY WITH EXTENDED NAME THAT MUST WRAP'],
        hblNo: 'HBL-FMT1-9999',
        mawbNo: 'MBL-FMT1-8888',
        pol: 'JEBEL ALI, UNITED ARAB EMIRATES',
        pod: 'CHENNAI (EX MADRAS), INDIA',
        containerNo: 'MSCU1234567',
        containerType: '40HC',
        commodity: 'ASSORTED INDUSTRIAL PARTS WITH LONG DESCRIPTION FOR WRAPPING TEST',
        pieces: '12',
        measurement: '55.00',
        grossWeight: '900.00',
        lines: [
          {
            description: 'TERMINAL HANDLING CHARGES',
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
    expect(page1).toMatch(/ARRIVAL NOTICE/);
    expect(page1).toMatch(/NORTHWIND/);
    expect(page1).toMatch(/EXTENDED SHIPPER PRIVATE LIMITED/);
    expect(page1).toMatch(/ASSORTED INDUSTRIAL\s+PARTS/);
    expect(page1).toMatch(/MSCU1234567/);
    expect(page1).toMatch(/TERMINAL HANDLING/);
    expect(page1).toMatch(/118\.00/);
    expect(page1).not.toMatch(/TENU9876666|PLJEAMAA00001|18,000\.00|VALVE MATERIALS/);
  }, 30_000);
});
