import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  FG_DELIVERY_ORDER_FOR_TRUCKER_CODE,
  FG_DELIVERY_ORDER_FOR_TRUCKER_RPM_REF_937_CODE,
  generateFgDeliveryOrderForTruckerPdf,
  isFgDeliveryOrderForTruckerCode,
} from './generateFgDeliveryOrderForTruckerPdf';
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

describe('generateFgDeliveryOrderForTruckerPdf', () => {
  it('recognises For Trucker codes', () => {
    expect(isFgDeliveryOrderForTruckerCode(FG_DELIVERY_ORDER_FOR_TRUCKER_CODE)).toBe(true);
    expect(
      isFgDeliveryOrderForTruckerCode(FG_DELIVERY_ORDER_FOR_TRUCKER_RPM_REF_937_CODE),
    ).toBe(true);
    expect(isFgDeliveryOrderForTruckerCode('FG_DELIVERY_ORDER_AIR_USA')).toBe(false);
    expect(prefersDedicatedClientPdfOverPack(FG_DELIVERY_ORDER_FOR_TRUCKER_CODE)).toBe(
      true,
    );
  });

  it('generates TRUCKER WORK ORDER UI', async () => {
    const blob = await generateFgDeliveryOrderForTruckerPdf(
      FG_DELIVERY_ORDER_FOR_TRUCKER_CODE,
      {
        companyName: 'Zoyan Logistics',
        companyAddress: 'QuickParcel hub - Dubai',
        shipmentNumber: 'B/EXP/19/0254',
        carrier: 'CMA CGM',
        pol: 'CHENNAI (EX MADRAS), INDIA',
        vesselFlight: 'CMA CGM',
        containerType: "20' DC",
        shipperLines: ['4G LOGISTICS INDIA PVT LTD', '10 DBS CENTRE'],
        printedBy: 'ops@zoyan.example',
      },
    );
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/TRUCKER'?S WORK ORDER/);
    expect(text).toMatch(/Delivery Order No|DO Date/);
    expect(text).toMatch(/Shipping Line|From\/Original Port/);
    expect(text).toMatch(/Empty Pick Up|Loading Place|Drop Off/);
    expect(text).toMatch(/4G LOGISTICS/);
    expect(text).toMatch(/Live Load|D\.O Terms/);
    expect(text).toMatch(/METAL SEAL|BULLET SEAL/);
    expect(text).toMatch(/KingFisher Wings/);
    expect(text).not.toMatch(/Powered by Fresa|FRESA DEMO|ram@fresatechnologies/i);
  }, 45_000);

  it('grows without demo leak when entity-bound', async () => {
    const blob = await generateFgDeliveryOrderForTruckerPdf(
      FG_DELIVERY_ORDER_FOR_TRUCKER_CODE,
      {
        entityBound: true,
        companyName: 'Northwind Logistics',
        shipperLines: ['EXTENDED LOADING PLACE THAT MUST WRAP'],
        commodity: 'LIVE COMMODITY',
        remarks: 'LIVE REMARKS',
      },
    );
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/NORTHWIND|Northwind/i);
    expect(text).toMatch(/EXTENDED LOADING PLACE/);
    expect(text).toMatch(/LIVE COMMODITY|LIVE REMARKS/);
    expect(text).not.toMatch(/B\/EXP\/19\/0254|CHENNAI \(EX MADRAS\)|METAL SEAL/i);
  }, 45_000);
});
