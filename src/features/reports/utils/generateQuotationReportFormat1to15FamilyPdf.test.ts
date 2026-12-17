import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';
import {
  generateQuotationReportFormat1to15FamilyPdf,
  isQuotationReportFormat1to15Code,
  resolveQuotationReportFormat1to15Number,
  resolveQuotationReportFormat1to15Profile,
} from './generateQuotationReportFormat1to15FamilyPdf';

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

const CODES = Array.from({ length: 15 }, (_, i) => `QUOTATION_REPORT_FORMAT_${i + 1}`);

const boundBase = {
  companyName: 'Zoyan Logistics',
  printedBy: 'sales@zoyan.example',
  billToName: 'BLUE OCEAN IMPORTS LLC',
  billToAddress: 'WAREHOUSE 14 MUSSAFAH ABU DHABI UAE',
  shipperLines: ['VERY LONG SHIPPER TRADING INTERNATIONAL', 'BLOCK 216 KUWAIT'],
  consigneeLines: ['BLUE OCEAN IMPORTS LLC', 'ABU DHABI UAE'],
  pol: 'CHENNAI (EX MADRAS), INDIA',
  pod: 'JEBEL ALI, UNITED ARAB EMIRATES',
  incoterm: 'FOB',
  currencyCode: 'USD',
  jobNumber: 'CEXP260142',
  lines: [
    {
      description: 'OCEAN FREIGHT ALL-IN INCLUDING ORIGIN THC DOCUMENTATION',
      qty: '1',
      rate: '1,250.00',
      amount: '1,250.00',
    },
  ],
  subtotal: '1,250.00',
  tax: '0.00',
  total: '1,250.00',
  entityBound: true as const,
};

describe('generateQuotationReportFormat1to15FamilyPdf', () => {
  it('matches Formats 1–15 and prefers dedicated client PDF', () => {
    for (const code of CODES) {
      expect(isQuotationReportFormat1to15Code(code)).toBe(true);
      expect(prefersDedicatedClientPdfOverPack(code)).toBe(true);
      expect(resolveQuotationReportFormat1to15Profile(code)).toBeTruthy();
    }
    expect(isQuotationReportFormat1to15Code('QUOTATION_REPORT_FORMAT_16')).toBe(false);
    expect(resolveQuotationReportFormat1to15Number('QUOTATION_REPORT_FORMAT_14')).toBe(14);
  });

  it('returns null for unrelated codes', async () => {
    expect(await generateQuotationReportFormat1to15FamilyPdf('QUOTATION_REPORT_FORMAT_16', {})).toBeNull();
  });

  it(
    'Formats 1–10 have distinct titles and badges (not identical faces)',
    async () => {
      const titles = new Set<string>();
      const badges = new Set<string>();
      for (let n = 1; n <= 10; n++) {
        const profile = resolveQuotationReportFormat1to15Profile(`QUOTATION_REPORT_FORMAT_${n}`)!;
        titles.add(profile.title);
        badges.add(profile.badge);
        const blob = await generateQuotationReportFormat1to15FamilyPdf(
          `QUOTATION_REPORT_FORMAT_${n}`,
          { ...boundBase, quotationNumber: `QTN-D-${n}` },
        );
        const text = await pdfTextAll(blob!);
        expect(text).toContain(profile.title);
        expect(text).toContain(`Format-${n}`);
        expect(text).toContain(profile.badge);
        expect(text).toContain(`QTN-D-${n}`);
        expect(text).not.toMatch(/Fresa Technologies|AL NASER TRADING/i);
      }
      expect(titles.size).toBe(10);
      expect(badges.size).toBe(10);
    },
    60_000,
  );

  it(
    'Format-5 compact columns, Format-8 buy/sell, Format-11 container planning',
    async () => {
      const f5 = await pdfTextAll(
        (await generateQuotationReportFormat1to15FamilyPdf('QUOTATION_REPORT_FORMAT_5', {
          ...boundBase,
          quotationNumber: 'QTN-5',
        }))!,
      );
      expect(f5).toMatch(/Charge Code/);
      expect(f5).toMatch(/Compact 3-col/);
      expect(f5).not.toMatch(/Shipper/);

      const f8 = await pdfTextAll(
        (await generateQuotationReportFormat1to15FamilyPdf('QUOTATION_REPORT_FORMAT_8', {
          ...boundBase,
          quotationNumber: 'QTN-8',
        }))!,
      );
      expect(f8).toMatch(/BUY \/ SELL/);
      expect(f8).toMatch(/Buy/);
      expect(f8).toMatch(/Sell/);
      expect(f8).toMatch(/Profit/);

      const f11 = await pdfTextAll(
        (await generateQuotationReportFormat1to15FamilyPdf('QUOTATION_REPORT_FORMAT_11', {
          ...boundBase,
          quotationNumber: 'QTN-11',
          containerNo: 'TBA',
          containerType: "20' DC",
          grossWeight: '18,000 KGS',
        }))!,
      );
      expect(f11).toMatch(/Container planning/);
      expect(f11).toMatch(/Container/);
      expect(f11).toMatch(/Payload/);
      expect(f11).toMatch(/TBA/);
    },
    30_000,
  );

  it(
    'Formats 11–15 dynamic bound data without truncate/Fresa demo',
    async () => {
      const longDesc =
        'AIR FREIGHT SURCHARGEABLE WEIGHT CHARGE WITH FULL DESCRIPTION WRAP TEST';
      const cases: Array<{ code: string; expect: RegExp[] }> = [
        {
          code: 'QUOTATION_REPORT_FORMAT_11',
          expect: [/FORMAT 11/, /Container planning/, /QTN-11X/],
        },
        {
          code: 'QUOTATION_REPORT_FORMAT_12',
          expect: [/FORMAT 12/, /Particulars/, /Sl/],
        },
        {
          code: 'QUOTATION_REPORT_FORMAT_13',
          expect: [/FORMAT 13/, /Revision/, /supersedes/],
        },
        {
          code: 'QUOTATION_REPORT_FORMAT_14',
          expect: [/WITH TAX/, /Chg Wt/, /Tax \/ VAT/, /Origin Airport/],
        },
        {
          code: 'QUOTATION_REPORT_FORMAT_15',
          expect: [/FORMAT 15/, /Prepared By/, /Checked By/, /Approved By/, /look forward/],
        },
      ];
      for (const c of cases) {
        const n = resolveQuotationReportFormat1to15Number(c.code)!;
        const blob = await generateQuotationReportFormat1to15FamilyPdf(c.code, {
          ...boundBase,
          quotationNumber: `QTN-11X`.replace('11', String(n)),
          pol: n === 14 ? 'MAA' : boundBase.pol,
          pod: n === 14 ? 'DXB' : boundBase.pod,
          grossWeight: n === 14 ? '450 KGS' : undefined,
          tax: n === 14 ? '97.38' : '0.00',
          lines: [
            {
              description: longDesc,
              qty: n === 14 ? '450' : '1',
              rate: '3.80',
              amount: '1,710.00',
            },
          ],
          total: '1,710.00',
        });
        expect(blob).toBeTruthy();
        const text = await pdfTextAll(blob!);
        for (const re of c.expect) expect(text).toMatch(re);
        for (const word of longDesc.split(/\s+/)) expect(text).toContain(word);
        expect(text).toContain('VERY LONG SHIPPER');
        expect(text).not.toMatch(/Fresa Technologies|FRESA DEMO|AL NASER TRADING/i);
        expect(text).toMatch(/Powered by KingFisher Wings/i);
      }
    },
    45_000,
  );
});
