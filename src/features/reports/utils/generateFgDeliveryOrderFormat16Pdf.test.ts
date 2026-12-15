import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  FG_DELIVERY_ORDER_FORMAT_16_CODE,
  FG_DELIVERY_ORDER_FORMAT16_RPM_REF_1306_CODE,
  generateFgDeliveryOrderFormat16Pdf,
  isFgDeliveryOrderFormat16Code,
} from './generateFgDeliveryOrderFormat16Pdf';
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

describe('generateFgDeliveryOrderFormat16Pdf', () => {
  it('recognises Format-16 without stealing REPORT/HOUSE variants', () => {
    expect(isFgDeliveryOrderFormat16Code(FG_DELIVERY_ORDER_FORMAT_16_CODE)).toBe(true);
    expect(
      isFgDeliveryOrderFormat16Code(FG_DELIVERY_ORDER_FORMAT16_RPM_REF_1306_CODE),
    ).toBe(true);
    expect(isFgDeliveryOrderFormat16Code('DELIVERY_ORDER_REPORT_FORMAT_16')).toBe(false);
    expect(isFgDeliveryOrderFormat16Code('DELIVERY_ORDER_FORMAT16_HOUSE_RPM_REF_1133')).toBe(
      false,
    );
    expect(prefersDedicatedClientPdfOverPack(FG_DELIVERY_ORDER_FORMAT_16_CODE)).toBe(true);
  });

  it('generates Delivery Note UI with dynamic fields', async () => {
    const blob = await generateFgDeliveryOrderFormat16Pdf(FG_DELIVERY_ORDER_FORMAT_16_CODE, {
      companyName: 'Zoyan Logistics',
      companyAddress: 'QuickParcel hub - Dubai',
      shipperLines: ['4G LOGISTICS INDIA PVT LTD', '10 DBS CENTRE'],
      shipmentNumber: 'B/EXP/19/0254',
      carrier: 'CMA CGM',
      vesselFlight: 'EVERGREEN MARINE / 9887',
      pol: 'CHENNAI (EX MADRAS), INDIA',
      mawbNo: 'MBLCOPY87667888',
      hawbNo: 'PLMAAJEA00081',
      eta: '07-FEB-19',
      printedBy: 'ops@zoyan.example',
    });
    expect(blob).toBeTruthy();
    const data = new Uint8Array(await blob!.arrayBuffer());
    const doc = await getDocument({ data, useSystemFonts: true }).promise;
    expect(doc.numPages).toBe(1);

    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/Delivery Note/);
    expect(text).toMatch(/CARRIER|VESSEL NAME|FLIGHT\/VOYAGE/);
    expect(text).toMatch(/B\/L or AWB|ARRIVAL DATE|HAWB/);
    expect(text).toMatch(/4G LOGISTICS/);
    expect(text).toMatch(/CMA CGM|EVERGREEN MARINE/);
    expect(text).toMatch(/FOR DELIVERY TO|Special Instruction|Remarks/);
    expect(text).toMatch(/BILL TO PARTY/);
    expect(text).toMatch(/IMPORTANT/);
    expect(text).toMatch(/KingFisher Wings/);
    expect(text).not.toMatch(/Powered by Fresa|FRESA DEMO|shanmugam@fresa/i);
  }, 45_000);

  it('grows without demo leak when entity-bound', async () => {
    const blob = await generateFgDeliveryOrderFormat16Pdf(FG_DELIVERY_ORDER_FORMAT_16_CODE, {
      entityBound: true,
      companyName: 'Northwind Logistics',
      shipperLines: ['EXTENDED RECIPIENT THAT MUST WRAP'],
      carrier: 'LIVE-CARRIER',
      hawbNo: 'HAWB-LIVE',
      remarks: 'LIVE REMARKS THAT MUST WRAP IN THE BOX',
    });
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/NORTHWIND|Northwind/i);
    expect(text).toMatch(/EXTENDED RECIPIENT/);
    expect(text).toMatch(/LIVE-CARRIER|HAWB-LIVE/);
    expect(text).toMatch(/LIVE REMARKS/);
    expect(text).not.toMatch(/MBLCOPY87667888|PLMAAJEA00081|B\/EXP\/19\/0254|FDA regulated/i);
  }, 45_000);
});
