import type { CreditNote } from '@/features/creditNotes/types/creditNote.types';
import { commercialNoteToPdfModel } from '@/features/invoices/utils/commercialNoteToPdfModel';
import { generateInvoicePdf } from '@/features/invoices/utils/generateInvoicePdf';
import type { Job } from '@/features/jobs/types/job.types';
import type { Party } from '@/features/parties/types/party.types';
import type { InvoiceFormatPdfData } from './invoiceFormatToInvoicePdfModel';

/** The credit note chosen on the reports screen, with the records its layout reads. */
export type CreditNoteReportRecord = {
  note: CreditNote;
  party?: Party | null;
  job?: Job | null;
  /** Name of the company the note was issued by. */
  companyName?: string;
};

/** Credit Note Report Format-1…10. Fresa has no sample, so all ten use the KingFisher credit note layout. */
export function isCreditNoteReportFormatCode(code: string): boolean {
  return /^CREDIT_NOTE_REPORT_FORMAT_([1-9]|10)$/i.test(code.trim());
}

/**
 * Draws the layout the Credit Note page uses. Without a chosen credit note the page stays blank:
 * an invoice or job in `data` is a different document, so its number and amounts are not printed.
 */
export async function generateCreditNoteReportFormatPdf(
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob> {
  const record = data.creditNote;
  const note = record?.note;
  const model = commercialNoteToPdfModel(note ?? { id: '—' }, 'credit', {
    party: record?.party,
    job: record?.job,
    displayNumber: note?.credit_note_number || note?.invoice_number || '—',
    company: {
      name: record?.companyName || data.companyName || undefined,
      addressLines: data.companyAddress ? [data.companyAddress] : undefined,
      phone: data.companyPhone || undefined,
      email: data.companyEmail || undefined,
      website: data.companyWeb || undefined,
      logoUrl: options.logoUrl || data.logoUrl || undefined,
    },
  });
  if (note && note.subtotal == null && note.total_amount != null) {
    model.subtotal = note.total_amount - (note.tax_total ?? 0);
  }
  return generateInvoicePdf(model);
}
