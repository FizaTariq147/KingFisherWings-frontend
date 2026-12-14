import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  CARGO_ARRIVAL_NOTICE_SEA_FORMAT10_CODE,
  generateCargoArrivalNoticeSeaFormat10Pdf,
  isCargoArrivalNoticeSeaFormat10Code,
} from './generateCargoArrivalNoticeSeaFormat10Pdf';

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

describe('generateCargoArrivalNoticeSeaFormat10Pdf', () => {
  it('recognises Format-10 FCL Vietnam and rpm_ref_420 codes', () => {
    expect(isCargoArrivalNoticeSeaFormat10Code(CARGO_ARRIVAL_NOTICE_SEA_FORMAT10_CODE)).toBe(
      true,
    );
    expect(
      isCargoArrivalNoticeSeaFormat10Code('SEA_ARRIVAL_NOTICE_FCL_VIETNAM_RPM_REF_420'),
    ).toBe(true);
    expect(
      isCargoArrivalNoticeSeaFormat10Code('SEA_ARRIVAL_NOTICE_LCL_VIETNAM'),
    ).toBe(false);
    expect(
      isCargoArrivalNoticeSeaFormat10Code(
        'ARRIVAL_NOTICE_REPORT_FORMAT_9_CARGO_ARRIVAL_NOTICE_SEA_WITHOUT_CHARGES',
      ),
    ).toBe(false);
  });

  it('matches rpm_ref_420 with bilingual title, cargo + charges, no truncation', async () => {
    const blob = await generateCargoArrivalNoticeSeaFormat10Pdf(
      CARGO_ARRIVAL_NOTICE_SEA_FORMAT10_CODE,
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
          '10 DBS CENTRE NUNGAMBAKKAM HIGH ROAD NUNGAMBAKKAM CHENNAI TAMILNADU',
          '600084 INDIA',
        ],
        shipperLines: ['AL NASER TRADING COMPANY LLC'],
        pol: 'JEBEL ALI, UNITED ARAB EMIRATES',
        pod: 'CHENNAI (EX MADRAS), INDIA',
        vesselFlight: 'MSC MELINA / 987',
        eta: '25-JAN-2019',
        containerNo: 'TENU9876666',
        sealNo: 'SL988888',
        containerType: "20' DC",
        pieces: '100',
        measurement: '20.000',
        grossWeight: '18,000.000',
        commodity: 'AS PER BILL',
        printedBy: 'ops@zoyan.example',
      },
    );
    expect(blob).toBeTruthy();
    expect(blob!.size).toBeGreaterThan(2000);

    const page1 = await pdfTextAll(blob!);
    expect(page1).toMatch(/ARRIVAL NOTICE/);
    expect(page1).toMatch(/THÔNG BÁO HÀNG ĐẾN/);
    expect(page1).not.toMatch(/ARRIV\s+AL/);
    expect(page1).toMatch(/Kính gửi/);
    expect(page1).toMatch(/4G LOGISTICS/);
    expect(page1).toMatch(/Người liên hệ|Attn/);
    expect(page1).toMatch(/Import Department/);
    expect(page1).toMatch(/NGƯỜI GỬI|SHIPPER/);
    expect(page1).toMatch(/AL NASER TRADING COMPANY LLC/);
    expect(page1).toMatch(/CẢNG XẾP|POL/);
    expect(page1).toMatch(/JEBEL ALI/);
    expect(page1).toMatch(/TÊN TÀU|VESSEL/);
    expect(page1).toMatch(/MSC MELINA/);
    expect(page1).toMatch(/SỐ MBL|HBL/);
    expect(page1).toMatch(/MBLCOPY87666666/);
    expect(page1).toMatch(/PLJEAMAA00001/);
    expect(page1).toMatch(/CHI TIẾT CỤ THỂ|DETAIL CARGO/);
    expect(page1).not.toMatch(/DET\s+AIL/);
    expect(page1).toMatch(/CONT\/SEAL/);
    expect(page1).toMatch(/BILL'?S STATUS/);
    expect(page1).toMatch(/TENU9876666/);
    expect(page1).toMatch(/SL988888/);
    expect(page1).toMatch(/No\. of Container Details/);
    expect(page1).toMatch(/ALL CHARGES HAVE TO PAY BEFORE PICK UP/);
    expect(page1).toMatch(/TERMINAL HANDLING/);
    expect(page1).toMatch(/TOTAL/);
    expect(page1).toMatch(/KingFisher Wings/);
    expect(page1).not.toMatch(/Powered by Fresa|FRESA DEMO|Powered By : Fresa/i);
  }, 45_000);

  it('grows cells when entity-bound without demo leak', async () => {
    const blob = await generateCargoArrivalNoticeSeaFormat10Pdf(
      CARGO_ARRIVAL_NOTICE_SEA_FORMAT10_CODE,
      {
        companyName: 'Northwind Logistics',
        consigneeLines: [
          'NORTHWIND CLIENT WITH EXTENDED NAME THAT MUST WRAP WITHOUT CLIPPING',
          'INDUSTRIAL ESTATE PHASE TWO BLOCK C UNIT 14',
        ],
        shipperLines: [
          'EXTENDED SHIPPER PRIVATE LIMITED WITH LONG ADDRESS LINE FOR WRAPPING',
        ],
        jobNumber: 'JOB-LONG-1001',
        mawbNo: 'MBL-VERY-LONG-NUMBER-88888888',
        hblNo: 'HBL-VERY-LONG-NUMBER-99999999',
        pol: 'HO CHI MINH CITY, VIETNAM',
        pod: 'HAIPHONG, VIETNAM',
        vesselFlight: 'VESSEL LONG NAME / V999',
        eta: '14-DEC-2026',
        containerNo: 'MSCU1234567',
        sealNo: 'SEAL998877',
        containerType: '40HC',
        pieces: '12',
        measurement: '55.000',
        grossWeight: '9,000.000',
        commodity: 'ASSORTED INDUSTRIAL PARTS',
        lines: [
          {
            description: 'TERMINAL HANDLING CHARGES',
            qty: '1',
            amount: '100.00',
            taxAmount: '10.00',
          },
        ],
        entityBound: true,
      },
    );
    expect(blob).toBeTruthy();
    const page1 = await pdfTextAll(blob!);
    expect(page1).toMatch(/ARRIVAL NOTICE/);
    expect(page1).toMatch(/THÔNG BÁO HÀNG ĐẾN/);
    expect(page1).toMatch(/NORTHWIND CLIENT WITH EXTENDED\s+NAME/);
    expect(page1).toMatch(/EXTENDED SHIPPER PRIVATE LIMITED/);
    expect(page1).toMatch(/MBL-VERY-LONG-NUMBER-88888888/);
    expect(page1).toMatch(/HBL-VERY-LONG-NUMBER-99999999/);
    expect(page1).toMatch(/MSCU1234567/);
    expect(page1).toMatch(/TERMINAL HANDLING/);
    expect(page1).not.toMatch(
      /4G LOGISTICS|AL NASER TRADING|MBLCOPY87666666|PLJEAMAA00001|SL988888/i,
    );
  }, 45_000);
});
