import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  FG_DELIVERY_ORDER_AIR_FORMAT_2_CODE,
  FG_DELIVERY_ORDER_AIR_FORMAT2_RPM_REF_1471_CODE,
  generateFgDeliveryOrderAirFormat2Pdf,
  isFgDeliveryOrderAirFormat2Code,
} from './generateFgDeliveryOrderAirFormat2Pdf';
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

describe('generateFgDeliveryOrderAirFormat2Pdf', () => {
  it('recognises Air Format-2 and rpm_ref_1471 only', () => {
    expect(isFgDeliveryOrderAirFormat2Code(FG_DELIVERY_ORDER_AIR_FORMAT_2_CODE)).toBe(true);
    expect(
      isFgDeliveryOrderAirFormat2Code(FG_DELIVERY_ORDER_AIR_FORMAT2_RPM_REF_1471_CODE),
    ).toBe(true);
    expect(isFgDeliveryOrderAirFormat2Code('FG_DELIVERY_ORDER_AIR_FORMAT_1')).toBe(false);
    expect(isFgDeliveryOrderAirFormat2Code('DELIVERY_ORDER_AIR_JASPER_REPORT_FORMAT')).toBe(
      false,
    );
    expect(prefersDedicatedClientPdfOverPack(FG_DELIVERY_ORDER_AIR_FORMAT_2_CODE)).toBe(true);
  });

  it('generates Air Format-2 UI with stacked goods wrap', async () => {
    const blob = await generateFgDeliveryOrderAirFormat2Pdf(
      FG_DELIVERY_ORDER_AIR_FORMAT_2_CODE,
      {
        companyName: 'Zoyan Logistics',
        companyAddress: 'QuickParcel hub - Dubai Logistics Free Zone',
        companyPhone: '+97155355286',
        companyEmail: 'ops@zoyan.example',
        hblNo: 'PLMAAJEA00081',
        mawbNo: 'MBLCOPY87667888',
        vesselFlight: 'EVERGREEN MARINE / 9887',
        pod: 'JEBEL ALI, UNITED ARAB EMIRATES',
        marks: 'NIL MARKS',
        pieces: '125 PACKAGES',
        measurement: '24.000',
        commodity:
          "STC: VALVE MATERIALS FOR MACHINERY PARTS FREIGHT PREPAID ALL DESTINATION CHARGES ARE CONSIGNEE'S ACCOUNT",
        printedBy: 'ops@zoyan.example',
      },
    );
    expect(blob).toBeTruthy();
    expect(blob!.size).toBeGreaterThan(2000);

    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/DELIVERY ORDER/);
    expect(text).toMatch(/TO THE MANAGER/);
    expect(text).toMatch(/RELEASE VALIDITY/);
    expect(text).toMatch(/DESCRIPTION OF GOODS/);
    expect(text).toMatch(/Marks & Nos|No of Packages|Chargeable Unit/);
    expect(text).toMatch(/NIL MARKS/);
    expect(text).toMatch(/VALVE MATERIALS/);
    expect(text).toMatch(/CONSIGNEE'?S\s+ACCOUNT/);
    expect(text).toMatch(/PLEASE RELEASE ABOVE/);
    expect(text).toMatch(/THANKING YOU|AS AGENT/);
    expect(text).toMatch(/KingFisher Wings/);
    expect(text).not.toMatch(/Powered by Fresa|FRESA DEMO|shanmugam@fresa/i);
  }, 45_000);

  it('grows cells when entity-bound without demo leak', async () => {
    const blob = await generateFgDeliveryOrderAirFormat2Pdf(
      FG_DELIVERY_ORDER_AIR_FORMAT_2_CODE,
      {
        entityBound: true,
        companyName: 'Northwind Logistics',
        shipperLines: ['EXTENDED RELEASE PARTY THAT MUST WRAP'],
        commodity: 'LONG COMMODITY DESCRIPTION THAT MUST WRAP WITHOUT CLIPPING',
        pieces: '12 PACKAGES',
        marks: 'MARKS-LIVE',
      },
    );
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/DELIVERY ORDER/);
    expect(text).toMatch(/NORTHWIND|Northwind/i);
    expect(text).toMatch(/EXTENDED RELEASE PARTY/);
    expect(text).toMatch(/LONG COMMODITY DESCRIPTION/);
    expect(text).toMatch(/MARKS-LIVE/);
    expect(text).not.toMatch(/MBLCOPY87667888|PLMAAJEA00081|NIL MARKS|24\.000/i);
  }, 45_000);
});
