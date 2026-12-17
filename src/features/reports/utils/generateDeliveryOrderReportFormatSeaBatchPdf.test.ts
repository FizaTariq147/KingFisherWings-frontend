import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';
import {
  DO_SEA_BATCH_CODES,
  generateDeliveryOrderReportFormatSeaBatchPdf,
  isDeliveryOrderReportFormatSeaBatchCode,
  resolveDoSeaBatchProfile,
} from './generateDeliveryOrderReportFormatSeaBatchPdf';

async function pdfTextAll(blob: Blob): Promise<string> {
  const data = new Uint8Array(await blob.arrayBuffer());
  const doc = await getDocument({ data, useSystemFonts: true }).promise;
  const text: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    text.push(content.items.map((item) => ('str' in item ? String(item.str) : '')).join(' '));
  }
  return text.join(' ');
}

function compact(s: string): string {
  return s.replace(/\s+/g, '');
}

describe('generateDeliveryOrderReportFormatSeaBatchPdf', () => {
  it('recognises formats 3 / 8 / 9 / 10 / 13 / 14 and prefers dedicated client PDF', () => {
    for (const code of DO_SEA_BATCH_CODES) {
      expect(isDeliveryOrderReportFormatSeaBatchCode(code)).toBe(true);
      expect(prefersDedicatedClientPdfOverPack(code)).toBe(true);
      expect(resolveDoSeaBatchProfile(code)?.title).toMatch(/DELIVERY ORDER/i);
    }
    expect(isDeliveryOrderReportFormatSeaBatchCode('DELIVERY_ORDER_REPORT_FORMAT_1')).toBe(false);
    expect(isDeliveryOrderReportFormatSeaBatchCode('DELIVERY_ORDER_REPORT_FORMAT_17')).toBe(false);
    expect(isDeliveryOrderReportFormatSeaBatchCode('FG_DELIVERY_ORDER_FORMAT_8')).toBe(false);
    expect(isDeliveryOrderReportFormatSeaBatchCode('FG_DELIVERY_ORDER_SEA_FORMAT_3')).toBe(false);
  });

  it('each format has a unique title and badge', () => {
    const titles = new Set<string>();
    const badges = new Set<string>();
    for (const code of DO_SEA_BATCH_CODES) {
      const profile = resolveDoSeaBatchProfile(code)!;
      titles.add(profile.title);
      badges.add(profile.badge);
    }
    expect(titles.size).toBe(DO_SEA_BATCH_CODES.length);
    expect(badges.size).toBe(DO_SEA_BATCH_CODES.length);
  });

  it(
    'generates distinct dynamic faces with no shredded title and wraps long cargo text',
    async () => {
      const longCommodity =
        "STC: VALVE MATERIALS FOR MACHINERY PARTS FREIGHT PREPAID ALL DESTINATION CHARGES ARE CONSIGNEE'S ACCOUNT WITH EXTENDED NOTES";
      for (const code of DO_SEA_BATCH_CODES) {
        const profile = resolveDoSeaBatchProfile(code)!;
        const blob = await generateDeliveryOrderReportFormatSeaBatchPdf(code, {
          companyName: 'Zoyan Logistics',
          companyAddress: 'Dubai Logistics Free Zone',
          billToName: '4G LOGISTICS INDIA PVT LTD',
          billToAddress: '10 DBS CENTRE NUNGAMBAKKAM',
          consigneeLines: ['AL NASER TRADING COMPANY LLC', '30 AL MAKTHOOM'],
          shipperLines: ['4G LOGISTICS INDIA PVT LTD', 'CHENNAI'],
          hblNo: 'PLMAAJEA00081',
          mawbNo: 'MBLCOPY87667888',
          invoiceNo: 'CEXP190150',
          containerNo: 'ABCU9877666',
          containerType: "20' DC",
          pieces: '125',
          commodity: longCommodity,
          printedBy: 'ops@zoyan.example',
        });
        expect(blob).toBeTruthy();
        const text = await pdfTextAll(blob!);
        expect(text).toContain(profile.badge);
        expect(text).toMatch(/DELIVERY ORDER/);
        expect(text).not.toMatch(/DELIVER\s+Y\s+ORDER|D\s+E\s+L\s+I\s+V\s+E\s+R/);
        expect(text).toMatch(/ZOYAN LOGISTICS|Zoyan Logistics/i);
        expect(text).toContain('ABCU9877666');
        expect(compact(text)).toContain(compact(longCommodity));
        expect(text).toMatch(/Powered by KingFisher Wings/i);
        expect(text).not.toMatch(/Powered by Fresa|FRESA DEMO/i);
      }
    },
    90_000,
  );

  it(
    'entity-bound face grows cells without demo party leak',
    async () => {
      const longConsignee =
        'EXTENDED CONSIGNEE NAME THAT MUST WRAP FULLY WITHOUT CLIPPING OR COLLAPSE ACROSS THE PARTY BLOCK';
      const longDesc =
        'LONG COMMODITY DESCRIPTION THAT MUST WRAP IN THE CARGO TABLE WITHOUT TRUNCATION';
      for (const code of [
        'DELIVERY_ORDER_REPORT_FORMAT_3',
        'DELIVERY_ORDER_REPORT_FORMAT_8',
        'DELIVERY_ORDER_REPORT_FORMAT_14',
      ] as const) {
        const blob = await generateDeliveryOrderReportFormatSeaBatchPdf(code, {
          entityBound: true,
          companyName: 'Northwind Logistics',
          consigneeLines: [longConsignee],
          shipperLines: ['EXTENDED SHIPPER LINE'],
          billToName: 'BOUND CLIENT LLC',
          containerNo: 'MSCU1234567',
          commodity: longDesc,
          pieces: '12',
        });
        expect(blob).toBeTruthy();
        const text = await pdfTextAll(blob!);
        expect(text).toMatch(/NORTHWIND|Northwind/i);
        expect(text).toContain('BOUND CLIENT');
        expect(compact(text)).toContain(compact(longConsignee));
        expect(compact(text)).toContain(compact(longDesc));
        expect(text).toContain('MSCU1234567');
        expect(text).not.toMatch(/AL NASER TRADING|4G LOGISTICS INDIA|FRESA DEMO/i);
      }
    },
    60_000,
  );
});
