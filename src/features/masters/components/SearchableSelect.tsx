import { useEffect, useId, useMemo, useRef, useState } from 'react';

export interface SearchableSelectOption {
  value: string;
  label: string;
}

interface SearchableSelectProps {
  name: string;
  label: string;
  value: string;
  options: SearchableSelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string;
  required?: boolean;
  /** When true, a typed UUID that is not in the list is still accepted. */
  allowManualUuid?: boolean;
  /**
   * When true, any non-empty typed value is accepted (pick from list OR write your own).
   * Prefer matching an option by label/value when possible.
   */
  allowManualValue?: boolean;
  emptyMessage?: string;
  hint?: string;
  /** Fired when the typed query changes (for server-side typeahead). */
  onQueryChange?: (query: string) => void;
}

function looksLikeUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value.trim(),
  );
}

/**
 * Combobox: pick from the full option list or type to filter by name/label.
 * Selecting an option stores its `value` (id) — the input always shows the label.
 */
export function SearchableSelect({
  name,
  label,
  value,
  options,
  onChange,
  placeholder = 'Search by name…',
  error,
  required,
  allowManualUuid = false,
  allowManualValue = false,
  emptyMessage = 'No matching options',
  hint,
  onQueryChange,
}: SearchableSelectProps) {
  const listId = useId();
  const inputId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const selected = options.find((o) => o.value === value);
  const [query, setQuery] = useState(selected?.label ?? '');
  const [open, setOpen] = useState(false);
  const queryRef = useRef(query);
  queryRef.current = query;

  // Sync the input from the selected value only when the dropdown is closed.
  // While open (typeahead), options refresh must not wipe the characters being typed.
  // Never surface a raw UUID in the text box — wait for the matching option label.
  useEffect(() => {
    if (open) return;
    const match = options.find((o) => o.value === value);
    if (match) {
      setQuery(match.label);
    } else if (!value) {
      setQuery('');
    } else if (!looksLikeUuid(value)) {
      setQuery(value);
    } else {
      setQuery('');
    }
  }, [value, options, open]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        o.value.toLowerCase().includes(q),
    );
  }, [options, query]);

  const commitQuery = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) {
      onChange('');
      setQuery('');
      return;
    }
    const byLabel = options.find(
      (o) => o.label.toLowerCase() === trimmed.toLowerCase(),
    );
    if (byLabel) {
      onChange(byLabel.value);
      setQuery(byLabel.label);
      return;
    }
    const byValue = options.find(
      (o) => o.value.toLowerCase() === trimmed.toLowerCase(),
    );
    if (byValue) {
      onChange(byValue.value);
      setQuery(byValue.label);
      return;
    }
    if (allowManualUuid && /^[0-9a-f-]{36}$/i.test(trimmed)) {
      onChange(trimmed);
      setQuery(trimmed);
      return;
    }
    if (allowManualValue) {
      onChange(trimmed);
      setQuery(trimmed);
      return;
    }
    // Keep typed text visible but clear invalid selection so validation can catch it.
    onChange('');
    setQuery(trimmed);
  };

  const errorClass = error
    ? 'border-[var(--color-danger-500)] focus:border-[var(--color-danger-500)]'
    : 'border-[var(--color-neutral-200)] focus:border-[var(--color-primary-500)]';

  return (
    <div className="space-y-1" ref={rootRef}>
      <label htmlFor={inputId} className="text-xs font-medium text-[var(--color-neutral-500)]">
        {label}
        {required ? ' *' : ''}
      </label>
      <div className="relative">
        <input
          id={inputId}
          type="text"
          name={name}
          data-field={name}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-invalid={Boolean(error)}
          autoComplete="off"
          className={`h-9 w-full rounded-md border bg-[var(--color-bg,#FFFFFF)] px-3 pr-8 text-sm text-[var(--color-neutral-800)] placeholder:text-[var(--color-neutral-400)] focus:outline-none ${errorClass}`}
          placeholder={placeholder}
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            const next = e.target.value;
            setQuery(next);
            setOpen(true);
            onQueryChange?.(next);
            if (!next.trim()) {
              onChange('');
              return;
            }
            // Clear a prior selection once the user edits away from its label,
            // so a later options refresh does not snap the input back.
            const match = options.find((o) => o.value === value);
            if (match && next !== match.label) {
              onChange('');
            }
          }}
          onBlur={() => {
            // Defer so option click can run first.
            window.setTimeout(() => {
              commitQuery(queryRef.current);
              setOpen(false);
            }, 120);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setOpen(false);
              return;
            }
            if (e.key === 'Enter') {
              e.preventDefault();
              const trimmed = query.trim().toLowerCase();
              const exact = filtered.find(
                (o) =>
                  o.label.toLowerCase() === trimmed ||
                  o.value.toLowerCase() === trimmed,
              );
              if (exact) {
                onChange(exact.value);
                setQuery(exact.label);
                setOpen(false);
                return;
              }
              if (allowManualValue) {
                commitQuery(query);
                setOpen(false);
                return;
              }
              const first = filtered[0];
              if (first) {
                onChange(first.value);
                setQuery(first.label);
                setOpen(false);
              } else {
                commitQuery(query);
                setOpen(false);
              }
            }
          }}
        />
        {(query || value) && (
          <button
            type="button"
            className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--color-neutral-400)] hover:text-[var(--color-neutral-600)]"
            aria-label="Clear"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              onChange('');
              setQuery('');
              onQueryChange?.('');
              setOpen(true);
            }}
          >
            ×
          </button>
        )}
        {open && (
          <ul
            id={listId}
            role="listbox"
            className="kf-search-menu absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-md border border-[var(--color-neutral-200)] bg-[var(--color-bg,#FFFFFF)] py-1 text-[var(--color-neutral-800)] shadow-md"
          >
            {filtered.length === 0 ? (
              <li className="px-3 py-2 text-xs text-[var(--color-neutral-400)]">
                {allowManualValue && query.trim()
                  ? `Press Enter to use “${query.trim()}”`
                  : emptyMessage}
              </li>
            ) : (
              filtered.map((opt) => (
                <li key={opt.value} role="option" aria-selected={opt.value === value}>
                  <button
                    type="button"
                    className={`w-full px-3 py-1.5 text-left text-sm hover:bg-[var(--color-neutral-50)] ${
                      opt.value === value
                        ? 'bg-[var(--color-primary-50)] text-[var(--color-primary-700)]'
                        : 'text-[var(--color-neutral-800)]'
                    }`}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      onChange(opt.value);
                      setQuery(opt.label);
                      setOpen(false);
                    }}
                  >
                    {opt.label}
                  </button>
                </li>
              ))
            )}
          </ul>
        )}
      </div>
      {error && <p className="text-xs text-[var(--color-danger-500)]">{error}</p>}
      {!error && hint ? (
        <p className="text-[11px] text-[var(--color-neutral-400)]">{hint}</p>
      ) : null}
    </div>
  );
}
