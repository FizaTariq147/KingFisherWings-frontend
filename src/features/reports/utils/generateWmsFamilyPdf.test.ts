import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';
import {
  generateWmsFamilyPdf,
  isWmsFamilyPdfCode,
  listWmsFamilyPdfCodes,
  resolveWmsFaceProfile,
} from './generateWmsFamilyPdf';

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

/** PDF wrap may split long tokens mid-word across lines — strip spaces for containment checks. */
function compact(text: string): string {
  return text.replace(/\s+/g, '');
}

describe('generateWmsFamilyPdf', () => {
  it('covers every WMS UI layout code and prefers dedicated client PDF', () => {
    const codes = listWmsFamilyPdfCodes();
    expect(codes.length).toBeGreaterThanOrEqual(60);
    const badges = new Set<string>();
    const titles = new Set<string>();
    for (const code of codes) {
      expect(isWmsFamilyPdfCode(code)).toBe(true);
      expect(prefersDedicatedClientPdfOverPack(code)).toBe(true);
      const profile = resolveWmsFaceProfile(code)!;
      expect(profile.title.length).toBeGreaterThan(3);
      expect(profile.badge.length).toBeGreaterThan(3);
      badges.add(profile.badge);
      titles.add(`${profile.kind}|${profile.title}|${profile.badge}`);
    }
    // Every format must be uniquely identifiable (badge is unique per code).
    expect(badges.size).toBe(codes.length);
    expect(titles.size).toBe(codes.length);
  });

  it('returns null for unrelated codes', async () => {
    expect(await generateWmsFamilyPdf('QUOTATION_REPORT_FORMAT_1', {})).toBeNull();
  });

  it(
    'ASN Format-1 prints product columns and wraps long product names',
    async () => {
      const longName =
        'EXTERNAL HARD DISK DRIVE WITH PROTECTIVE CASE AND SERIAL DOCUMENTATION PACK';
      const blob = await generateWmsFamilyPdf('ADVANCE_SHIPPING_NOTE_FORMAT_1', {
        companyName: 'Zoyan Logistics',
        printedBy: 'wms@zoyan.example',
        referenceNo: 'ASN/000099',
        invoiceDate: '10-MAR-26',
        billToName: 'BLUE OCEAN IMPORTS LLC',
        billToAddress: 'MUSSAFAH INDUSTRIAL ABU DHABI',
        containerNo: 'MSKU1234567',
        hblNo: 'MAAJEA0445',
        boeNo: '757657868/20',
        tableHeaders: [
          'S.No.',
          'Product Code',
          'Product Name',
          'Category',
          'COO',
          'Qty',
          'Pack Code',
          'Weight',
          'Volume',
        ],
        tableRows: [
          ['1', 'WD', longName, 'NA', 'INDIA', '500', 'BOX', '250.000', '1.000'],
        ],
        entityBound: true,
      });
      expect(blob).toBeTruthy();
      const text = await pdfTextAll(blob!);
      expect(text).toMatch(/ADVANCE SHIPPING NOTE/);
      expect(text).toMatch(/FORMAT 1|Format-1|FORMAT_1/i);
      expect(text).toMatch(/ASN\/000099/);
      expect(text).toMatch(/BLUE OCEAN IMPORTS/);
      expect(text).toMatch(/Product Code/);
      expect(compact(text)).toContain(compact(longName));
      expect(text).not.toMatch(/Fresa Technologies|FRESA DEMO|DEMO PVT/i);
      expect(text).toMatch(/Powered by KingFisher Wings/i);
    },
    20_000,
  );

  it(
    'Location Wise, Stock, GRN, GDO faces are distinct and dynamic',
    async () => {
      const cases = [
        {
          code: 'ADVANCE_SHIPPING_NOTE_LOCATION_WISE',
          expect: [/LOCATION WISE/i, /Location/],
        },
        {
          code: 'ADVANCE_SHIPPING_NOTE_SUMMARY',
          expect: [/SUMMARY/i, /ASN SUMMARY|SUMMARY/],
        },
        {
          code: 'WMS_STOCK_REPORT_FORMAT_1',
          expect: [/WMS STOCK/i, /SKU/],
        },
        {
          code: 'WMS_GRN_REPORT_FORMAT_1',
          expect: [/WMS GRN/i, /Received By/],
        },
        {
          code: 'WMS_GDO_REPORT_FORMAT_1',
          expect: [/WMS GDO/i, /Dispatched By|Received By/],
        },
      ] as const;

      for (const c of cases) {
        const blob = await generateWmsFamilyPdf(c.code, {
          companyName: 'Zoyan Logistics',
          referenceNo: `REF-${c.code.slice(-6)}`,
          billToName: 'BATCH CUSTOMER LLC',
          placeOfDelivery: 'DXB-WH-01',
          tableRows: [
            ['1', 'SKU-LONG-IDENTIFIER-ABC', 'VERY LONG STOCK DESCRIPTION THAT MUST WRAP FULLY', '10', 'BOX', 'AB0001'],
          ],
          entityBound: true,
        });
        expect(blob).toBeTruthy();
        const text = await pdfTextAll(blob!);
        for (const re of c.expect) expect(text).toMatch(re);
        expect(text).toContain('BATCH CUSTOMER');
        expect(compact(text)).toContain(compact('VERY LONG STOCK DESCRIPTION'));
        expect(compact(text)).toContain(compact('SKU-LONG-IDENTIFIER-ABC'));
        expect(text).not.toMatch(/Fresa Technologies|AL NASER TRADING/i);
        expect(text).toMatch(/Powered by KingFisher Wings/i);
      }
    },
    45_000,
  );

  it(
    'every WMS code generates a PDF with its unique badge and no Fresa demo when bound',
    async () => {
      const codes = listWmsFamilyPdfCodes();
      for (const code of codes) {
        const profile = resolveWmsFaceProfile(code)!;
        const blob = await generateWmsFamilyPdf(code, {
          companyName: 'Zoyan Logistics',
          referenceNo: `BOUND-${profile.kind}`,
          billToName: 'BOUND CUSTOMER LLC',
          tableRows: [['1', 'SKU1', 'Bound line item description', '2', 'EA', 'LOC1']],
          entityBound: true,
        });
        expect(blob).toBeTruthy();
        const text = await pdfTextAll(blob!);
        expect(text).toContain(profile.badge);
        expect(text).toContain('BOUND CUSTOMER');
        expect(text).not.toMatch(/Fresa Technologies|FRESA DEMO|AL NASER TRADING|DEMO PVT LTD/i);
      }
    },
    120_000,
  );
});
