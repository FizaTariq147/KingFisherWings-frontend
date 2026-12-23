import { useState } from 'react';
import { Input } from '@/components/ui/Input';
import { CREDIT_NOTE_STATUS_LABELS } from '@/features/creditNotes/constants/creditNote.constants';
import { useCreditNotes } from '@/features/creditNotes/hooks/useCreditNotes';
import { useDebitNotes } from '@/features/debitNotes/hooks/useDebitNotes';
import { useDebouncedValue } from '@/features/search/hooks/useGlobalSearch';
import type { ReportContextIds } from '../../utils/reportParameterUtils';

type CommercialNotePickerProps = {
  kind: 'credit' | 'debit';
  value: string;
  onChange: (noteId: string) => void;
  /** Narrows the list to the open job or customer. */
  context?: ReportContextIds | null;
};

export function CommercialNotePicker({ kind, value, onChange, context }: CommercialNotePickerProps) {
  const [search, setSearch] = useState('');
  const term = useDebouncedValue(search.trim());
  const params = {
    limit: 50,
    search: term || undefined,
    job_id: context?.job_id,
    party_id: context?.party_id,
  };
  const credit = useCreditNotes(params, { enabled: kind === 'credit' });
  const debit = useDebitNotes(params, { enabled: kind === 'debit' });
  const query = kind === 'credit' ? credit : debit;
  const notes = (
    kind === 'credit'
      ? (credit.data?.creditNotes ?? []).map((n) => ({ ...n, number: n.credit_note_number }))
      : (debit.data?.debitNotes ?? []).map((n) => ({ ...n, number: n.debit_note_number }))
  ).filter((note) => !note.deleted_at);
  const placeholder = query.isLoading
    ? `Loading ${kind} notes…`
    : notes.length
      ? `Select a ${kind} note…`
      : `No ${kind} notes found`;

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <Input
        id={`report-${kind}-note-search`}
        label={`Search ${kind} notes`}
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          // The chosen note may not be in the new list, so it has to be chosen again.
          onChange('');
        }}
        placeholder="Number or customer"
      />
      <div className="space-y-1">
        <label
          className="text-xs font-medium text-[var(--color-neutral-500)]"
          htmlFor={`report-${kind}-note`}
        >
          {kind === 'credit' ? 'Credit note *' : 'Debit note *'}
        </label>
        <select
          id={`report-${kind}-note`}
          className="h-9 w-full rounded-md border border-[var(--color-neutral-200)] bg-white px-3 text-sm"
          value={notes.some((note) => note.id === value) ? value : ''}
          onChange={(e) => onChange(e.target.value)}
          disabled={query.isLoading || !notes.length}
        >
          <option value="">{placeholder}</option>
          {notes.map((note) => (
            <option key={note.id} value={note.id}>
              {[
                note.number || note.invoice_number || 'No number',
                note.party_name,
                note.total_amount != null
                  ? `${note.currency_code ?? ''} ${note.total_amount.toFixed(2)}`.trim()
                  : undefined,
                CREDIT_NOTE_STATUS_LABELS[note.status],
              ]
                .filter(Boolean)
                .join(' · ')}
            </option>
          ))}
        </select>
      </div>
      {query.isError ? (
        <p role="alert" className="text-sm text-[var(--color-danger-600)] sm:col-span-2">
          Could not load {kind} notes. {query.error instanceof Error ? query.error.message : ''}
        </p>
      ) : null}
    </div>
  );
}
