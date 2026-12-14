import { Link } from 'react-router-dom';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/Table';
import { PaymentProofOpenButton } from '@/features/payment-proofs/components/PaymentProofOpenButton';
import type { StatementLine } from '../../types/arApAging.types';

interface StatementTableProps {
  lines: StatementLine[];
  currencyCode?: string;
  /**
   * When true, Notes are editable inputs (user-entered notes go into the PDF download).
   * Prefill from API `line.notes` / local overrides via `notesByKey`.
   */
  editableNotes?: boolean;
  /** Local note overrides keyed by `statementLineKey(line, idx)`. */
  notesByKey?: Record<string, string>;
  onNoteChange?: (lineKey: string, notes: string) => void;
}

export function statementLineKey(line: StatementLine, idx: number): string {
  if (typeof line.id === 'string' && line.id.trim()) return line.id.trim();
  const ref = String(line.reference ?? line.document_number ?? line.document_id ?? '').trim();
  return ref ? `${ref}::${idx}` : `line-${idx}`;
}

function looksLikeJobNumberLabel(value?: string): boolean {
  const s = String(value ?? '').trim();
  if (!s) return false;
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(s)) {
    return false;
  }
  if (/^JOB[\s/_-]/i.test(s)) return true;
  if (s.includes('/')) return true;
  return false;
}

/** Display label for Job column / PDF — prefer job number (e.g. JOB/AE/11/26/00024), never truncated UUID. */
export function statementJobLabel(line: StatementLine): string {
  const number =
    typeof line.job_number === 'string' && line.job_number.trim()
      ? line.job_number.trim()
      : '';
  if (number) return number;

  const id =
    typeof line.job_id === 'string' && line.job_id.trim() ? line.job_id.trim() : '';
  if (looksLikeJobNumberLabel(id)) return id;

  // Fallback: parse "Job JOB/AE/…" from description when API only sent UUID job_id.
  const desc = typeof line.description === 'string' ? line.description : '';
  const fromDesc = desc.match(/\bJob\s+([A-Z0-9][A-Z0-9/_-]{4,})/i);
  if (fromDesc?.[1] && looksLikeJobNumberLabel(fromDesc[1])) {
    return fromDesc[1].trim();
  }

  // Do not show truncated UUIDs in the Job column.
  return '';
}

function paymentStatusLabel(status?: string): string {
  if (!status) return '—';
  const s = status.toUpperCase();
  if (s === 'PAID') return 'Paid';
  if (s === 'PROOF_UPLOADED') return 'Proof uploaded';
  if (s === 'UNPAID') return 'Unpaid';
  return status;
}

function paymentStatusTagClass(status?: string): string {
  const s = status?.toUpperCase();
  if (s === 'PAID') {
    return 'bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200';
  }
  if (s === 'PROOF_UPLOADED') {
    return 'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200';
  }
  if (s === 'UNPAID') {
    return 'bg-red-50 text-[var(--color-danger-700)] ring-1 ring-inset ring-red-200';
  }
  return 'bg-[var(--color-neutral-50)] text-[var(--color-neutral-600)]';
}

export function StatementTable({
  lines,
  currencyCode,
  editableNotes = false,
  notesByKey,
  onNoteChange,
}: StatementTableProps) {
  return (
    <Table className="min-w-[1180px]">
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead>Date</TableHead>
          <TableHead>Type</TableHead>
          <TableHead>Reference</TableHead>
          <TableHead>Job</TableHead>
          <TableHead>Description</TableHead>
          <TableHead>Notes</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Debit</TableHead>
          <TableHead>Credit</TableHead>
          <TableHead>Balance</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {lines.length === 0 ? (
          <TableRow>
            <TableCell colSpan={10} className="text-center text-[var(--color-neutral-400)] py-10">
              No statement lines
            </TableCell>
          </TableRow>
        ) : (
          lines.map((line, idx) => {
            const invoiceId =
              typeof line.document_id === 'string' && line.document_id
                ? line.document_id
                : undefined;
            const typeBlob = String(line.type ?? line.reference ?? '');
            const isPurchaseInvoice =
              Boolean(invoiceId) && /purchase/i.test(typeBlob);
            const isSaleInvoice =
              Boolean(invoiceId) &&
              !isPurchaseInvoice &&
              /invoice|sale|ar/i.test(typeBlob);
            const invoiceHref = isPurchaseInvoice
              ? `/purchase-invoices/${invoiceId}`
              : isSaleInvoice
                ? `/invoices/${invoiceId}`
                : null;
            const key = statementLineKey(line, idx);
            const apiNotes =
              typeof line.notes === 'string' && line.notes.trim()
                ? line.notes.trim()
                : '';
            const notesValue =
              notesByKey && Object.prototype.hasOwnProperty.call(notesByKey, key)
                ? notesByKey[key] ?? ''
                : apiNotes;
            const jobLabel = statementJobLabel(line);
            const jobId =
              typeof line.job_id === 'string' && line.job_id.trim()
                ? line.job_id.trim()
                : undefined;
            return (
              <TableRow key={key}>
                <TableCell>{line.date || '—'}</TableCell>
                <TableCell>{line.type || '—'}</TableCell>
                <TableCell mono>
                  {invoiceHref && invoiceId ? (
                    <Link
                      to={invoiceHref}
                      className="text-[var(--color-primary-600)] hover:underline"
                    >
                      {line.reference || line.document_number || invoiceId.slice(0, 8)}
                    </Link>
                  ) : (
                    line.reference || line.document_number || '—'
                  )}
                </TableCell>
                <TableCell mono>
                  {jobLabel && jobId && !looksLikeJobNumberLabel(jobId) ? (
                    <Link
                      to={`/jobs/${jobId}`}
                      className="text-[var(--color-primary-600)] hover:underline"
                      title={jobId}
                    >
                      {jobLabel}
                    </Link>
                  ) : jobLabel ? (
                    jobLabel
                  ) : (
                    <span className="text-xs text-[var(--color-neutral-400)]">—</span>
                  )}
                </TableCell>
                <TableCell>{line.description || '—'}</TableCell>
                <TableCell className="min-w-[16rem] max-w-[22rem] whitespace-normal break-words text-[var(--color-neutral-600)]">
                  <div className="flex flex-col gap-1.5">
                    {editableNotes ? (
                      <textarea
                        className="min-h-[4.5rem] w-full min-w-[14rem] resize-y rounded-sm border border-[var(--fresa-border,#C9D3DF)] bg-white px-2 py-1.5 text-[12px] leading-snug text-[#334155] placeholder:text-[var(--color-neutral-400)] focus:border-[var(--color-primary-500)] focus:outline-none"
                        value={notesValue}
                        placeholder="Add full note for statement / PDF…"
                        maxLength={2000}
                        rows={3}
                        onChange={(e) => onNoteChange?.(key, e.target.value)}
                        aria-label={`Notes for ${line.reference || line.type || 'line'}`}
                      />
                    ) : notesValue ? (
                      <span className="whitespace-pre-wrap break-words text-[12px] leading-snug">
                        {notesValue}
                      </span>
                    ) : null}
                    {line.proof_url || line.proof_id ? (
                      <PaymentProofOpenButton
                        proof={{
                          id: String(line.proof_id || '').trim() || 'proof',
                          invoiceId:
                            typeof line.document_id === 'string'
                              ? line.document_id
                              : undefined,
                          fileUrl:
                            typeof line.proof_url === 'string'
                              ? line.proof_url
                              : undefined,
                          fileName:
                            (typeof line.proof_file_name === 'string' &&
                              line.proof_file_name) ||
                            'invoice-proof',
                          notes: notesValue || undefined,
                        }}
                        viewer="staff"
                        showDownload
                        invoiceId={
                          typeof line.document_id === 'string'
                            ? line.document_id
                            : undefined
                        }
                      />
                    ) : !editableNotes && !notesValue ? (
                      <span className="text-xs text-[var(--color-neutral-400)]">—</span>
                    ) : null}
                  </div>
                </TableCell>
                <TableCell>
                  {line.payment_status ? (
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${paymentStatusTagClass(line.payment_status)}`}
                    >
                      {paymentStatusLabel(line.payment_status)}
                    </span>
                  ) : (
                    <span className="text-xs text-[var(--color-neutral-400)]">—</span>
                  )}
                </TableCell>
                <TableCell mono>
                  {line.debit
                    ? `${currencyCode || ''} ${line.debit.toLocaleString()}`.trim()
                    : '—'}
                </TableCell>
                <TableCell mono>
                  {line.credit
                    ? `${currencyCode || ''} ${line.credit.toLocaleString()}`.trim()
                    : '—'}
                </TableCell>
                <TableCell mono>
                  {line.balance != null
                    ? `${currencyCode || ''} ${line.balance.toLocaleString()}`.trim()
                    : '—'}
                </TableCell>
              </TableRow>
            );
          })
        )}
      </TableBody>
    </Table>
  );
}
