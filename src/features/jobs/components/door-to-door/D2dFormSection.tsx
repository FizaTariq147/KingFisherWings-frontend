import type { ReactNode } from 'react';
import { erpForm } from '@/lib/erpForm';

export function D2dFormSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className={erpForm.section}>
      <header className={erpForm.sectionHeader}>
        <p className={erpForm.sectionTitle}>{title}</p>
        {description ? <p className={erpForm.sectionDesc}>{description}</p> : null}
      </header>
      <div className={erpForm.sectionBody}>{children}</div>
    </section>
  );
}

export function D2dField({
  label,
  children,
  error,
  hint,
}: {
  label: string;
  children: ReactNode;
  error?: string;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className={erpForm.label}>{label}</span>
      {children}
      {hint ? <p className="mt-0.5 text-[11px] text-[var(--color-neutral-500)]">{hint}</p> : null}
      {error ? <p className={erpForm.fieldError}>{error}</p> : null}
    </label>
  );
}

export function D2dCheck({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked?: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="inline-flex items-center gap-2 text-[13px] text-[var(--color-neutral-800)]">
      <input
        type="checkbox"
        className="h-4 w-4 rounded border-[var(--fresa-border,#C9D3DF)]"
        checked={Boolean(checked)}
        onChange={(e) => onChange(e.target.checked)}
      />
      {label}
    </label>
  );
}

export function D2dSummaryBox({
  title,
  rows,
  highlightKey,
}: {
  title: string;
  rows: Array<{ key: string; label: string; value: string | number }>;
  highlightKey?: string;
}) {
  return (
    <div className="rounded-sm border border-[var(--fresa-border,#C9D3DF)] bg-[var(--fresa-page-bg,#F4F6F9)] p-3">
      <p className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-[var(--fresa-header-text,#0A2942)]">
        {title}
      </p>
      <dl className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {rows.map((row) => (
          <div
            key={row.key}
            className={
              row.key === highlightKey
                ? 'rounded-sm border border-amber-300 bg-amber-50 px-2 py-1.5'
                : 'px-1 py-1'
            }
          >
            <dt className="text-[11px] uppercase tracking-wide text-[var(--color-neutral-500)]">
              {row.label}
            </dt>
            <dd
              className={
                row.key === highlightKey
                  ? 'text-[15px] font-semibold text-amber-950'
                  : 'text-[13px] font-medium text-[var(--color-neutral-800)]'
              }
            >
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
