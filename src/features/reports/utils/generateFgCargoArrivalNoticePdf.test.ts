import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  FG_CARGO_ARRIVAL_NOTICE_CODE,
  FG_CARGO_ARRIVAL_NOTICE_RPM_REF_233_CODE,
  generateFgCargoArrivalNoticePdf,
  isFgCargoArrivalNoticeCode,
} from './generateFgCargoArrivalNoticePdf';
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

describe('generateFgCargoArrivalNoticePdf', () => {
  it('recognises FG Cargo Arrival Notice and rpm_ref_233', () => {
    expect(isFgCargoArrivalNoticeCode(FG_CARGO_ARRIVAL_NOTICE_CODE)).toBe(true);
    expect(isFgCargoArrivalNoticeCode(FG_CARGO_ARRIVAL_NOTICE_RPM_REF_233_CODE)).toBe(
      true,
    );
    expect(isFgCargoArrivalNoticeCode('FG_CARGO_ARRIVAL_NOTICE_SEA')).toBe(false);
    expect(isFgCargoArrivalNoticeCode('CARGO_ARRIVAL_NOTICE_SEA_FORMAT_1')).toBe(false);
    expect(prefersDedicatedClientPdfOverPack(FG_CARGO_ARRIVAL_NOTICE_RPM_REF_233_CODE)).toBe(
      true,
    );
  });

  it('matches rpm_ref_233 layout with growing cells, no truncation', async () => {
    const blob = await generateFgCargoArrivalNoticePdf(
      FG_CARGO_ARRIVAL_NOTICE_RPM_REF_233_CODE,
      {
        companyName: 'Zoyan Logistics',
        companyAddress: 'QuickParcel hub - Dubai Logistics Free Zone',
        companyPhone: '+97155355286',
        companyEmail: 'ops@zoyan.example',
        companyWeb: 'www.zoyan.example',
        shipperLines: [
          '4G LOGISTICS INDIA PVT LTD',
          '10 DBS CENTRE NUNGAMBAKKAM HIGH ROAD',
        ],
        consigneeLines: [
          'AL NASER TRADING COMPANY LLC',
          '30 AL MAKTHOOM BUILDING NEAR MUBARAK',
        ],
        notifyLines: [
          'AL NASER TRADING COMPANY LLC',
          '30 AL MAKTHOOM BUILDING NEAR MUBARAK',
        ],
        mawbNo: 'MBLCOPY87667888',
        hblNo: 'PLMAAJEA00081',
        etd: '29-JAN-19',
        eta: '07-FEB-19',
        vesselFlight: 'EVERGREEN MARINE / 9887',
        pol: 'CHENNAI (EX MADRAS), INDIA',
        pod: 'JEBEL ALI, UNITED ARAB EMIRATES',
        containerNo: 'ABCU9877666',
        containerType: "20' DC",
        sealNo: 'SL345566',
        pieces: '125',
        grossWeight: '18,000.000',
        measurement: '24.000',
        commodity:
          "STC: VALVE MATERIALS FOR MACHINERY PARTS FREIGHT PREPAID ALL DESTINATION CHARGES ARE CONSIGNEE'S ACCOUNT",
        printedBy: 'ops@zoyan.example',
      },
    );
    expect(blob).toBeTruthy();
    expect(blob!.size).toBeGreaterThan(2000);

    const page1 = await pdfTextAll(blob!);
    expect(page1).toMatch(/ARRIVAL NOTICE/);
    expect(page1).toMatch(/Shipper/);
    expect(page1).toMatch(/4G LOGISTICS/);
    expect(page1).toMatch(/Consignee/);
    expect(page1).toMatch(/AL NASER TRADING/);
    expect(page1).toMatch(/Notify 1/);
    expect(page1).toMatch(/MBL No/);
    expect(page1).toMatch(/MBLCOPY87667888/);
    expect(page1).toMatch(/HBL No/);
    expect(page1).toMatch(/PLMAAJEA00081/);
    expect(page1).toMatch(/Container No/);
    expect(page1).toMatch(/Actual Seal/);
    expect(page1).toMatch(/Commodity Desc/);
    expect(page1).toMatch(/ABCU9877666/);
    expect(page1).toMatch(/SL345566/);
    expect(page1).toMatch(/VALVE MATERIALS/);
    expect(page1).toMatch(/CONSIGNEE'?S ACCOUNT/);
    expect(page1).toMatch(/Charge Description/);
    expect(page1).toMatch(/PALLET\s+REWORK|OTHER CHARGES/);
    expect(page1).toMatch(/Local Amount|Taxable Amount/);
    expect(page1).toMatch(/Remarks/);
    expect(page1).toMatch(/KingFisher Wings/);
    expect(page1).not.toMatch(/Powered by Fresa|FRESA DEMO|POLESTAR/i);
  }, 45_000);

  it('grows cells when entity-bound without demo leak', async () => {
    const blob = await generateFgCargoArrivalNoticePdf(FG_CARGO_ARRIVAL_NOTICE_CODE, {
      entityBound: true,
      companyName: 'Northwind Logistics',
      shipperLines: [
        'EXTENDED SHIPPER NAME THAT MUST WRAP WITHOUT CLIPPING ON THE LEFT COLUMN',
      ],
      consigneeLines: [
        'EXTENDED CONSIGNEE WITH LONG ADDRESS LINE FOR DYNAMIC CELL GROWTH',
      ],
      notifyLines: ['NOTIFY PARTY LONG NAME'],
      hblNo: 'HBL-LONG-99999',
      mawbNo: 'MBL-LONG-88888',
      containerNo: 'MSCU1234567',
      sealNo: 'SEAL998877',
      pieces: '12',
      commodity: 'LONG COMMODITY DESCRIPTION THAT MUST WRAP IN THE GOODS TABLE CELL',
      lines: [
        {
          description: 'HANDLING FEE WITH LONG CHARGE DESCRIPTION TEXT',
          qty: '1',
          amount: '100.00',
          taxAmount: '10.00',
        },
      ],
    });
    expect(blob).toBeTruthy();
    const page1 = await pdfTextAll(blob!);
    expect(page1).toMatch(/ARRIVAL NOTICE/);
    expect(page1).toMatch(/EXTENDED SHIPPER NAME/);
    expect(page1).toMatch(/EXTENDED CONSIGNEE/);
    expect(page1).toMatch(/LONG COMMODITY DESCRIPTION/);
    expect(page1).toMatch(/HANDLING FEE WITH LONG\s+CHARGE/);
    expect(page1).not.toMatch(/ABCU9877666|MBLCOPY87667888|PLMAAJEA00081|PALLET REWORK/i);
  }, 45_000);
});
