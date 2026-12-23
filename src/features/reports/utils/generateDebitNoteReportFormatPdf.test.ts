import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import type { DebitNote } from '@/features/debitNotes/types/debitNote.types';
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

  const line = { id: '1', description: 'Terminal handling', quantity: 2, unit_price: 100, tax_amount: 10, line_total: 210 };
  const debitNote = (over = {}, count = 1) => ({
    note: {
      id: '1',
      status: 'POSTED' as DebitNote['status'],
      debit_note_number: 'DN/26/00012',
      credited_invoice_number: 'INV/26/00029',
      party_name: 'Sample Trading',
      currency_code: 'USD',
      subtotal: count * 200,
      tax_total: count * 10,
      total_amount: count * 210,
      lines: Array.from({ length: count }, (_, i) => ({ ...line, id: String(i), description: `Terminal handling ${i + 1}` })),
      ...over,
    },
  });
  const allPages = async (data: object) => {
    const blob = await generateDebitNoteReportFormatPdf('DEBIT_NOTE_REPORT_FORMAT_1', { companyName: 'Test Logistics LLC', ...data });
    const doc = await getDocument({ data: new Uint8Array(await blob!.arrayBuffer()), useSystemFonts: true }).promise;
    return Promise.all(Array.from({ length: doc.numPages }, async (_, i) =>
      (await (await doc.getPage(i + 1)).getTextContent()).items.map((t) => ('str' in t ? t.str : '')).join(' ').replace(/\s+/g, ' ')));
  };

  it('prints the chosen debit note with line amounts that add up to its subtotal', async () => {
    const [page] = await allPages({ debitNote: debitNote() });
    for (const t of ['DN/26/00012', 'INV/26/00029', 'Sample Trading', '200.00', '10.00', 'USD 210.00']) expect(page).toContain(t);
    expect(page).not.toContain(' 210.00 Subtotal');
  });

  it('adds up missing totals from the lines and never borrows sample figures', async () => {
    const [page] = await allPages({
      invoiceNumber: 'INV/26/00029', billToLines: ['Sample Trading', 'House 33'], currencyCode: 'AED',
      lines: [{ description: 'Freight', qty: '1', rate: '12,000.00', amount: '12,000.00', taxAmount: '0.00' }, { description: 'Documentation', qty: '1', rate: '150.00', amount: '150.00', taxAmount: '7.50' }],
    });
    for (const t of ['Sample Trading', '12,150.00', '7.50', 'AED 12,157.50']) expect(page).toContain(t);
    expect(page).not.toContain('1,380.00');
    const [blank] = await allPages({});
    expect(blank).toContain('DEBIT NOTE');
    expect(blank).not.toMatch(/1,380|NASER|QTN|DN-1001/);
  });

  it('prints long text in full and every line over several pages', async () => {
    const remarks = `${'Debit raised for the detention reported on arrival. '.repeat(14)}ENDOFREMARKS`;
    const all = await allPages({ debitNote: debitNote({ remarks, party_name: 'Sample Global Industrial Machinery Manufacturing and Trading Company ENDOFNAME' }, 90) });
    const text = all.join(' ');
    expect(all.length).toBeGreaterThan(1);
    for (let i = 1; i <= 90; i += 1) expect(text).toContain(`Terminal handling ${i} `);
    for (const t of ['ENDOFREMARKS', 'ENDOFNAME', 'USD 18,900.00']) expect(text).toContain(t);
  });
});
