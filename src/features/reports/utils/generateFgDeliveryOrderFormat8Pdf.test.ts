import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  FG_DELIVERY_ORDER_FORMAT_8_CODE,
  FG_DELIVERY_ORDER_FORMAT8_RPM_REF_777_CODE,
  generateFgDeliveryOrderFormat8Pdf,
  isFgDeliveryOrderFormat8Code,
} from './generateFgDeliveryOrderFormat8Pdf';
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

describe('generateFgDeliveryOrderFormat8Pdf', () => {
  it('recognises Format-8 codes without stealing REPORT_FORMAT_8', () => {
    expect(isFgDeliveryOrderFormat8Code(FG_DELIVERY_ORDER_FORMAT_8_CODE)).toBe(true);
    expect(isFgDeliveryOrderFormat8Code(FG_DELIVERY_ORDER_FORMAT8_RPM_REF_777_CODE)).toBe(
      true,
    );
    expect(isFgDeliveryOrderFormat8Code('DELIVERY_ORDER_REPORT_FORMAT_8')).toBe(false);
    expect(isFgDeliveryOrderFormat8Code('FG_DELIVERY_ORDER_SEA_FORMAT_8')).toBe(false);
    expect(prefersDedicatedClientPdfOverPack(FG_DELIVERY_ORDER_FORMAT_8_CODE)).toBe(true);
  });

  it('generates GATE PASS UI with wrapping description', async () => {
    const blob = await generateFgDeliveryOrderFormat8Pdf(FG_DELIVERY_ORDER_FORMAT_8_CODE, {
      companyName: 'Zoyan Logistics',
      companyAddress: 'QuickParcel hub - Dubai',
      carrier: 'CMA CGM',
      vesselFlight: 'CMA CGM',
      pol: 'CHENNAI (EX MADRAS),',
      pod: 'JEBEL ALI,',
      mawbNo: 'MBLCOPY87667888',
      hblNo: 'PLMAAJEA00081',
      marks: 'NIL MARKS',
      pieces: '125 PACKAGES',
      containerNo: 'ABCU9877666',
      containerType: "20' DC",
      sealNo: 'SL345566',
      commodity:
        "STC: VALVE MATERIALS FOR MACHINERY PARTS FREIGHT PREPAID ALL DESTINATION CHARGES ARE CONSIGNEE'S ACCOUNT",
      printedBy: 'ops@zoyan.example',
    });
    expect(blob).toBeTruthy();
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/DELIVERY ORDER \/ GATE PASS/);
    expect(text).toMatch(/Please Deliver To|DO No/);
    expect(text).toMatch(/Marks & Numbers|Descripiton of Goods/);
    expect(text).toMatch(/NIL MARKS/);
    expect(text).toMatch(/VALVE MATERIALS/);
    expect(text).toMatch(/CONSIGNEE'?S\s+ACCOUNT/);
    expect(text).toMatch(/Container No|Seal No/);
    expect(text).toMatch(/As Agents Only/);
    expect(text).toMatch(/KingFisher Wings/);
    expect(text).not.toMatch(/Powered by Fresa|FRESA DEMO/i);
  }, 45_000);

  it('grows without demo leak when entity-bound', async () => {
    const blob = await generateFgDeliveryOrderFormat8Pdf(FG_DELIVERY_ORDER_FORMAT_8_CODE, {
      entityBound: true,
      companyName: 'Northwind Logistics',
      commodity: 'LONG COMMODITY DESCRIPTION THAT MUST WRAP',
      marks: 'MARKS-LIVE',
      containerNo: 'MSCU1234567',
      sealNo: 'SEAL999',
    });
    const text = await pdfTextAll(blob!);
    expect(text).toMatch(/NORTHWIND|Northwind/i);
    expect(text).toMatch(/LONG COMMODITY DESCRIPTION/);
    expect(text).toMatch(/MARKS-LIVE|MSCU1234567|SEAL999/);
    expect(text).not.toMatch(/MBLCOPY87667888|PLMAAJEA00081|NIL MARKS|ABCU9877666/i);
  }, 45_000);
});
