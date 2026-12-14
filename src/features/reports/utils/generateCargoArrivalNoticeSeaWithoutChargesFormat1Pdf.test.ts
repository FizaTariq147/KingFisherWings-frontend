import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  CARGO_ARRIVAL_NOTICE_SEA_WITHOUT_CHARGES_FORMAT1_CODE,
  generateCargoArrivalNoticeSeaWithoutChargesFormat1Pdf,
  isCargoArrivalNoticeSeaWithoutChargesFormat1Code,
} from './generateCargoArrivalNoticeSeaWithoutChargesFormat1Pdf';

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

describe('generateCargoArrivalNoticeSeaWithoutChargesFormat1Pdf', () => {
  it('recognises Without Charges Format-1 only', () => {
    expect(
      isCargoArrivalNoticeSeaWithoutChargesFormat1Code(
        CARGO_ARRIVAL_NOTICE_SEA_WITHOUT_CHARGES_FORMAT1_CODE,
      ),
    ).toBe(true);
    expect(
      isCargoArrivalNoticeSeaWithoutChargesFormat1Code(
        'CARGO_ARRIVAL_NOTICE_SEA_FORMAT_1',
      ),
    ).toBe(false);
    expect(
      isCargoArrivalNoticeSeaWithoutChargesFormat1Code(
        'ARRIVAL_NOTICE_REPORT_FORMAT_8_CARGO_ARRIVAL_NOTICE_SEA_WITHOUT_CHARGES',
      ),
    ).toBe(false);
  });

  it('matches reference with PP/CC, goods only, no charges table', async () => {
    const blob = await generateCargoArrivalNoticeSeaWithoutChargesFormat1Pdf(
      CARGO_ARRIVAL_NOTICE_SEA_WITHOUT_CHARGES_FORMAT1_CODE,
      {
        companyName: 'Zoyan Logistics',
        companyAddress: '473A - SAI SHAHI, 10TH STREET MUMBAI',
        companyWeb: 'www.zoyan.example',
        jobNumber: 'CBOMEXP230787',
        invoiceDate: '18-MAY-23',
        hblNo: 'BOMMAADXB0332',
        pol: 'CHENNAI (EX MADRAS)',
        pod: 'DUBAI',
        placeOfDelivery: 'DUBAI',
        etd: '18-MAY-23',
        eta: '31-MAY-23',
        pieces: '45',
        measurement: '400.00',
        printedBy: 'ops@zoyan.example',
      },
    );
    expect(blob).toBeTruthy();
    expect(blob!.size).toBeGreaterThan(1500);

    const page1 = await pdfTextAll(blob!);
    expect(page1).toMatch(/CARGO ARRIVAL NOTICE/);
    expect(page1).toMatch(/Shipper/);
    expect(page1).toMatch(/Consignee/);
    expect(page1).toMatch(/Notify1/);
    expect(page1).toMatch(/Job No/);
    expect(page1).toMatch(/CBOMEXP230787/);
    expect(page1).toMatch(/BOMMAADXB0332/);
    expect(page1).toMatch(/PP\s*\/\s*CC/);
    expect(page1).toMatch(/CHENNAI/);
    expect(page1).toMatch(/DUBAI/);
    expect(page1).toMatch(/No of Pkgs/);
    expect(page1).toMatch(/45/);
    expect(page1).toMatch(/400\.00/);
    expect(page1).toMatch(/500\.00/);
    expect(page1).toMatch(/Remarks/);
    expect(page1).toMatch(/Should you need our service to clear the cargoes/);
    expect(page1).toMatch(/Kindly contact our Imports Department/);
    expect(page1).toMatch(/KingFisher Wings/);
    expect(page1).not.toMatch(
      /TOTAL\s*:|Tax Total|TERMINAL HANDLING|Charge\s+Unit\s+Qty|Powered by Fresa|FRESA DEMO|Terms & Conditions/i,
    );
  }, 30_000);

  it('grows cells when entity-bound without inventing sample cargo', async () => {
    const blob = await generateCargoArrivalNoticeSeaWithoutChargesFormat1Pdf(
      CARGO_ARRIVAL_NOTICE_SEA_WITHOUT_CHARGES_FORMAT1_CODE,
      {
        companyName: 'Northwind Logistics',
        shipperLines: [
          'EXTENDED SHIPPER PRIVATE LIMITED WITH LONG ADDRESS LINE FOR WRAPPING',
        ],
        consigneeLines: ['GULF CONSIGNEE LLC'],
        notifyLines: ['NOTIFY PARTY WITH EXTENDED NAME THAT MUST WRAP'],
        jobNumber: 'JOB-WC1-1001',
        hblNo: 'HBL-WC1-9999',
        pol: 'CHENNAI (EX MADRAS), INDIA',
        pod: 'JEBEL ALI, UNITED ARAB EMIRATES',
        containerNo: 'MSCU1234567',
        containerType: '40HC',
        commodity: 'ASSORTED INDUSTRIAL PARTS WITH LONG DESCRIPTION FOR WRAPPING TEST',
        pieces: '12',
        measurement: '55.00',
        grossWeight: '900.00',
        entityBound: true,
      },
    );
    expect(blob).toBeTruthy();
    const page1 = await pdfTextAll(blob!);
    expect(page1).toMatch(/CARGO ARRIVAL NOTICE/);
    expect(page1).toMatch(/EXTENDED SHIPPER PRIVATE LIMITED/);
    expect(page1).toMatch(/GULF CONSIGNEE/);
    expect(page1).toMatch(/ASSORTED INDUSTRIAL\s+PARTS/);
    expect(page1).toMatch(/MSCU1234567/);
    expect(page1).not.toMatch(/CBOMEXP230787|BOMMAADXB0332|400\.00/);
    expect(page1).not.toMatch(/TOTAL\s*:|Tax Total|TERMINAL HANDLING/i);
  }, 30_000);
});
