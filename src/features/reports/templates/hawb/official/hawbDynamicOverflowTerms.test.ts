import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateHawbOfficialPdf } from './generateHawbOfficialPdf';
import { generateHawbSparsePdf } from './generateHawbSparsePdf';
import { prefersDedicatedClientPdfOverPack } from '@/features/reports/utils/generateCatalogLayoutPdf';
import { isHawbOfficialNativeCode } from './layouts';

const HAWB_CODES = [
  'HAWB_DRAFT_REPORT_FORMAT',
  'HAWB_DRAFT_REPORT_FORMAT_1',
  'HAWB_DRAFT_REPORT_FORMAT_2',
  'HAWB_ORIGINAL_PRE_PRINTED_REPORT_FORMAT_1',
  'HAWB_ORIGINAL_PRE_PRINTED_REPORT_FORMAT_2',
] as const;

async function pdfPageTexts(blob: Blob): Promise<string[]> {
  const doc = await getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise;
  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    pages.push(content.items.map((item) => ('str' in item ? String(item.str) : '')).join(' '));
  }
  await doc.destroy();
  return pages;
}

describe('HAWB dynamic overflow + unchanged Airway T&C', () => {
  it('prefers dedicated client PDF for all five official HAWB codes', () => {
    for (const code of HAWB_CODES) {
      expect(isHawbOfficialNativeCode(code)).toBe(true);
      expect(prefersDedicatedClientPdfOverPack(code)).toBe(true);
    }
  });

  it(
    'Draft-1: long parties continue before T&C; last page stays Airway terms',
    async () => {
      const { blob } = await generateHawbOfficialPdf(
        'HAWB_DRAFT_REPORT_FORMAT_1',
        {
          entityBound: true,
          companyName: 'Zoyan Logistics',
          hawbNo: 'JBJOBAE112600024',
          jobNumber: 'JOB/AE/11/26/00024',
          shipperLines: [
            'Hassan Ahmed',
            'house no p33, street 06, Peoples colony no 2, faisalabad, Pakistan',
            'Block B warehouse annex building extension wing',
            'Secondary loading bay and bonded area reference',
            'Faisalabad, AE',
            '+97134878928',
            'Extra shipper note line for continuation coverage',
            'Another shipper overflow line that must appear after face',
            'Final shipper overflow line for band capacity stress',
          ],
          consigneeLines: [
            'Hafsa Anwaar',
            'house no p33, street 06, Peoples colony no 2, faisalabad, Pakistan',
            'Extended consignee warehouse instructions line one',
            'Extended consignee warehouse instructions line two',
            'Faisalabad, PK',
            '+923487892866',
            'Consignee overflow line three for continuation',
            'Consignee overflow line four for continuation',
          ],
          commodity:
            'GENERAL CARGO\nFRAGILE ELECTRONICS\nADDITIONAL NATURE LINE THREE\nADDITIONAL NATURE LINE FOUR\nADDITIONAL NATURE LINE FIVE\nADDITIONAL NATURE LINE SIX',
          pieces: '10',
          grossWeight: '100',
        },
        { appendCustomerTerms: true },
      );

      const pages = await pdfPageTexts(blob);
      expect(pages.length).toBeGreaterThanOrEqual(2);
      const last = pages[pages.length - 1]!;
      expect(last).toMatch(/NOTICE CONCERNING CARRIER|CONDITIONS OF CONTRACT/i);
      const beforeTerms = pages.slice(0, -1).join(' ');
      expect(beforeTerms).toMatch(/CONTINUATION|Hassan Ahmed|Hafsa Anwaar|Peoples colony/i);
      expect(beforeTerms).toMatch(/overflow|ADDITIONAL NATURE|warehouse|continuation/i);
    },
    60_000,
  );

  it(
    'Original Pre Printed-1 keeps Airway T&C after face (and optional continuation)',
    async () => {
      const { blob } = await generateHawbSparsePdf(
        'HAWB_ORIGINAL_PRE_PRINTED_REPORT_FORMAT_1',
        {
          entityBound: true,
          companyName: 'Zoyan Logistics',
          hawbNo: 'HAWB-ORIG-1',
          shipperLines: [
            'Shipper Name Long',
            'Address line 1 that must wrap fully without ellipsis truncation markers',
            'Address line 2 warehouse compound',
            'Address line 3 city country',
            'Address line 4 extra detail',
            'Address line 5 extra detail',
            'Address line 6 extra detail',
            'Address line 7 extra detail',
            'Address line 8 overflow for continuation',
            'Address line 9 overflow for continuation',
          ],
          pieces: '5',
        },
        { appendCustomerTerms: true },
      );
      const pages = await pdfPageTexts(blob);
      expect(pages.length).toBeGreaterThanOrEqual(2);
      const all = pages.join(' ');
      expect(all).not.toMatch(/…/);
      expect(pages[pages.length - 1]).toMatch(/NOTICE CONCERNING CARRIER|CONDITIONS OF CONTRACT/i);
    },
    60_000,
  );
});
