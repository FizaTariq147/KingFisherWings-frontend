import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  generateDebitNoteReportFormatPdf,
  isDebitNoteReportFormatCode,
  parseDebitNoteReportFormatNumber,
} from './generateDebitNoteReportFormatPdf';

async function pdfText(blob: Blob): Promise<string> {
  const data = new Uint8Array(await blob.arrayBuffer());
  const doc = await getDocument({ data, useSystemFonts: true }).promise;
  const page = await doc.getPage(1);
  const content = await page.getTextContent();
  return content.items
    .map((item) => ('str' in item ? String(item.str) : ''))
    .join(' ');
}

describe('generateDebitNoteReportFormatPdf', () => {
  it('recognises Debit Note Report Format-1…10 codes', () => {
    expect(isDebitNoteReportFormatCode('DEBIT_NOTE_REPORT_FORMAT_1')).toBe(true);
    expect(isDebitNoteReportFormatCode('DEBIT_NOTE_REPORT_FORMAT_10')).toBe(true);
    expect(isDebitNoteReportFormatCode('INVOICE_REPORT_FORMAT_19_DEBIT_NOTE_VIETNAM')).toBe(
      false,
    );
    expect(parseDebitNoteReportFormatNumber('DEBIT_NOTE_REPORT_FORMAT_7')).toBe(7);
  });

  it('exposes only Format-1 in the catalogue (2–10 are duplicate faces)', async () => {
    const { shouldExposeDebitNoteReportFormatInCatalogue } = await import(
      './generateDebitNoteReportFormatPdf'
    );
    const { listCommercialExtraFormats } = await import(
      '../constants/commercialExtraFormatCatalog'
    );
    expect(shouldExposeDebitNoteReportFormatInCatalogue('DEBIT_NOTE_REPORT_FORMAT_1')).toBe(
      true,
    );
    expect(shouldExposeDebitNoteReportFormatInCatalogue('DEBIT_NOTE_REPORT_FORMAT_2')).toBe(
      false,
    );
    const debitListed = listCommercialExtraFormats().filter((r) =>
      /^DEBIT_NOTE_REPORT_FORMAT_/i.test(r.code),
    );
    expect(debitListed.map((r) => r.code)).toEqual(['DEBIT_NOTE_REPORT_FORMAT_1']);
  });

  it('exposes only Format-1 in the catalogue (2–10 are duplicate faces)', async () => {
    const { shouldExposeDebitNoteReportFormatInCatalogue } = await import(
      './generateDebitNoteReportFormatPdf'
    );
    const { listCommercialExtraFormats } = await import(
      '../constants/commercialExtraFormatCatalog'
    );
    expect(shouldExposeDebitNoteReportFormatInCatalogue('DEBIT_NOTE_REPORT_FORMAT_1')).toBe(
      true,
    );
    expect(shouldExposeDebitNoteReportFormatInCatalogue('DEBIT_NOTE_REPORT_FORMAT_2')).toBe(
      false,
    );
    const debitListed = listCommercialExtraFormats().filter((r) =>
      /^DEBIT_NOTE_REPORT_FORMAT_/i.test(r.code),
    );
    expect(debitListed.map((r) => r.code)).toEqual(['DEBIT_NOTE_REPORT_FORMAT_1']);
  });

  it('builds classic DEBIT NOTE face with org chrome (no Fresa identity)', async () => {
    const blob = await generateDebitNoteReportFormatPdf('DEBIT_NOTE_REPORT_FORMAT_1', {
      companyName: 'Northwind Logistics',
      companyPhone: '+97140000000',
      companyEmail: 'accounts@northwind.example',
      companyAddress: 'Dubai, UAE',
      billToName: 'Harbor Trading LLC',
      invoiceNumber: 'DN-1001',
      invoiceDate: '20-JAN-26',
      dueDate: '20-FEB-26',
      currencyCode: 'AED',
      subtotal: '100.00',
      tax: '5.00',
      total: '105.00',
      lines: [
        {
          description: 'Freight adjustment',
          qty: '1',
          rate: '100.00',
          amount: '100.00',
        },
      ],
    });
    expect(blob).toBeTruthy();
    expect(blob!.size).toBeGreaterThan(800);

    const text = await pdfText(blob!);
    expect(text).toMatch(/DEBIT NOTE/i);
    expect(text).toMatch(/Northwind Logistics|NORTHWIND/i);
    expect(text).toMatch(/Harbor Trading/i);
    expect(text).toMatch(/DN-1001/i);
    expect(text).not.toMatch(/FRESA DEMO|Powered by Fresa/i);
  }, 30_000);

  it('marks Format-2+ with FORMAT-N copy badge', async () => {
    const blob = await generateDebitNoteReportFormatPdf('DEBIT_NOTE_REPORT_FORMAT_3', {
      companyName: 'Acme Freight',
    });
    expect(blob).toBeTruthy();
    const text = await pdfText(blob!);
    expect(text).toMatch(/DEBIT NOTE/i);
    expect(text).toMatch(/FORMAT-3/i);
  }, 30_000);
});
