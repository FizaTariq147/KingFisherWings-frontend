import { describe, expect, it } from 'vitest';
import { generateCatalogLayoutPdf } from './generateCatalogLayoutPdf';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

describe('catalog Without Charges path', () => {
  it('generateCatalogLayoutPdf returns full title not measured clip', async () => {
    const result = await generateCatalogLayoutPdf(
      'CARGO_ARRIVAL_NOTICE_SEA_WITHOUT_CHARGES',
      {
        companyName: 'Zoyan Logistics',
        hblNo: 'BOMMAADXB0332',
        billToName: 'DUBAI LOGISTICS',
        pieces: '45',
        measurement: '400.00',
        entityBound: true,
      },
      { purpose: 'generate', workflow: 'freightnest_generate' },
    );
    expect(result).toBeTruthy();
    const data = new Uint8Array(await result!.blob.arrayBuffer());
    const doc = await getDocument({ data, useSystemFonts: true }).promise;
    const page = await doc.getPage(1);
    const content = await page.getTextContent();
    const text = content.items.map((i) => ('str' in i ? String(i.str) : '')).join(' ');
    expect(text).toMatch(/CARGO ARRIVAL NOTICE/);
    expect(text).toMatch(/HBL No\./);
    expect(text).toMatch(/Terms & Conditions/);
    expect(text).toMatch(/Client/);
    expect(text).toMatch(/DUBAI LOGISTICS/);
    expect(text).not.toMatch(/\bT\s+erms\b/);
  }, 60_000);
});
