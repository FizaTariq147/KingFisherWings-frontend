import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import type { CreditNote } from '@/features/creditNotes/types/creditNote.types';
import { generateCatalogLayoutPdf, prefersDedicatedClientPdfOverPack } from './generateCatalogLayoutPdf';
import { isCreditNoteReportFormatCode } from './generateCreditNoteReportFormatPdf';

const CODES = Array.from({ length: 10 }, (_, i) => `CREDIT_NOTE_REPORT_FORMAT_${i + 1}`);
const LONG_NAME = 'Sample Global Industrial Machinery Manufacturing and Trading Company Private Limited';

/** `gross` puts the tax inside line_total, as some records do. */
function note(count: number, gross: boolean, over: Partial<CreditNote> = {}): CreditNote {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    status: 'POSTED' as CreditNote['status'],
    credit_note_number: 'CN/26/00012',
    credited_invoice_number: 'INV/26/00029',
    party_name: 'Sample Trading',
    currency_code: 'AED',
    vat_rate: 5,
    invoice_date: '2026-12-01',
    subtotal: count * 200,
    tax_total: count * 10,
    total_amount: count * 210,
    lines: Array.from({ length: count }, (_, i) => ({
      id: String(i),
      description: `Terminal handling ${i + 1}`,
      quantity: 2,
      unit_price: 100,
      tax_amount: 10,
      line_total: gross ? 210 : 200,
    })),
    ...over,
  };
}

async function pages(code: string, creditNote?: CreditNote, extra = {}): Promise<string[]> {
  const made = await generateCatalogLayoutPdf(code, {
    companyName: 'Test Logistics LLC',
    companyAddress: 'Unit 5, Airport Free Zone, Dubai, AE',
    ...extra,
    ...(creditNote ? { creditNote: { note: creditNote } } : {}),
  });
  const doc = await getDocument({ data: new Uint8Array(await made!.blob.arrayBuffer()), useSystemFonts: true }).promise;
  const out: string[] = [];
  for (let i = 1; i <= doc.numPages; i += 1) {
    const content = await (await doc.getPage(i)).getTextContent();
    out.push(content.items.map((item) => ('str' in item ? item.str : '')).join(' ').replace(/\s+/g, ' '));
  }
  return out;
}

describe('Credit Note Report Format-1…10', () => {
  it('matches only the ten credit note codes and never uses a shared backend pack', () => {
    expect(CODES.every(isCreditNoteReportFormatCode)).toBe(true);
    expect(CODES.every(prefersDedicatedClientPdfOverPack)).toBe(true);
    expect(isCreditNoteReportFormatCode('CREDIT_NOTE_REPORT_FORMAT_11')).toBe(false);
    expect(isCreditNoteReportFormatCode('DEBIT_NOTE_REPORT_FORMAT_1')).toBe(false);
  });

  it.each(CODES)('%s prints the note, credited invoice, customer and totals', async (code) => {
    const [page] = await pages(code, note(2, false));
    for (const text of ['CREDIT NOTE', 'CN/26/00012', 'INV/26/00029', 'Sample Trading', 'TEST LOGISTICS LLC', '400.00', '20.00', 'AED 420.00']) {
      expect(page).toContain(text);
    }
    expect(page).not.toMatch(/quotation|QTN|FRESA|Validity|Dear Sir/i);
  });

  it.each([true, false])('prints line amounts before tax (tax inside line_total: %s)', async (gross) => {
    const [page] = await pages(CODES[0]!, note(2, gross));
    expect(page!.match(/ 200\.00/g)).toHaveLength(2);
    expect(page).not.toContain(' 210.00');
  });

  it('prints long names, descriptions and remarks in full', async () => {
    const description = `${'Detention and demurrage reversal for the container '.repeat(6)}ENDOFLINE`;
    const remarks = `${'Credit raised against the short delivery reported on arrival. '.repeat(14)}ENDOFREMARKS`;
    const base = note(1, false);
    const text = (
      await pages(CODES[0]!, { ...base, party_name: LONG_NAME, remarks, lines: [{ ...base.lines![0]!, description }] })
    ).join(' ');
    for (const part of [LONG_NAME, 'ENDOFLINE', 'ENDOFREMARKS']) expect(text).toContain(part);
    expect(text).not.toContain('...');
  });

  it('prints every line of a note that runs over several pages, with the headings repeated', async () => {
    const all = await pages(CODES[0]!, note(90, false));
    expect(all.length).toBeGreaterThan(1);
    const text = all.join(' ');
    for (let i = 1; i <= 90; i += 1) expect(text).toContain(`Terminal handling ${i} `);
    expect(all.filter((p) => /Terminal handling/.test(p)).every((p) => p.includes('DESCRIPTION'))).toBe(true);
    expect(text).toContain('AED 18,900.00');
  });

  it('does not pass off an invoice as a credit note when none is chosen', async () => {
    const [page] = await pages(CODES[0]!, undefined, { invoiceNumber: 'INV/26/00029', total: '500.00' });
    expect(page).toContain('CREDIT NOTE');
    expect(page).not.toContain('INV/26/00029');
    expect(page).not.toContain('500.00');
  });
});
