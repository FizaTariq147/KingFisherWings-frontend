import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  FG_DELIVERY_ORDER_AIR_FORMAT_1_CODE,
  FG_DELIVERY_ORDER_AIR_FORMAT1_RPM_REF_1179_CODE,
  generateFgDeliveryOrderAirFormat1Pdf,
  isFgDeliveryOrderAirFormat1Code,
} from './generateFgDeliveryOrderAirFormat1Pdf';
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

describe('generateFgDeliveryOrderAirFormat1Pdf', () => {
  it('recognises Air Format-1 and rpm_ref_1179 only', () => {
    expect(isFgDeliveryOrderAirFormat1Code(FG_DELIVERY_ORDER_AIR_FORMAT_1_CODE)).toBe(true);
    expect(
      isFgDeliveryOrderAirFormat1Code(FG_DELIVERY_ORDER_AIR_FORMAT1_RPM_REF_1179_CODE),
    ).toBe(true);
    expect(isFgDeliveryOrderAirFormat1Code('FG_DELIVERY_ORDER_AIR_FORMAT_2')).toBe(false);
    expect(isFgDeliveryOrderAirFormat1Code('DELIVERY_ORDER_AIR_JASPER_REPORT_FORMAT')).toBe(
      false,
    );
    expect(prefersDedicatedClientPdfOverPack(FG_DELIVERY_ORDER_AIR_FORMAT_1_CODE)).toBe(true);
  });

  it('generates Air Format-1 UI with wrapping cargo', async () => {
    const blob = await generateFgDeliveryOrderAirFormat1Pdf(
      FG_DELIVERY_ORDER_AIR_FORMAT_1_CODE,
      {
        companyName: 'Zoyan Logistics',
        companyAddress: 'QuickParcel hub - Dubai Logistics Free Zone',
        companyPhone: '+97155355286',
        companyEmail: 'ops@zoyan.example',
        shipperLines: ['4G LOGISTICS INDIA PVT LTD'],
        hblNo: 'PLMAAJEA00081',
        mawbNo: 'MBLCOPY87667888',
        vesselFlight: 'EVERGREEN MARINE / 9887',
        pod: 'JEBEL ALI, UNITED ARAB EMIRATES',
        remarks: 'PREPAID',
        marks: 'NIL MARKS',
        pieces: '125 PACKAGES',
        grossWeight: '18,000.000',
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
    expect(text).toMatch(/D\/O No/);
    expect(text).toMatch(/MBL|HBL/);
    expect(text).toMatch(/MARKS & NOS|DESCRIPTION OF GOODS|WT\/MEAS/);
    expect(text).toMatch(/NIL MARKS/);
    expect(text).toMatch(/VALVE MATERIALS/);
    expect(text).toMatch(/CONSIGNEE'?S\s+ACCOUNT/);
    expect(text).toMatch(/Please release above/);
    expect(text).toMatch(/4G LOGISTICS/);
    expect(text).toMatch(/Thanking you|As Agent/);
    expect(text).toMatch(/KingFisher Wings/);
    expect(text).not.toMatch(/Powered by Fresa|FRESA DEMO|shanmugam@fresa/i);
  }, 45_000);

  it('grows cells when entity-bound without demo leak', async () => {
    const blob = await generateFgDeliveryOrderAirFormat1Pdf(
      FG_DELIVERY_ORDER_AIR_FORMAT_1_CODE,
      {
        entityBound: true,
        companyName: 'Northwind Logistics',
        shipperLines: ['EXTENDED RELEASE PARTY THAT MUST WRAP'],
        commodity: 'LONG COMMODITY DESCRIPTION THAT MUST WRAP IN THE CARGO TABLE',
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
    expect(text).not.toMatch(/MBLCOPY87667888|PLMAAJEA00081|NIL MARKS/i);
  }, 45_000);
});
