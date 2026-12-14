import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  CARGO_ARRIVAL_NOTICE_SEA_WITHOUT_CHARGES_CODE,
  FG_CARGO_ARRIVAL_NOTICE_SEA_FORMAT3_RPM_REF_1322_CODE,
  generateCargoArrivalNoticeSeaWithoutChargesPdf,
  isCargoArrivalNoticeSeaWithoutChargesCode,
  isFgCargoArrivalNoticeSeaFormat3Rpm1322Code,
} from './generateCargoArrivalNoticeSeaWithoutChargesPdf';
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

describe('generateCargoArrivalNoticeSeaWithoutChargesPdf', () => {
  it('recognises base Without Charges and rpm_ref_1322', () => {
    expect(
      isCargoArrivalNoticeSeaWithoutChargesCode(CARGO_ARRIVAL_NOTICE_SEA_WITHOUT_CHARGES_CODE),
    ).toBe(true);
    expect(
      isCargoArrivalNoticeSeaWithoutChargesCode(
        'CARGO_ARRIVAL_NOTICE_SEA_WITHOUT_CHARGES_RPM_REF_251',
      ),
    ).toBe(true);
    expect(
      isFgCargoArrivalNoticeSeaFormat3Rpm1322Code(
        FG_CARGO_ARRIVAL_NOTICE_SEA_FORMAT3_RPM_REF_1322_CODE,
      ),
    ).toBe(true);
    expect(
      isCargoArrivalNoticeSeaWithoutChargesCode(
        FG_CARGO_ARRIVAL_NOTICE_SEA_FORMAT3_RPM_REF_1322_CODE,
      ),
    ).toBe(true);
    expect(
      prefersDedicatedClientPdfOverPack(FG_CARGO_ARRIVAL_NOTICE_SEA_FORMAT3_RPM_REF_1322_CODE),
    ).toBe(true);
    expect(
      isCargoArrivalNoticeSeaWithoutChargesCode(
        'CARGO_ARRIVAL_NOTICE_SEA_WITHOUT_CHARGES_FORMAT_1',
      ),
    ).toBe(false);
    expect(
      isCargoArrivalNoticeSeaWithoutChargesCode(
        'CARGO_ARRIVAL_NOTICE_SEA_WITHOUT_CHARGES_FORMAT1_RPM_REF_447',
      ),
    ).toBe(false);
    expect(
      isCargoArrivalNoticeSeaWithoutChargesCode(
        'ARRIVAL_NOTICE_REPORT_FORMAT_8_CARGO_ARRIVAL_NOTICE_SEA_WITHOUT_CHARGES',
      ),
    ).toBe(false);
  });

  it('rpm_ref_1322 stays without charges, Agent label, 6-col goods, dynamic wrap', async () => {
    const blob = await generateCargoArrivalNoticeSeaWithoutChargesPdf(
      FG_CARGO_ARRIVAL_NOTICE_SEA_FORMAT3_RPM_REF_1322_CODE,
      {
        companyName: 'Zoyan Logistics',
        companyAddress: 'QuickParcel hub - Dubai Logistics Free Zone',
        companyPhone: '+97155355286',
        companyEmail: 'ops@zoyan.example',
        companyWeb: 'www.zoyan.example',
        jobNumber: 'CBOMEXP230787',
        invoiceDate: '18-MAY-23',
        hblNo: 'BOMMAADXB0332',
        billToName: 'DUBAI LOGISTICS',
        billToAddress: '9 ABC BULIDING AL HUSSINE STREET DUBAI',
        pol: 'CHENNAI (EX MADRAS)',
        pod: 'DUBAI',
        etd: '18-MAY-23',
        eta: '31-MAY-23',
        pieces: '45',
        measurement: '400.000',
        commodity:
          'LONG GOODS DESCRIPTION THAT MUST WRAP WITHOUT CLIPPING ACROSS THE DYNAMIC CELL',
        printedBy: 'ops@zoyan.example',
      },
    );
    expect(blob).toBeTruthy();
    const page1 = await pdfTextAll(blob!);
    expect(page1).toMatch(/CARGO ARRIVAL NOTICE\s*\/\s*HBL NO\.\s*-\s*BOMMAADXB0332/i);
    expect(page1).toMatch(/Client/);
    expect(page1).toMatch(/Shipper/);
    expect(page1).toMatch(/Consignee/);
    expect(page1).toMatch(/Agent/);
    expect(page1).not.toMatch(/Notify1/);
    expect(page1).toMatch(/DUBAI LOGISTICS/);
    expect(page1).toMatch(/LONG GOODS DESCRIPTION/);
    expect(page1).toMatch(/DYNAMIC\s+CELL/);
    expect(page1).toMatch(/Terms & Conditions/);
    expect(page1).not.toMatch(/Total Amt|PALLET REWORK|TERMINAL HANDLING|Curr\. Amt/i);
    expect(page1).not.toMatch(/Net Weight|Volume Weight/);
    expect(page1).toMatch(/KingFisher Wings/);
  }, 45_000);

  it('matches rpm_ref_251 with HBL title, Client|Shipper, no charges', async () => {
    const blob = await generateCargoArrivalNoticeSeaWithoutChargesPdf(
      CARGO_ARRIVAL_NOTICE_SEA_WITHOUT_CHARGES_CODE,
      {
        companyName: 'Zoyan Logistics',
        companyAddress: '473A - SAI SHAHI, 10TH STREET MUMBAI',
        companyWeb: 'www.zoyan.example',
        jobNumber: 'CBOMEXP230787',
        invoiceDate: '18-MAY-23',
        hblNo: 'BOMMAADXB0332',
        billToName: 'DUBAI LOGISTICS',
        billToAddress: '9 ABC BULIDING AL HUSSINE STREET DUBAI',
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
    expect(page1).toMatch(/HBL No\.\s*-\s*BOMMAADXB0332/);
    expect(page1).toMatch(/Client/);
    expect(page1).toMatch(/DUBAI LOGISTICS/);
    expect(page1).toMatch(/Shipper/);
    expect(page1).toMatch(/Consignee/);
    expect(page1).toMatch(/Notify1/);
    expect(page1).toMatch(/Shipment No/);
    expect(page1).toMatch(/BOM\/EXP\/23\/05\/B\/0719/);
    expect(page1).toMatch(/CFS\/Destuffing Point/);
    expect(page1).toMatch(/Line \/ Subline/);
    expect(page1).toMatch(/Freight/);
    expect(page1).toMatch(/45/);
    expect(page1).toMatch(/400\.00/);
    expect(page1).toMatch(/500\.00/);
    expect(page1).toMatch(/Remarks/);
    expect(page1).toMatch(/Terms & Conditions/);
    expect(page1).toMatch(/Kindly contact our Imports Department/);
    expect(page1).toMatch(/KingFisher Wings/);
    expect(page1).not.toMatch(
      /TOTAL\s*:|Tax Total|TERMINAL HANDLING|PP\s*\/\s*CC|Powered by Fresa|FRESA DEMO/i,
    );
  }, 30_000);

  it('grows cells when entity-bound without demo leak', async () => {
    const blob = await generateCargoArrivalNoticeSeaWithoutChargesPdf(
      CARGO_ARRIVAL_NOTICE_SEA_WITHOUT_CHARGES_CODE,
      {
        companyName: 'Northwind Logistics',
        billToName: 'NORTHWIND CLIENT WITH EXTENDED NAME THAT MUST WRAP WITHOUT CLIPPING',
        billToAddress: 'INDUSTRIAL ESTATE PHASE TWO',
        shipperLines: [
          'EXTENDED SHIPPER PRIVATE LIMITED WITH LONG ADDRESS LINE FOR WRAPPING',
        ],
        consigneeLines: ['GULF CONSIGNEE LLC'],
        notifyLines: ['NOTIFY PARTY WITH EXTENDED NAME THAT MUST WRAP'],
        jobNumber: 'JOB-WC251-1001',
        hblNo: 'HBL-WC251-9999',
        mawbNo: 'MBL-WC251-8888',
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
    expect(page1).toMatch(/HBL No\.\s*-\s*HBL-WC251-9999/);
    expect(page1).toMatch(/NORTHWIND CLIENT WITH EXTENDED\s+NAME/);
    expect(page1).toMatch(/EXTENDED SHIPPER PRIVATE LIMITED/);
    expect(page1).toMatch(/ASSORTED INDUSTRIAL\s+PARTS/);
    expect(page1).toMatch(/MSCU1234567/);
    expect(page1).not.toMatch(/CBOMEXP230787|BOMMAADXB0332|DUBAI LOGISTICS|400\.00/);
  }, 30_000);
});
