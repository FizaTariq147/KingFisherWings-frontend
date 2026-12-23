import { creditNoteService } from '@/features/creditNotes/services/creditNote.service';
import { debitNoteService } from '@/features/debitNotes/services/debitNote.service';
import { fetchTenantCompanyOptions } from '@/features/users/hooks/useTenantCompanies';
import { loadInvoiceJobForPdf } from '@/features/invoices/utils/loadInvoiceJobForPdf';
import { partyService } from '@/features/parties/services/party.service';
import type { CreditNoteReportRecord } from './generateCreditNoteReportFormatPdf';
import type { DebitNoteReportRecord } from './generateDebitNoteReportFormatPdf';

async function withLinkedRecords<T extends { party_id?: string; job_id?: string; company_id?: string }>(note: T) {
  const [party, job, companies] = await Promise.all([
    note.party_id ? partyService.getById(note.party_id).catch(() => null) : null,
    loadInvoiceJobForPdf(note.job_id),
    note.company_id ? fetchTenantCompanyOptions().catch(() => []) : [],
  ]);
  return { note, party, job, companyName: companies.find((c) => c.id === note.company_id)?.name?.trim() || undefined };
}

/** Loads a credit note with its customer, job and company. Throws only when the note itself cannot be read. */
export async function loadCreditNoteReportRecord(id: string): Promise<CreditNoteReportRecord> {
  return withLinkedRecords(await creditNoteService.getById(id));
}

/** The same for a debit note. */
export async function loadDebitNoteReportRecord(id: string): Promise<DebitNoteReportRecord> {
  return withLinkedRecords(await debitNoteService.getById(id));
}
