import { describe, expect, it } from 'vitest';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  appendOfficialCustomerTermsPdf,
  maybeAppendOfficialCustomerTermsPdf,
} from './appendOfficialCustomerTermsPdf';

async function makeFaceBlob(width: number, height: number): Promise<Blob> {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([width, height]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  page.drawText('FACE PAGE', { x: 40, y: height - 40, size: 12, font });
  const bytes = await pdf.save();
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}

describe('appendOfficialCustomerTermsPdf', () => {
  it(
    'appends BL terms scaled to the face page size',
    { timeout: 60_000 },
    async () => {
      const face = await makeFaceBlob(612, 792); // US Letter
      const merged = await appendOfficialCustomerTermsPdf(face, {
        formatCode: 'HBL_DRAFT_REPORT_FORMAT_11',
      });
      const doc = await getDocument({
        data: new Uint8Array(await merged.arrayBuffer()),
        useSystemFonts: true,
      }).promise;
      expect(doc.numPages).toBe(2);
      const p1 = await doc.getPage(1);
      const p2 = await doc.getPage(2);
      expect(Math.round(p1.getViewport({ scale: 1 }).width)).toBe(612);
      expect(Math.round(p1.getViewport({ scale: 1 }).height)).toBe(792);
      expect(Math.round(p2.getViewport({ scale: 1 }).width)).toBe(612);
      expect(Math.round(p2.getViewport({ scale: 1 }).height)).toBe(792);
      const content = await p2.getTextContent();
      const text = content.items.map((i) => ('str' in i ? String(i.str) : '')).join(' ');
      expect(text).toMatch(/DEFINITION|Carrier|Bill of Lading/i);
      await doc.destroy();
    },
  );

  it('maybeAppend skips non-BL / non-airway codes', async () => {
    const face = await makeFaceBlob(595, 842);
    const out = await maybeAppendOfficialCustomerTermsPdf(
      face,
      'INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA',
    );
    const doc = await PDFDocument.load(await out.arrayBuffer());
    expect(doc.getPageCount()).toBe(1);
  });

  it('maybeAppend honors appendCustomerTerms:false', async () => {
    const face = await makeFaceBlob(595, 842);
    const out = await maybeAppendOfficialCustomerTermsPdf(
      face,
      'HBL_DRAFT_REPORT_FORMAT_11',
      false,
    );
    const doc = await PDFDocument.load(await out.arrayBuffer());
    expect(doc.getPageCount()).toBe(1);
  });
});
