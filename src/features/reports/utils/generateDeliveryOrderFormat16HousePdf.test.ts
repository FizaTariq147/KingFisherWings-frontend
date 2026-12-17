import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';
import {
  DELIVERY_ORDER_FORMAT16_HOUSE_RPM_REF_1133_CODE,
  DELIVERY_ORDER_FORMAT_16_HOUSE_CODE,
  generateDeliveryOrderFormat16HousePdf,
  isDeliveryOrderFormat16HouseCode,
} from './generateDeliveryOrderFormat16HousePdf';
import { isFgDeliveryOrderFormat16Code } from './generateFgDeliveryOrderFormat16Pdf';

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

describe('generateDeliveryOrderFormat16HousePdf', () => {
  it('recognises House Format-16 and does not steal FG Format-16', () => {
    expect(isDeliveryOrderFormat16HouseCode(DELIVERY_ORDER_FORMAT_16_HOUSE_CODE)).toBe(true);
    expect(isDeliveryOrderFormat16HouseCode(DELIVERY_ORDER_FORMAT16_HOUSE_RPM_REF_1133_CODE)).toBe(
      true,
    );
    expect(isDeliveryOrderFormat16HouseCode('FG_DELIVERY_ORDER_FORMAT_16')).toBe(false);
    expect(isDeliveryOrderFormat16HouseCode('DELIVERY_ORDER_REPORT_FORMAT_15')).toBe(false);
    expect(isFgDeliveryOrderFormat16Code(DELIVERY_ORDER_FORMAT_16_HOUSE_CODE)).toBe(false);
    expect(prefersDedicatedClientPdfOverPack(DELIVERY_ORDER_FORMAT_16_HOUSE_CODE)).toBe(true);
  });

  it(
    'generates House B/L face with intact title and wrapped cargo text',
    async () => {
      const longCommodity =
        'STC: VALVE MATERIALS FOR MACHINERY PARTS FREIGHT PREPAID ALL DESTINATION CHARGES ARE CONSIGNEE ACCOUNT WITH HOUSE BL NOTES';
      const blob = await generateDeliveryOrderFormat16HousePdf(
        DELIVERY_ORDER_FORMAT_16_HOUSE_CODE,
        {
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
        },
      );
      expect(blob).toBeTruthy();
      const text = await pdfTextAll(blob!);
      expect(text).toMatch(/HOUSE Format-16|HOUSE B\/L|DELIVERY ORDER/i);
      expect(text).not.toMatch(/DELIVER\s+Y\s+ORDER|D\s+E\s+L\s+I\s+V\s+E\s+R/);
      expect(text).toMatch(/House B\/L|HOUSE B\/L/i);
      expect(text).toMatch(/Master B\/L|MASTER B\/L/i);
      expect(text).toMatch(/ZOYAN LOGISTICS|Zoyan Logistics/i);
      expect(text).toContain('ABCU9877666');
      expect(compact(text)).toContain(compact(longCommodity));
      expect(text).toMatch(/Powered by KingFisher Wings/i);
      expect(text).not.toMatch(/Powered by Fresa|FRESA DEMO/i);
    },
    45_000,
  );

  it(
    'entity-bound face grows cells without demo party leak',
    async () => {
      const longConsignee =
        'EXTENDED HOUSE CONSIGNEE NAME THAT MUST WRAP FULLY WITHOUT CLIPPING OR COLLAPSE';
      const longDesc =
        'LONG HOUSE COMMODITY DESCRIPTION THAT MUST WRAP IN THE CARGO TABLE WITHOUT TRUNCATION';
      const blob = await generateDeliveryOrderFormat16HousePdf(
        DELIVERY_ORDER_FORMAT_16_HOUSE_CODE,
        {
          entityBound: true,
          companyName: 'Northwind Logistics',
          consigneeLines: [longConsignee],
          shipperLines: ['EXTENDED SHIPPER'],
          billToName: 'BOUND HOUSE CLIENT LLC',
          hblNo: 'HBL-HOUSE-001',
          mawbNo: 'MBL-HOUSE-001',
          containerNo: 'MSCU1234567',
          commodity: longDesc,
          pieces: '12',
        },
      );
      expect(blob).toBeTruthy();
      const text = await pdfTextAll(blob!);
      expect(text).toMatch(/NORTHWIND|Northwind/i);
      expect(text).toContain('BOUND HOUSE CLIENT');
      expect(text).toContain('HBL-HOUSE-001');
      expect(compact(text)).toContain(compact(longConsignee));
      expect(compact(text)).toContain(compact(longDesc));
      expect(text).not.toMatch(/AL NASER TRADING|4G LOGISTICS INDIA|FRESA DEMO/i);
    },
    45_000,
  );
});
