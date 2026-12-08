/**
 * Shared ERP typography — Fresa-inspired continuum chrome.
 */
export const appType = {
  pageTitle: 'text-[17px] font-medium text-[var(--color-neutral-800)]',
  pageSubtitle: 'mt-0.5 text-sm text-[var(--color-neutral-500)]',
  sectionTitle: 'text-[17px] font-medium text-[var(--color-neutral-800)]',
  cardTitle: 'text-sm font-semibold text-[var(--color-neutral-800)]',
  modalTitle: 'text-[17px] font-medium text-[var(--color-neutral-800)]',
  backLink:
    'text-xs font-medium text-[var(--color-neutral-400)] hover:text-[var(--color-neutral-600)] transition-colors',
  body: 'text-sm text-[var(--color-neutral-700)]',
  tableHead:
    'text-left font-semibold text-white px-4 py-2.5 whitespace-nowrap text-sm bg-[var(--color-primary,#0A2942)]',
  listCreateBtn:
    'inline-flex items-center gap-1.5 rounded-sm border border-[var(--btn-create-border,#061B2C)] bg-[var(--btn-create-bg,#0A2942)] px-3 py-1.5 text-[13px] font-medium text-[var(--btn-create-text,#FFFFFF)] transition-colors hover:bg-[var(--btn-create-hover,#163E60)]',
} as const;

export const listShell = {
  page: 'space-y-2.5',
  /** Soft list surface — no outer box border (dividers handle structure). */
  card: 'rounded-md bg-[var(--color-surface)] shadow-none text-[var(--color-neutral-900)]',
  header:
    'flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between px-5 py-3 border-b border-[var(--color-neutral-200)] bg-[var(--color-surface)] text-[var(--color-neutral-900)]',
  toolbar:
    'flex flex-wrap items-center justify-between gap-2 px-5 py-2 border-b border-[var(--color-neutral-200)] bg-[var(--color-surface)] text-[var(--color-neutral-900)]',
  table: 'w-full text-[13px]',
  row: 'border-b border-[var(--color-neutral-200)] hover:bg-[var(--fresa-row-hover,#F5F9FC)]',
  empty: 'text-center py-10 text-[13px] text-[var(--color-neutral-500)]',
} as const;

export const erpTable = {
  th: 'text-left font-semibold text-white px-3 py-2 whitespace-nowrap text-[11px] uppercase tracking-wide border-b border-[var(--fresa-border,#C9D3DF)] bg-[var(--color-primary,#0A2942)]',
  td: 'px-3 py-1.5 text-[13px] text-[var(--color-neutral-700)] align-middle',
  row: 'border-b border-[var(--color-neutral-200)] hover:bg-[var(--fresa-row-hover,#F5F9FC)]',
} as const;
