import { generateInvoicePdf } from '@/features/invoices/utils/generateInvoicePdf';
import type { InvoicePdfCompany, InvoicePdfModel } from '@/features/invoices/utils/generateInvoicePdf';
import { commercialNoteToPdfModel, netLineAmount } from '@/features/invoices/utils/commercialNoteToPdfModel';
import type { DebitNote } from '@/features/debitNotes/types/debitNote.types';
import type { Job } from '@/features/jobs/types/job.types';
import type { Party } from '@/features/parties/types/party.types';
import { resolveCommercialPdfLogoUrl } from '../constants/reportBranding.constants';
import { resolveReportOrgChrome } from './resolveReportOrgChrome';
import type { InvoiceFormatPdfData } from './generateInvoiceFormatLayoutPdf';

/** The debit note chosen on the reports screen, with the records its layout reads. */
export type DebitNoteReportRecord = {
  note: DebitNote;
  party?: Party | null;
  job?: Job | null;
  /** Name of the company the note was issued by. */
  companyName?: string;
};

const DEBIT_NOTE_FORMAT_RE = /^DEBIT_NOTE_REPORT_FORMAT_(\d+)$/i;

/** Catalogue Debit Note Report Format-1…10 (no Fresa pin — classic KingFisher face). */
export function isDebitNoteReportFormatCode(code: string): boolean {
  return DEBIT_NOTE_FORMAT_RE.test(code.trim());
}

export function parseDebitNoteReportFormatNumber(code: string): number | undefined {
  const m = code.trim().match(DEBIT_NOTE_FORMAT_RE);
  if (!m) return undefined;
  const n = Number(m[1]);
  return Number.isFinite(n) ? n : undefined;
}

/**
 * Formats 2–10 reuse the same classic debit-note face as Format-1.
 * Only Format-1 is listed in the catalogue / dashboard.
 */
export function shouldExposeDebitNoteReportFormatInCatalogue(code: string): boolean {
  const n = parseDebitNoteReportFormatNumber(code);
  if (n == null) return true;
  return n === 1;
}

function parseMoney(raw: string | undefined): number {
  if (!raw) return 0;
  const n = Number(String(raw).replace(/,/g, '').replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

function parseQty(raw: string | undefined): number {
  if (!raw?.trim()) return 1;
  const n = Number(String(raw).replace(/,/g, ''));
  return Number.isFinite(n) && n > 0 ? n : 1;
}

/**
 * DEBIT NOTE / STATEMENT OF CHARGES for DEBIT_NOTE_REPORT_FORMAT_1…10, in the layout the
 * Debit Note page uses. Prints the chosen debit note, or the figures in `data` when a caller
 * passes them directly. Anything missing stays blank or is added up from the printed lines:
 * sample figures are never mixed into a real document.
 */
export async function generateDebitNoteReportFormatPdf(
  code: string,
  data: InvoiceFormatPdfData = {},
  options: { logoUrl?: string } = {},
): Promise<Blob | null> {
  if (!isDebitNoteReportFormatCode(code)) return null;
  const formatNumber = parseDebitNoteReportFormatNumber(code) ?? 1;
  const orgChrome = await resolveReportOrgChrome().catch(() => null);
  const address = data.companyAddress?.trim() || orgChrome?.address?.trim();
  const company = {
    name: data.debitNote?.companyName || data.companyName?.trim() || orgChrome?.company?.trim() || undefined,
    addressLines: address ? [address] : undefined,
    phone: data.companyPhone?.trim() || orgChrome?.phone?.trim() || undefined,
    email: data.companyEmail?.trim() || orgChrome?.email?.trim() || undefined,
    website: data.companyWeb?.trim() || orgChrome?.web?.trim() || undefined,
    logoUrl:
      options.logoUrl?.trim() ||
      data.logoUrl?.trim() ||
      orgChrome?.logoUrl?.trim() ||
      resolveCommercialPdfLogoUrl() ||
      undefined,
  };

  const model = data.debitNote
    ? modelFromRecord(data.debitNote, company)
    : modelFromData(data, company);
  // Formats 2–10 stay tellable apart without a second layout.
  if (formatNumber >= 2) model.copyLabel = `FORMAT-${formatNumber}`;
  return generateInvoicePdf(model);
}

function modelFromRecord(record: DebitNoteReportRecord, company: InvoicePdfCompany): InvoicePdfModel {
  const { note } = record;
  const tax = note.tax_total ?? 0;
  return commercialNoteToPdfModel(
    {
      ...note,
      subtotal: note.subtotal ?? (note.total_amount != null ? note.total_amount - tax : undefined),
      // Before tax, so the Amount column adds up to the subtotal printed under it.
      lines: note.lines?.map((line) => ({ ...line, line_total: netLineAmount(line) })),
    },
    'debit',
    {
      party: record.party,
      job: record.job,
      displayNumber: note.debit_note_number || note.invoice_number || '—',
      company,
    },
  );
}

function modelFromData(data: InvoiceFormatPdfData & { billToLines?: string[] }, company: InvoicePdfCompany): InvoicePdfModel {
  const lines = (data.lines ?? []).map((line) => ({
    description: line.description || 'Charge',
    quantity: parseQty(line.qty),
    unit_price: parseMoney(line.rate),
    line_total: parseMoney(line.amount),
  }));
  const sum = (values: number[]) => Math.round(values.reduce((s, v) => s + v, 0) * 100) / 100;
  const subtotal = data.subtotal?.trim() ? parseMoney(data.subtotal) : sum(lines.map((l) => l.line_total));
  const taxTotal = data.tax?.trim()
    ? parseMoney(data.tax)
    : sum((data.lines ?? []).map((l) => parseMoney(l.taxAmount)));
  const number = data.invoiceNumber?.trim() || '—';
  const model = commercialNoteToPdfModel(
    {
      id: number,
      party_name: data.billToName?.trim() || data.billToLines?.[0]?.trim() || undefined,
      currency_code: data.currencyCode?.trim() || undefined,
      invoice_date: data.invoiceDate || undefined,
      due_date: data.dueDate || undefined,
      subtotal,
      tax_total: taxTotal,
      total_amount: data.total?.trim() ? parseMoney(data.total) : sum([subtotal, taxTotal]),
      remarks: data.remarks || undefined,
      lines,
    },
    'debit',
    { displayNumber: number, company },
  );
  const addressLines = data.billToAddress
    ? data.billToAddress.split(/\n/).map((s) => s.trim()).filter(Boolean)
    : data.billToLines?.slice(1);
  model.billTo = {
    ...model.billTo,
    phone: data.billToPhone || undefined,
    email: data.billToEmail || undefined,
    addressLines: addressLines?.length ? addressLines : undefined,
  };
  model.shipTo = { ...model.billTo };
  return model;
}
