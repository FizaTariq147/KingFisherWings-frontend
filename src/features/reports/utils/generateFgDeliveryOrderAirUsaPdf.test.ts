import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  FG_DELIVERY_ORDER_AIR_USA_CODE,
  FG_DELIVERY_ORDER_AIR_USA_RPM_REF_650_CODE,
  generateFgDeliveryOrderAirUsaPdf,
  isFgDeliveryOrderAirUsaCode,
} from './generateFgDeliveryOrderAirUsaPdf';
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

describe('generateFgDeliveryOrderAirUsaPdf', () => {
  it('recognises Air USA codes', () => {
    expect(isFgDeliveryOrderAirUsaCode(FG_DELIVERY_ORDER_AIR_USA_CODE)).toBe(true);
    expect(isFgDeliveryOrderAirUsaCode(FG_DELIVERY_ORDER_AIR_USA_RPM_REF_650_CODE)).toBe(
      true,
    );
    expect(isFgDeliveryOrderAirUsaCode('FG_DELIVERY_ORDER_AIR_FORMAT_1')).toBe(false);
    expect(prefersDedicatedClientPdfOverPack(FG_DELIVERY_ORDER_AIR_USA_CODE)).toBe(true);
  });

  it('generates single-page Air USA UI with cargo wrap', async () => {
    const blob = await generateFgDeliveryOrderAirUsaPdf(FG_DELIVERY_ORDER_AIR_USA_CODE, {
      companyName: 'Zoyan Logistics',
      companyAddress: 'QuickParcel hub - Dubai',
      marks: 'NIL MARKS',
      pieces: '125 PACKAGES',
      grossWeight: '18,000.000',
      commodity: 'STC: VALVE MATERIALS FOR MACHINERY PARTS',
      hawbNo: 'PLMAAJEA00081',
      mawbNo: 'MBLCOPY87667888',
      carrier: 'CMA CGM',
      printedBy: 'ops@zoyan.example',
    });
    expect(blob).toBeTruthy();
    const data = new Uint8Array(await blob!.arrayBuffer());
    const doc = await getDocument({ data, useSystemFonts: true }).promise;
    expect(doc.numPages).toBe(1);

    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/DELIVERY ORDER/);
    expect(text).toMatch(/Pick Up From|Deliver To/);
    expect(text).toMatch(/Description, Markings|No\. Pkgs/);
    expect(text).toMatch(/NIL MARKS/);
    expect(text).toMatch(/VALVE MATERIALS/);
    expect(text).toMatch(/PLEASE SCHEDULE APPOINTMENT/);
    expect(text).toMatch(/HAWB|MAWB|Airline/);
    expect(text).toMatch(/KingFisher Wings/);
    expect(text).not.toMatch(/Powered by Fresa|FRESA DEMO/i);
  }, 45_000);

  it('grows without demo leak when entity-bound', async () => {
    const blob = await generateFgDeliveryOrderAirUsaPdf(FG_DELIVERY_ORDER_AIR_USA_CODE, {
      entityBound: true,
      companyName: 'Northwind Logistics',
      commodity: 'LONG COMMODITY DESCRIPTION THAT MUST WRAP',
      marks: 'MARKS-LIVE',
      pieces: '12',
    });
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/NORTHWIND|Northwind/i);
    expect(text).toMatch(/LONG COMMODITY DESCRIPTION/);
    expect(text).toMatch(/MARKS-LIVE/);
    expect(text).not.toMatch(/MBLCOPY87667888|PLMAAJEA00081|NIL MARKS/i);
  }, 45_000);
});
