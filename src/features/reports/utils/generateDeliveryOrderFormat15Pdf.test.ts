import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  DELIVERY_ORDER_FORMAT_15_CODE,
  generateDeliveryOrderFormat15Pdf,
  isDeliveryOrderFormat15Code,
} from './generateDeliveryOrderFormat15Pdf';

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

describe('generateDeliveryOrderFormat15Pdf', () => {
  it('recognises Format-15 code and aliases', () => {
    expect(isDeliveryOrderFormat15Code(DELIVERY_ORDER_FORMAT_15_CODE)).toBe(true);
    expect(isDeliveryOrderFormat15Code('FG_DELIVERY_ORDER_FORMAT15_RPM_REF_1089')).toBe(
      true,
    );
    expect(isDeliveryOrderFormat15Code('FG_DELIVERY_ORDER_FORMAT_15')).toBe(true);
    expect(isDeliveryOrderFormat15Code('DELIVERY_ORDER_AIR_JASPER_REPORT_FORMAT')).toBe(
      false,
    );
  });

  it('matches reference layout without truncating cargo description', async () => {
    const blob = await generateDeliveryOrderFormat15Pdf(DELIVERY_ORDER_FORMAT_15_CODE, {
      companyName: 'Zoyan Logistics',
      companyAddress: 'QuickParcel hub - Dubai Logistics Free Zone',
      companyPhone: '+97140000000',
      companyEmail: 'ops@zoyan.example',
      companyWeb: 'www.zoyan.example',
      billToName: 'AL NASER TRADING COMPANY LLC',
      vesselFlight: 'EVERGREEN MARINE / 9887',
      pol: 'CHENNAI (EX MADRAS), INDIA',
      eta: '07-FEB-19',
      mawbNo: 'MBLCOPY87667888',
      hblNo: 'PLMAAJEA00081',
      pieces: '125',
      containerNo: "ABCU9877666 / 20' DC",
      marks: 'NIL MARKS',
      commodity:
        'VALVE MATERIALS FOR MACHINERY PARTS FREIGHT PREPAID ALL DESTINATION CHARGES ARE CONSIGNEE\'S ACCOUNT',
      grossWeight: '18000',
      measurement: '24',
      printedBy: 'ops@zoyan.example',
    });
    expect(blob).toBeTruthy();
    expect(blob!.size).toBeGreaterThan(1000);

    const page1 = await pdfTextAll(blob!);
    expect(page1).toMatch(/DELIVERY ORDER/);
    expect(page1).toMatch(/TO\s*:/);
    expect(page1).toMatch(/AL NASER TRADING/);
    expect(page1).toMatch(/authorized to release/i);
    expect(page1).toMatch(/VESSEL DETAILS/);
    expect(page1).toMatch(/EVERGREEN MARINE/);
    expect(page1).toMatch(/VOY/);
    expect(page1).toMatch(/9887/);
    expect(page1).toMatch(/POL/);
    expect(page1).toMatch(/CHENNAI/);
    expect(page1).toMatch(/MBL No/);
    expect(page1).toMatch(/MBLCOPY87667888/);
    expect(page1).toMatch(/HBL/);
    expect(page1).toMatch(/PLMAAJEA00081/);
    expect(page1).toMatch(/STATUS/);
    expect(page1).toMatch(/Marks & Numbers/);
    expect(page1).toMatch(/Packages/);
    expect(page1).toMatch(/Cargo Description/);
    expect(page1).toMatch(/ABCU9877666/);
    expect(page1).toMatch(/NIL MARKS/);
    expect(page1).toMatch(/125 PACKAGES/);
    expect(page1).toMatch(/VALVE MATERIALS FOR MACHINERY PARTS/);
    expect(page1).toMatch(/CONSIGNEE['’]?S\s+ACCOUNT/i);
    expect(page1).toMatch(/Gross weight:\s*18000/);
    expect(page1).toMatch(/CBM24/);
    expect(page1).toMatch(/NOTE\s*:/);
    expect(page1).toMatch(/RELEASED TO/);
    expect(page1).toMatch(/AUTHORISED SIGNATORY/);
    expect(page1).toMatch(/KingFisher Wings/);
    expect(page1).not.toMatch(/Powered By : Fresa|Powered by Fresa/i);
  }, 30_000);

  it('grows cargo cells when entity-bound with long description', async () => {
    const blob = await generateDeliveryOrderFormat15Pdf(DELIVERY_ORDER_FORMAT_15_CODE, {
      companyName: 'Northwind Logistics',
      billToName: 'NORTHWIND CLIENT WITH EXTENDED NAME THAT MUST WRAP WITHOUT CLIPPING',
      vesselFlight: 'MSC OSCAR / 1234',
      hblNo: 'HBL-LONG-9999',
      mawbNo: 'MBL-LONG-8888',
      pieces: '12',
      containerNo: 'MSCU1234567 / 40HC',
      marks: 'AS ADDRESSED',
      commodity:
        'ASSORTED INDUSTRIAL PARTS AND ACCESSORIES INCLUDING VALVES GASKETS AND FITTINGS FOR PLANT MAINTENANCE FREIGHT PREPAID',
      grossWeight: '900',
      measurement: '9.5',
      entityBound: true,
    });
    expect(blob).toBeTruthy();
    const page1 = await pdfTextAll(blob!);
    expect(page1).toMatch(/DELIVERY ORDER/);
    expect(page1).toMatch(/NORTHWIND CLIENT WITH EXTENDED NAME/);
    expect(page1).toMatch(/MSC OSCAR/);
    expect(page1).toMatch(/HBL-LONG-9999/);
    expect(page1).toMatch(/MBL-LONG-8888/);
    expect(page1).toMatch(/ASSORTED INDUSTRIAL PARTS/);
    expect(page1).toMatch(/PLANT\s+MAINTENANCE/);
    expect(page1).toMatch(/12 PACKAGES/);
    expect(page1).toMatch(/MSCU1234567/);
    expect(page1).not.toMatch(/AL NASER TRADING|EVERGREEN MARINE|VALVE MATERIALS FOR MACHINERY/i);
  }, 30_000);
});
