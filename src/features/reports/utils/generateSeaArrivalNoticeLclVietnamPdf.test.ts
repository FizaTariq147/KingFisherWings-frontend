import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  SEA_ARRIVAL_NOTICE_LCL_VIETNAM_CODE,
  generateSeaArrivalNoticeLclVietnamPdf,
  isSeaArrivalNoticeLclVietnamCode,
} from './generateSeaArrivalNoticeLclVietnamPdf';
import { prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';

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

describe('generateSeaArrivalNoticeLclVietnamPdf', () => {
  it('recognises LCL Vietnam codes and not FCL Format-10', () => {
    expect(isSeaArrivalNoticeLclVietnamCode(SEA_ARRIVAL_NOTICE_LCL_VIETNAM_CODE)).toBe(
      true,
    );
    expect(
      isSeaArrivalNoticeLclVietnamCode('SEA_ARRIVAL_NOTICE_LCL_VIETNAM_RPM_REF_422'),
    ).toBe(true);
    expect(
      isSeaArrivalNoticeLclVietnamCode(
        'ARRIVAL_NOTICE_REPORT_FORMAT_10_SEA_ARRIVAL_NOTICE_FCL_VIETNAM',
      ),
    ).toBe(false);
    expect(prefersDedicatedClientPdfOverPack(SEA_ARRIVAL_NOTICE_LCL_VIETNAM_CODE)).toBe(
      true,
    );
  });

  it('matches reference with bilingual title, LCL cargo headers, no truncation', async () => {
    const blob = await generateSeaArrivalNoticeLclVietnamPdf(
      SEA_ARRIVAL_NOTICE_LCL_VIETNAM_CODE,
      {
        companyName: 'Zoyan Logistics',
        companyAddress: 'QuickParcel hub - Dubai Logistics Free Zone',
        companyPhone: '+97155355286',
        companyEmail: 'ops@zoyan.example',
        companyWeb: 'www.zoyan.example',
        jobNumber: 'CBOMEXP230787',
        invoiceDate: '18-MAY-23',
        hblNo: 'BOMMAADXB0332',
        consigneeLines: ['IMPORT CLIENT CO LTD', 'HO CHI MINH CITY'],
        shipperLines: ['EXPORT SHIPPER VIETNAM'],
        pol: 'CHENNAI (EX MADRAS)',
        pod: 'DUBAI',
        vesselFlight: 'VESSEL / V01',
        eta: '31-MAY-2023',
        pieces: '45',
        measurement: '400.000',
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
    expect(page1).toMatch(/IMPORT CLIENT/);
    expect(page1).toMatch(/Người liên hệ|Attn/);
    expect(page1).toMatch(/Import Department|ops@zoyan/);
    expect(page1).toMatch(/NGƯỜI GỬI|SHIPPER/);
    expect(page1).toMatch(/EXPORT SHIPPER/);
    expect(page1).toMatch(/CẢNG XẾP|POL/);
    expect(page1).toMatch(/CHENNAI/);
    expect(page1).toMatch(/CẢNG DỠ|POD/);
    expect(page1).toMatch(/DUBAI/);
    expect(page1).toMatch(/TÊN TÀU|VESSEL/);
    expect(page1).toMatch(/SỐ MBL|HBL/);
    expect(page1).toMatch(/BOMMAADXB0332/);
    expect(page1).toMatch(/CHI TIẾT CỤ THỂ|DETAIL CARGO/);
    expect(page1).not.toMatch(/DET\s+AIL/);
    expect(page1).toMatch(/A PART OF CONT\/SEAL/);
    expect(page1).toMatch(/WAREHOUSE/);
    expect(page1).toMatch(/BILL'?S STATUS/);
    expect(page1).toMatch(/45/);
    expect(page1).toMatch(/400\.000/);
    expect(page1).toMatch(/AS PER BILL/);
    expect(page1).toMatch(/CREATED/);
    expect(page1).toMatch(/TOTAL/);
    expect(page1).not.toMatch(/No\. of Container Details/);
    expect(page1).not.toMatch(/ALL CHARGES HAVE TO PAY BEFORE PICK UP/);
    expect(page1).toMatch(/KingFisher Wings/);
    expect(page1).not.toMatch(/Powered by Fresa|FRESA DEMO|Powered By : Fresa/i);
  }, 45_000);

  it('grows cells when entity-bound without demo leak', async () => {
    const blob = await generateSeaArrivalNoticeLclVietnamPdf(
      SEA_ARRIVAL_NOTICE_LCL_VIETNAM_CODE,
      {
        entityBound: true,
        companyName: 'Northwind Logistics',
        consigneeLines: [
          'NORTHWIND CLIENT WITH EXTENDED NAME THAT MUST WRAP WITHOUT CLIPPING',
          'INDUSTRIAL ESTATE PHASE TWO BLOCK C UNIT 14',
        ],
        shipperLines: [
          'EXTENDED SHIPPER PRIVATE LIMITED WITH LONG ADDRESS LINE FOR WRAPPING',
        ],
        jobNumber: 'JOB-LCL-1001',
        hblNo: 'HBL-VERY-LONG-NUMBER-99999999',
        pol: 'HO CHI MINH CITY, VIETNAM',
        pod: 'HAIPHONG, VIETNAM',
        vesselFlight: 'VESSEL LONG NAME / V999',
        eta: '14-DEC-2026',
        pieces: '120',
        measurement: '55.500',
        grossWeight: '12,400.000',
        commodity: 'GENERAL CARGO LCL CONSOLIDATION',
        printedBy: 'northwind@example.com',
      },
    );
    expect(blob).toBeTruthy();
    const page1 = await pdfTextAll(blob!);
    expect(page1).toMatch(/NORTHWIND CLIENT WITH EXTENDED NAME/);
    expect(page1).toMatch(/EXTENDED SHIPPER PRIVATE LIMITED/);
    expect(page1).toMatch(/HO CHI MINH CITY/);
    expect(page1).toMatch(/GENERAL CARGO\s+LCL\s+CONSOLIDATION/);
    expect(page1).not.toMatch(/CBOMEXP230787|BOMMAADXB0332|Import Department/);
    expect(page1).not.toMatch(/AS PER BILL/);
  }, 45_000);
});
