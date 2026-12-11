import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  DELIVERY_ORDER_AIR_JASPER_CODE,
  generateDeliveryOrderAirJasperPdf,
  isDeliveryOrderAirJasperCode,
} from './generateDeliveryOrderAirJasperPdf';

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
  return text.join('\n---\n');
}

describe('generateDeliveryOrderAirJasperPdf', () => {
  it('recognises Delivery Order Air Jasper code and aliases', () => {
    expect(isDeliveryOrderAirJasperCode(DELIVERY_ORDER_AIR_JASPER_CODE)).toBe(true);
    expect(isDeliveryOrderAirJasperCode('FG_DELIVERY_ORDER_AIR_RPM_REF_377')).toBe(true);
    expect(
      isDeliveryOrderAirJasperCode('DELIVERY_ORDER_AIR_JASPER_REPORT_20FORMAT'),
    ).toBe(true);
    expect(isDeliveryOrderAirJasperCode('CARGO_ARRIVAL_NOTICE_AIR_REPORT_FORMAT')).toBe(
      false,
    );
  });

  it('matches reference layout without truncating goods or parties', async () => {
    const blob = await generateDeliveryOrderAirJasperPdf(DELIVERY_ORDER_AIR_JASPER_CODE, {
      companyName: 'Zoyan Logistics',
      companyAddress: 'QuickParcel hub - Dubai Logistics Free Zone',
      companyPhone: '+97140000000',
      companyEmail: 'ops@zoyan.example',
      companyWeb: 'www.zoyan.example',
      invoiceNo: '1900003',
      invoiceDate: '19-FEB-19',
      billToName: 'BABU SECTOR PTLTD',
      igmNo: '9876777',
      carrier: 'EK',
      vesselFlight: 'EK / 176',
      eta: '19-FEB-19',
      grossWeight: '375.000',
      hawbNo: 'AWB91384768',
      mawbNo: 'MAWB98777777',
      pieces: '5',
      commodity:
        'VALVE MATERIALS FOR MACHINERY PARTS FREIGHT PREPAID ALL DESTINATION CHARGES ARE CONSIGNEE\'S ACCOUNT',
      remarks: 'VALVES',
      printedBy: 'ops@zoyan.example',
    });
    expect(blob).toBeTruthy();
    expect(blob!.size).toBeGreaterThan(1000);

    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/DELIVERY ORDER/);
    expect(text).toMatch(/DO NO/);
    expect(text).toMatch(/1900003/);
    expect(text).toMatch(/DELIVER TO MESSERS/);
    expect(text).toMatch(/BABU SECTOR/);
    expect(text).toMatch(/IGM NO/);
    expect(text).toMatch(/9876777/);
    expect(text).toMatch(/FLIGHT NAME/);
    expect(text).toMatch(/GROSS WEIGHT/);
    expect(text).toMatch(/375\.000/);
    expect(text).toMatch(/HAWB NO/);
    expect(text).toMatch(/AWB91384768/);
    expect(text).toMatch(/MAWB NO/);
    expect(text).toMatch(/MAWB98777777/);
    expect(text).toMatch(/NO OF PCS/);
    expect(text).toMatch(/5 PACKAGES/);
    expect(text).toMatch(/DESCRIPTION OF GOODS/);
    expect(text).toMatch(/VALVE MATERIALS FOR MACHINERY PARTS/);
    expect(text).toMatch(/CONSIGNEE'S ACCOUNT|CONSIGNEE.S ACCOUNT/);
    expect(text).toMatch(/REMARKS/);
    expect(text).toMatch(/VALVES/);
    expect(text).toMatch(/ORIGINAL/);
    expect(text).toMatch(/DUPLICATE/);
    expect(text).toMatch(/Import Manager/);
    expect(text).toMatch(/Receiver Signature/);
    expect(text).toMatch(/KingFisher Wings/);
    expect(text).not.toMatch(/Powered By : Fresa|Powered by Fresa/i);
    // two pages
    expect(text.split('\n---\n').length).toBe(2);
  }, 30_000);

  it('grows description cells when entity-bound with long goods text', async () => {
    const blob = await generateDeliveryOrderAirJasperPdf(DELIVERY_ORDER_AIR_JASPER_CODE, {
      companyName: 'Northwind Logistics',
      billToName: 'NORTHWIND CLIENT WITH EXTENDED NAME THAT MUST WRAP WITHOUT CLIPPING',
      hawbNo: 'HAWB-LONG-9999',
      mawbNo: 'MAWB-LONG-8888',
      commodity:
        'ASSORTED INDUSTRIAL PARTS AND ACCESSORIES INCLUDING VALVES GASKETS AND FITTINGS FOR PLANT MAINTENANCE FREIGHT PREPAID',
      pieces: '12',
      carrier: 'QATAR AIRWAYS',
      vesselFlight: 'QR / 512',
      entityBound: true,
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/DELIVERY ORDER/);
    expect(text).toMatch(/NORTHWIND CLIENT WITH EXTENDED NAME/);
    expect(text).toMatch(/HAWB-LONG-9999/);
    expect(text).toMatch(/MAWB-LONG-8888/);
    expect(text).toMatch(/ASSORTED INDUSTRIAL PARTS/);
    expect(text).toMatch(/PLANT MAINTENANCE/);
    expect(text).toMatch(/12 PACKAGES/);
    expect(text).not.toMatch(/BABU SECTOR|VALVE MATERIALS FOR MACHINERY/i);
  }, 30_000);
});
