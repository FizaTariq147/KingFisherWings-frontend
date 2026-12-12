import type {
  AgingLine,
  PendingJobChargeLine,
  StatementLine,
} from '../types/arApAging.types';

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function str(value: unknown): string | undefined {
  if (value == null) return undefined;
  const s = String(value).trim();
  return s || undefined;
}

function num(value: unknown): number {
  if (value == null || value === '') return 0;
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function pickBucket(r: Record<string, unknown>, keys: string[]): number {
  for (const key of keys) {
    if (key in r) return num(r[key]);
  }
  return 0;
}

const AGING_BUCKET_KEYS = [
  'current',
  'days_1_30',
  'days_31_60',
  'days_61_90',
  'days_over_90',
] as const;

function labelToBucketKey(label: string): (typeof AGING_BUCKET_KEYS)[number] | null {
  const normalized = label.toLowerCase().replace(/\s+/g, '');
  if (/^current|notdue|0/.test(normalized)) return 'current';
  if (/1.?30|1–30|1-30/.test(normalized)) return 'days_1_30';
  if (/31.?60|31–60|31-60/.test(normalized)) return 'days_31_60';
  if (/61.?90|61–90|61-90/.test(normalized)) return 'days_61_90';
  if (/90|over/.test(normalized)) return 'days_over_90';
  return null;
}

const EMPTY_AGING_TOTALS: AgingLine = {
  current: 0,
  days_1_30: 0,
  days_31_60: 0,
  days_61_90: 0,
  days_over_90: 0,
  total: 0,
};

function agingLineFromBucketsArray(raw: unknown): AgingLine | null {
  if (!Array.isArray(raw) || !raw.length) return null;
  const line: AgingLine = { ...EMPTY_AGING_TOTALS };
  for (const item of raw) {
    const r = asRecord(item);
    if (!r) continue;
    const amount = num(r.amount) || num(r.balance) || num(r.total) || num(r.value);
    const key =
      (str(r.key) as (typeof AGING_BUCKET_KEYS)[number] | undefined) ??
      labelToBucketKey(str(r.label) ?? str(r.bucket) ?? str(r.name) ?? '');
    if (key && AGING_BUCKET_KEYS.includes(key)) {
      line[key] += amount;
    }
  }
  const bucketSum = AGING_BUCKET_KEYS.reduce((sum, key) => sum + line[key], 0);
  if (bucketSum <= 0) return null;
  line.total = bucketSum;
  return line;
}

function agingLineFromRecord(r: Record<string, unknown>): AgingLine | null {
  const bucketsArray = Array.isArray(r.buckets)
    ? agingLineFromBucketsArray(r.buckets)
    : Array.isArray(r.aging)
      ? agingLineFromBucketsArray(r.aging)
      : null;
  const nestedAmounts = asRecord(r.amounts);
  const nestedLine =
    bucketsArray ?? (nestedAmounts ? agingLineFromRecord(nestedAmounts) : null);

  const party_id = str(r.party_id) ?? str(r.id);
  const party_name = str(r.party_name) ?? str(r.name);
  const current = pickBucket(r, [
    'current',
    'bucket_current',
    'not_due',
    'days_0',
    'current_amount',
    'amount_current',
  ]);
  const days_1_30 = pickBucket(r, [
    'days_1_30',
    'days1_30',
    'bucket_1_30',
    'age_1_30',
    '1_30',
    'amount_1_30',
  ]);
  const days_31_60 = pickBucket(r, [
    'days_31_60',
    'days31_60',
    'bucket_31_60',
    'age_31_60',
    '31_60',
    'amount_31_60',
  ]);
  const days_61_90 = pickBucket(r, [
    'days_61_90',
    'days61_90',
    'bucket_61_90',
    'age_61_90',
    '61_90',
    'amount_61_90',
  ]);
  const days_over_90 = pickBucket(r, [
    'days_over_90',
    'days90_plus',
    'over_90',
    'bucket_over_90',
    'age_over_90',
    '90_plus',
    'days_90_plus',
    'amount_over_90',
  ]);
  const bucketSum =
    (nestedLine?.current ?? current) +
    (nestedLine?.days_1_30 ?? days_1_30) +
    (nestedLine?.days_31_60 ?? days_31_60) +
    (nestedLine?.days_61_90 ?? days_61_90) +
    (nestedLine?.days_over_90 ?? days_over_90);
  const total =
    num(r.total) ||
    num(r.total_outstanding) ||
    num(r.outstanding) ||
    num(r.balance) ||
    nestedLine?.total ||
    bucketSum;

  if (!party_id && !party_name && total === 0 && bucketSum === 0) return null;

  return {
    party_id,
    party_name,
    party_code: str(r.party_code) ?? str(r.code),
    currency_code: str(r.currency_code)?.toUpperCase(),
    current: nestedLine?.current ?? current,
    days_1_30: nestedLine?.days_1_30 ?? days_1_30,
    days_31_60: nestedLine?.days_31_60 ?? days_31_60,
    days_61_90: nestedLine?.days_61_90 ?? days_61_90,
    days_over_90: nestedLine?.days_over_90 ?? days_over_90,
    total,
  };
}

export function normalizeAgingLine(raw: unknown): AgingLine | null {
  const r = asRecord(raw);
  if (!r) return null;
  return agingLineFromRecord(r);
}

/**
 * Running-balance delta for one statement line.
 * AR (receivable): debit − credit → positive = customer owes us.
 * AP (payable): credit − debit → positive = we owe the vendor.
 * Debit/Credit columns stay in double-entry form; only the Balance sign flips for AP UX.
 */
export function statementBalanceDelta(
  line: Pick<StatementLine, 'debit' | 'credit'>,
  side: 'AR' | 'AP',
): number {
  const debit = line.debit ?? 0;
  const credit = line.credit ?? 0;
  return side === 'AP' ? credit - debit : debit - credit;
}

/**
 * Align a party aging row to statement ledger closing.
 * AR: Σ debit − credit; AP: Σ credit − debit (positive = amount owed).
 * Keeps bucket proportions; used when aging understates vs statement.
 */
export function scaleAgingLineToClosing(line: AgingLine, closing: number): AgingLine {
  if (!Number.isFinite(closing)) return line;
  const bucketSum = AGING_BUCKET_KEYS.reduce((sum, key) => sum + (line[key] || 0), 0);
  const oldTotal = line.total || bucketSum;
  if (Math.abs(oldTotal - closing) < 0.005 && Math.abs(bucketSum - closing) < 0.005) {
    return { ...line, total: closing };
  }

  if (bucketSum <= 0.005) {
    return {
      ...line,
      current: closing,
      days_1_30: 0,
      days_31_60: 0,
      days_61_90: 0,
      days_over_90: 0,
      total: closing,
    };
  }

  const scale = closing / bucketSum;
  const next: AgingLine = { ...line };
  let allocated = 0;
  let maxKey: (typeof AGING_BUCKET_KEYS)[number] = AGING_BUCKET_KEYS[0];
  for (const key of AGING_BUCKET_KEYS) {
    const scaled = Math.round((line[key] || 0) * scale * 100) / 100;
    next[key] = scaled;
    allocated += scaled;
    if ((line[key] || 0) >= (line[maxKey] || 0)) maxKey = key;
  }
  next[maxKey] = Math.round(((next[maxKey] || 0) + (closing - allocated)) * 100) / 100;
  next.total = closing;
  return next;
}

/** Sum bucket totals from API totals row or party lines. */
export function computeAgingTotals(
  report?: Pick<{ lines: AgingLine[]; totals?: AgingLine }, 'lines' | 'totals'>,
): AgingLine {
  if (!report) return { ...EMPTY_AGING_TOTALS };

  const fromLines = report.lines.length
    ? report.lines.reduce(
        (acc, line) => ({
          current: acc.current + line.current,
          days_1_30: acc.days_1_30 + line.days_1_30,
          days_31_60: acc.days_31_60 + line.days_31_60,
          days_61_90: acc.days_61_90 + line.days_61_90,
          days_over_90: acc.days_over_90 + line.days_over_90,
          total: acc.total + (line.total || 0),
        }),
        { ...EMPTY_AGING_TOTALS },
      )
    : null;

  const lineBucketSum = fromLines
    ? fromLines.current +
      fromLines.days_1_30 +
      fromLines.days_31_60 +
      fromLines.days_61_90 +
      fromLines.days_over_90
    : 0;

  if (fromLines && lineBucketSum > 0) {
    const headerTotal = report.totals?.total ?? 0;
    return {
      ...fromLines,
      total: Math.max(fromLines.total, headerTotal, lineBucketSum),
      currency_code:
        report.totals?.currency_code ??
        report.lines.find((line) => line.currency_code)?.currency_code,
    };
  }

  if (report.totals) {
    const t = report.totals;
    const bucketSum =
      t.current + t.days_1_30 + t.days_31_60 + t.days_61_90 + t.days_over_90;
    return {
      ...t,
      total: t.total || bucketSum,
    };
  }

  if (fromLines) return fromLines;

  return { ...EMPTY_AGING_TOTALS };
}

/** Bucket values for charts; falls back to a single segment when only total exists. */
export function resolveAgingBucketValues(totals: AgingLine): number[] {
  const values = AGING_BUCKET_KEYS.map((key) => Number(totals[key] ?? 0));
  const bucketSum = values.reduce((sum, value) => sum + value, 0);
  const total = totals.total || bucketSum;
  if (bucketSum <= 0 && total > 0) return [total, 0, 0, 0, 0];
  return values;
}

function unwrapAgingPayload(raw: unknown): unknown {
  const envelope = asRecord(raw);
  if (!envelope) return raw;
  const nested = asRecord(envelope.data);
  if (
    nested &&
    (nested.lines ||
      nested.rows ||
      nested.parties ||
      nested.totals ||
      nested.summary ||
      nested.current != null ||
      nested.total_outstanding != null ||
      Array.isArray(nested.buckets))
  ) {
    return {
      ...nested,
      as_of: nested.as_of ?? envelope.as_of,
    };
  }
  return raw;
}

function bucketOnlyTotals(raw: unknown): AgingLine | undefined {
  const line = normalizeAgingLine(raw);
  if (!line) return undefined;
  const bucketSum =
    line.current + line.days_1_30 + line.days_31_60 + line.days_61_90 + line.days_over_90;
  if (bucketSum <= 0 && line.total <= 0) return undefined;
  return line;
}

function unwrapAgingRows(raw: unknown): unknown[] {
  if (Array.isArray(raw)) return raw;
  const envelope = asRecord(raw);
  if (!envelope) return [];
  const named =
    (Array.isArray(envelope.rows) && envelope.rows) ||
    (Array.isArray(envelope.items) && envelope.items) ||
    (Array.isArray(envelope.parties) && envelope.parties) ||
    (Array.isArray(envelope.lines) && envelope.lines) ||
    (Array.isArray(envelope.customers) && envelope.customers) ||
    (Array.isArray(envelope.data) && envelope.data) ||
    (Array.isArray(envelope.results) && envelope.results);
  if (named) return named;
  const nested = asRecord(envelope.data);
  if (nested) {
    return (
      (Array.isArray(nested.rows) && nested.rows) ||
      (Array.isArray(nested.items) && nested.items) ||
      (Array.isArray(nested.parties) && nested.parties) ||
      (Array.isArray(nested.customers) && nested.customers) ||
      (Array.isArray(nested.lines) && nested.lines) ||
      []
    );
  }
  return [];
}

export function normalizeAgingReport(raw: unknown): {
  as_of?: string;
  lines: AgingLine[];
  totals?: AgingLine;
} {
  const payload = unwrapAgingPayload(raw);
  const envelope = asRecord(payload);
  const as_of = str(envelope?.as_of) ?? str(envelope?.as_of_date) ?? str(envelope?.date);
  const rows = unwrapAgingRows(payload);
  const lines = rows.map(normalizeAgingLine).filter((l): l is AgingLine => Boolean(l));

  const totalsRaw =
    envelope?.totals ?? envelope?.summary ?? envelope?.total_row ?? envelope?.grand_total;
  let totals = totalsRaw ? normalizeAgingLine(totalsRaw) ?? undefined : undefined;

  if (!totals) {
    totals =
      agingLineFromBucketsArray(envelope?.buckets) ??
      agingLineFromBucketsArray(envelope?.aging) ??
      bucketOnlyTotals(envelope) ??
      bucketOnlyTotals(asRecord(envelope?.data)) ??
      undefined;
  }

  if (!totals && lines.length) {
    totals = computeAgingTotals({ lines });
    totals.party_name = 'Totals';
  }

  return { as_of, lines, totals: totals ?? undefined };
}

function firstStr(r: Record<string, unknown>, keys: string[]): string | undefined {
  for (const key of keys) {
    const value = str(r[key]);
    if (value) return value;
  }
  return undefined;
}

function isLikelyUuid(value?: string): boolean {
  return Boolean(
    value &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        value,
      ),
  );
}

function looksLikeBareStatus(value?: string): boolean {
  if (!value) return false;
  return /^(draft|posted|paid|partial(?:ly)?(?:\s*paid)?|unpaid|cancelled|canceled|void|open|closed|pending|approved|received|allocated)$/i.test(
    value.trim().replace(/[_-]+/g, ' '),
  );
}

/** Generic type labels (e.g. API description "Receipt") — not real narration. */
function looksLikeGenericDocLabel(value?: string): boolean {
  if (!value) return false;
  return /^(receipt|payment|allocation|sales invoice|purchase invoice|customer invoice|invoice|credit note|debit note|voucher)$/i.test(
    value.trim().replace(/[_-]+/g, ' '),
  );
}

/** True when Description is empty or only a generic doc label like "Receipt". */
export function isWeakStatementDescription(desc?: string | null): boolean {
  const trimmed = String(desc ?? '').trim();
  if (!trimmed) return true;
  const head = trimmed.split(/[·|,—–-]/)[0]?.trim() ?? trimmed;
  if (looksLikeGenericDocLabel(head)) return true;
  if (/^(receipt|payment)(\s|$)/i.test(trimmed)) return true;
  return false;
}

type StatementPaymentEnrichment = {
  notes?: string;
  proof_id?: string;
  proof_url?: string;
  proof_file_name?: string;
  invoice_id?: string;
};

function usableProofNote(value?: string): string | undefined {
  const notes = String(value ?? '').trim();
  if (!notes || looksLikeGenericDocLabel(notes) || looksLikeBareStatus(notes)) {
    return undefined;
  }
  return notes;
}

/**
 * Overlay payment-proof / mark-paid notes + proof file onto statement lines
 * (RECEIPT/PAYMENT by payment id/ref, and matching invoice rows by invoice_id).
 * Notes land in the Notes column; Description still gets a readable fallback.
 */
export function applyPaymentProofNotesToStatementLines(
  lines: StatementLine[],
  payments: Array<{
    id?: string;
    reference?: string;
    notes?: string;
    invoice_id?: string;
    proof_id?: string;
    proof_url?: string;
    proof_file_name?: string;
  }>,
): StatementLine[] {
  if (!lines.length || !payments.length) return lines;

  const byPaymentId = new Map<string, StatementPaymentEnrichment>();
  const byRef = new Map<string, StatementPaymentEnrichment>();
  const byInvoiceId = new Map<string, StatementPaymentEnrichment>();

  for (const pay of payments) {
    const notes = usableProofNote(pay.notes);
    const proof_id = String(pay.proof_id ?? '').trim() || undefined;
    const proof_url = String(pay.proof_url ?? '').trim() || undefined;
    const proof_file_name =
      String(pay.proof_file_name ?? '').trim() || undefined;
    if (!notes && !proof_id && !proof_url) continue;
    const enrichment: StatementPaymentEnrichment = {
      notes,
      proof_id,
      proof_url,
      proof_file_name,
      invoice_id: String(pay.invoice_id ?? '').trim() || undefined,
    };
    if (pay.id?.trim()) byPaymentId.set(pay.id.trim(), enrichment);
    const ref = pay.reference?.trim().toUpperCase();
    if (ref) byRef.set(ref, enrichment);
    if (enrichment.invoice_id) byInvoiceId.set(enrichment.invoice_id, enrichment);
  }
  if (!byPaymentId.size && !byRef.size && !byInvoiceId.size) return lines;

  return lines.map((line) => {
    const type = String(line.type ?? '');
    const isReceiptOrPayment = /receipt|payment|allocation/i.test(type);
    const isInvoice = /invoice|sale|purchase|ar|ap/i.test(type);

    let enrichment: StatementPaymentEnrichment | undefined;
    if (isReceiptOrPayment) {
      enrichment =
        (line.document_id && byPaymentId.get(String(line.document_id))) ||
        (line.id && byPaymentId.get(String(line.id))) ||
        (line.reference &&
          byRef.get(String(line.reference).trim().toUpperCase())) ||
        (line.document_number &&
          byRef.get(String(line.document_number).trim().toUpperCase())) ||
        undefined;
    }
    if (!enrichment && isInvoice) {
      const invoiceKey =
        String(line.document_id ?? '').trim() ||
        String(line.id ?? '').trim() ||
        '';
      if (invoiceKey) enrichment = byInvoiceId.get(invoiceKey);
    }
    if (!enrichment) return line;

    let next: StatementLine = { ...line };
    if (enrichment.notes) {
      const existingNotes = String(line.notes ?? '').trim();
      if (!existingNotes) {
        next = { ...next, notes: enrichment.notes };
      } else if (
        !existingNotes.toLowerCase().includes(enrichment.notes.toLowerCase())
      ) {
        next = { ...next, notes: `${existingNotes} · ${enrichment.notes}` };
      }

      const current = String(line.description ?? '').trim();
      if (!current.toLowerCase().includes(enrichment.notes.toLowerCase())) {
        if (isWeakStatementDescription(current)) {
          next = { ...next, description: enrichment.notes };
        } else if (current) {
          // Keep description as-is when Notes column carries the mark-paid note.
        } else {
          next = { ...next, description: enrichment.notes };
        }
      }
    }

    if (enrichment.proof_id && !next.proof_id) {
      next = { ...next, proof_id: enrichment.proof_id };
    }
    if (enrichment.proof_url && !next.proof_url) {
      next = { ...next, proof_url: enrichment.proof_url };
    }
    if (enrichment.proof_file_name && !next.proof_file_name) {
      next = { ...next, proof_file_name: enrichment.proof_file_name };
    }
    return next;
  });
}

/**
 * Notes from payment-proof upload (mark-paid / proof attach).
 * Prefer these on RECEIPT lines in the AR statement Description column.
 */
function paymentProofNotes(r: Record<string, unknown>): string | undefined {
  const top = firstStr(r, [
    'proof_notes',
    'proofNotes',
    'payment_proof_notes',
    'paymentProofNotes',
    'notes',
    'note',
    'remarks',
    'memo',
  ]);
  if (top && !looksLikeBareStatus(top) && !looksLikeGenericDocLabel(top)) return top;

  const nestedCandidates: Array<Record<string, unknown> | null> = [
    asRecord(r.payment_proof),
    asRecord(r.paymentProof),
    asRecord(r.proof),
    asRecord(r.latest_proof),
    asRecord(r.latestProof),
  ];
  for (const key of ['payment_proofs', 'proofs', 'attachments']) {
    const list = r[key];
    if (Array.isArray(list) && list.length) {
      nestedCandidates.push(asRecord(list[0]));
    }
  }
  for (const nested of nestedCandidates) {
    if (!nested) continue;
    const n = firstStr(nested, [
      'notes',
      'note',
      'remarks',
      'memo',
      'description',
      'narration',
      'review_notes',
      'reviewNotes',
    ]);
    if (n && !looksLikeBareStatus(n) && !looksLikeGenericDocLabel(n)) return n;
  }
  return undefined;
}

/** Only coerce primitives — avoid String(object) → "[object Object]". */
function strPrimitive(value: unknown): string | undefined {
  if (value == null) return undefined;
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    const s = String(value).trim();
    return s || undefined;
  }
  return undefined;
}

const NARRATIVE_KEYS = [
  // Prefer proof / user notes over a generic API description like "Receipt".
  'notes',
  'note',
  'proof_notes',
  'proofNotes',
  'payment_proof_notes',
  'paymentProofNotes',
  'remarks',
  'memo',
  'narration',
  'particulars',
  'particular',
  'description',
  'charge_description',
  'chargeDescription',
  'internal_notes',
  'internalNotes',
  'details',
  'detail',
  'text',
  'comment',
  'line_description',
  'lineDescription',
  'transaction_description',
  'transactionDescription',
  'statement_description',
  'statementDescription',
  'voucher_narration',
  'voucherNarration',
  'gl_description',
  'glDescription',
] as const;

const CHARGE_LABEL_KEYS = [
  'charge_name',
  'chargeName',
  'charge_code_name',
  'chargeCodeName',
  'charge_code',
  'chargeCode',
  'name',
] as const;

function narrativeFromRecord(
  r: Record<string, unknown>,
  opts: { includeChargeLabels?: boolean } = {},
): string | undefined {
  for (const key of NARRATIVE_KEYS) {
    const value = strPrimitive(r[key]);
    // Skip status and generic labels (e.g. description: "Receipt") so notes can win.
    if (
      value &&
      !looksLikeBareStatus(value) &&
      !looksLikeGenericDocLabel(value)
    ) {
      return value;
    }
  }
  if (opts.includeChargeLabels) {
    for (const key of CHARGE_LABEL_KEYS) {
      const value = strPrimitive(r[key]);
      if (
        value &&
        !looksLikeBareStatus(value) &&
        !looksLikeGenericDocLabel(value) &&
        !isLikelyUuid(value)
      ) {
        return value;
      }
    }
  }
  const nested =
    asRecord(r.charge) ??
    asRecord(r.charge_code_ref) ??
    asRecord(r.chargeCodeRef) ??
    asRecord(r.charge_master) ??
    asRecord(r.chargeMaster);
  if (nested) {
    const fromNested = narrativeFromRecord(nested, { includeChargeLabels: true });
    if (fromNested) return fromNested;
  }
  return undefined;
}

function narrativeFromLineItems(r: Record<string, unknown>): string | undefined {
  // BE may expose remarks ?? firstLine.description as a single nested object.
  for (const key of ['first_line', 'firstLine', 'first_invoice_line', 'firstInvoiceLine']) {
    const nested = asRecord(r[key]);
    if (!nested) continue;
    const d = narrativeFromRecord(nested, { includeChargeLabels: true });
    if (d) return d;
  }
  for (const key of ['lines', 'line_items', 'lineItems', 'items', 'charges', 'invoice_lines', 'invoiceLines']) {
    const list = r[key];
    if (!Array.isArray(list) || !list.length) continue;
    const parts: string[] = [];
    for (const item of list) {
      const row = asRecord(item);
      if (!row) continue;
      const d = narrativeFromRecord(row, { includeChargeLabels: true });
      if (d && !parts.includes(d)) parts.push(d);
    }
    if (parts.length) return parts.join(', ');
  }
  return undefined;
}

function pickNarrative(r: Record<string, unknown>): string | undefined {
  // Prefer BE statement description (remarks ?? first line), then other narrative keys.
  // Nested `charge` labels are still resolved inside narrativeFromRecord;
  // do not treat root `name` (often party/invoice title) as narration.
  return narrativeFromRecord(r, { includeChargeLabels: false }) ?? narrativeFromLineItems(r);
}

function pickPendingChargeDescription(r: Record<string, unknown>): string | undefined {
  return narrativeFromRecord(r, { includeChargeLabels: true });
}

function humanizeToken(value?: string): string | undefined {
  if (!value) return undefined;
  return value.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim() || undefined;
}

function formatStatusLabel(status?: string): string | undefined {
  const label = humanizeToken(status);
  return label ? `Status ${label}` : undefined;
}

function isCreditNoteType(type?: string): boolean {
  if (!type) return false;
  return /credit.?note|cn\b/i.test(type);
}

function docKindLabel(type?: string, side: 'AR' | 'AP' = 'AR'): string | undefined {
  if (!type) return undefined;
  if (isCreditNoteType(type)) return 'Credit note';
  if (/debit.?note/i.test(type)) return 'Debit note';
  if (/receipt/i.test(type)) return 'Receipt';
  if (/payment|allocation/i.test(type)) return side === 'AR' ? 'Receipt' : 'Payment';
  if (/customer.?invoice|sales.?invoice|invoice|sales|purchase/i.test(type)) {
    return side === 'AP' ? 'Purchase invoice' : 'Sales invoice';
  }
  return humanizeToken(type);
}

function allocationReferences(r: Record<string, unknown>): string | undefined {
  const single = firstStr(r, [
    'invoice_number',
    'against_invoice',
    'against_reference',
    'allocated_to',
    'allocation_reference',
    'document_number',
  ]);
  if (single) return single;

  const lists = [r.allocations, r.applied_to, r.applications, r.invoices];
  const numbers: string[] = [];
  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      const row = asRecord(item);
      if (!row) continue;
      const ref = firstStr(row, [
        'invoice_number',
        'number',
        'document_number',
        'reference',
        'payment_number',
      ]);
      if (ref && !numbers.includes(ref)) numbers.push(ref);
    }
  }
  return numbers.length ? numbers.join(', ') : undefined;
}

/**
 * Prefer exact API narrative (description / narration / remarks / charge_description /
 * line items). If those are absent (common on CUSTOMER_INVOICE headers), compose from
 * type + job/LPO/due/method so the Description column is never blank.
 */
function buildStatementDescription(
  r: Record<string, unknown>,
  opts: { side?: 'AR' | 'AP'; kind?: 'invoice' | 'payment' | 'line' } = {},
): string | undefined {
  const side = opts.side ?? 'AR';
  const type =
    firstStr(r, ['type', 'document_type', 'invoice_type', 'payment_type']) ??
    (opts.kind === 'payment' ? 'PAYMENT' : opts.kind === 'invoice' ? 'INVOICE' : undefined);

  const kind =
    opts.kind ??
    (type && /payment|receipt|allocation/i.test(type)
      ? 'payment'
      : type && /invoice|credit.?note|debit.?note|sales|purchase/i.test(type)
        ? 'invoice'
        : 'line');

  // Receipt / payment-proof notes belong in Description (not the generic "Receipt" label).
  const proofNotes =
    kind === 'payment' || (type != null && /payment|receipt|allocation/i.test(type))
      ? paymentProofNotes(r)
      : undefined;
  const narrative = proofNotes ?? pickNarrative(r);

  const parts: string[] = [];
  if (narrative) {
    parts.push(narrative);
  } else {
    const label =
      docKindLabel(type, side) ??
      (kind === 'payment' ? (side === 'AR' ? 'Receipt' : 'Payment') : undefined);
    if (label) parts.push(label);
  }

  const lpo = firstStr(r, ['lpo_number', 'lpoNumber', 'lpo', 'po_number', 'purchase_order']);
  if (lpo) parts.push(`LPO ${lpo}`);

  const job = firstStr(r, [
    'job_number',
    'jobNumber',
    'job_no',
    'job_ref',
    'job_reference',
    'hawb',
    'mawb',
    'bl_number',
  ]);
  if (job) parts.push(`Job ${job}`);
  else {
    const jobId = firstStr(r, ['job_id', 'jobId']);
    if (jobId && !isLikelyUuid(jobId)) parts.push(`Job ${jobId}`);
  }

  if (kind === 'invoice' || kind === 'line') {
    const due = firstStr(r, ['due_date', 'dueDate']);
    if (due) parts.push(`Due ${due}`);

    const total = num(r.total_amount) || num(r.totalAmount) || num(r.amount);
    const paid =
      num(r.paid_amount) || num(r.amount_paid) || num(r.paidAmount) || num(r.paid);
    const remaining =
      num(r.balance_due) ||
      num(r.outstanding_balance) ||
      num(r.outstandingBalance) ||
      (total > 0 && paid >= 0 ? Math.max(0, total - paid) : 0);
    if (paid > 0) parts.push(`Paid ${paid}`);
    if (remaining > 0) parts.push(`Remaining ${remaining}`);
  }

  if (kind === 'payment' || kind === 'line') {
    const method = humanizeToken(
      firstStr(r, [
        'payment_method',
        'paymentMethod',
        'method',
        'mode',
        'payment_mode',
        'instrument',
      ]),
    );
    if (method) parts.push(method);

    const bank = firstStr(r, ['bank_name', 'bankName', 'bank', 'account_name']);
    if (bank) parts.push(bank);

    const cheque = firstStr(r, [
      'cheque_number',
      'check_number',
      'cheque_no',
      'instrument_number',
    ]);
    if (cheque) parts.push(`Cheque ${cheque}`);

    const against = allocationReferences(r);
    if (against) parts.push(`Against ${against}`);
  }

  // Status only when we have no narrative (avoid "POSTED" as the whole description).
  if (!narrative) {
    const statusPart = formatStatusLabel(firstStr(r, ['status']));
    if (statusPart) parts.push(statusPart);
  }

  const seen = new Set<string>();
  const unique = parts.filter((part) => {
    const key = part.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return unique.length ? unique.join(' · ') : undefined;
}

function normalizeArPaymentStatus(raw: unknown): string | undefined {
  const s = str(raw)?.toUpperCase().replace(/\s+/g, '_');
  if (!s) return undefined;
  if (s === 'UNPAID' || s === 'PROOF_UPLOADED' || s === 'PAID') return s;
  if (/proof/.test(s)) return 'PROOF_UPLOADED';
  if (/paid|settled/.test(s)) return 'PAID';
  if (/unpaid|open|due|outstanding/.test(s)) return 'UNPAID';
  return s;
}

/** Pick statement line notes from common AR/AP payload keys. */
function pickStatementNotes(r: Record<string, unknown>): string | undefined {
  return (
    str(r.notes) ??
    str(r.note) ??
    str(r.remarks) ??
    str(r.remark) ??
    str(r.memo) ??
    str(r.comment) ??
    str(r.line_notes) ??
    str(r.narrative)
  );
}

/** Human job refs look like JOB/AE/11/26/00024 — never treat those as UUIDs. */
function looksLikeJobNumber(value?: string): boolean {
  const s = String(value ?? '').trim();
  if (!s || isLikelyUuid(s)) return false;
  // JOB/…, JOB-…, or any slash-separated ops number
  if (/^JOB[\s/_-]/i.test(s)) return true;
  if (s.includes('/')) return true;
  return false;
}

/** Pick job id / number from common AR/AP payload keys (incl. nested `job`). */
function pickStatementJob(r: Record<string, unknown>): {
  job_id?: string;
  job_number?: string;
} {
  const nested =
    asRecord(r.job) ??
    asRecord(r.Job) ??
    asRecord(r.job_detail) ??
    asRecord(r.jobDetail);

  let job_number =
    str(r.job_number) ??
    str(r.jobNumber) ??
    str(r.job_no) ??
    str(r.jobNo) ??
    str(r.job_ref) ??
    str(r.job_reference) ??
    str(r.jobReference) ??
    str(r.job_display_number) ??
    str(r.jobDisplayNumber) ??
    str(nested?.job_number) ??
    str(nested?.jobNumber) ??
    str(nested?.job_no) ??
    str(nested?.number) ??
    str(nested?.ref) ??
    str(nested?.reference);

  let job_id =
    str(r.job_id) ??
    str(r.jobId) ??
    str(nested?.id) ??
    str(nested?.job_id) ??
    str(nested?.jobId);

  // Some payloads put the display number in job_id / jobId.
  if (!job_number && looksLikeJobNumber(job_id)) {
    job_number = job_id;
    job_id = undefined;
  }
  // Nested job may only expose a non-UUID code as `id`.
  if (!job_number && looksLikeJobNumber(str(nested?.id))) {
    job_number = str(nested?.id);
  }
  // Description often already embeds "Job JOB/AE/…" when API omitted job_number.
  if (!job_number) {
    const fromDesc = String(
      r.description ?? r.statement_description ?? r.narration ?? '',
    ).match(/\bJob\s+([A-Z0-9][A-Z0-9/_-]{4,})/i);
    if (fromDesc?.[1] && !isLikelyUuid(fromDesc[1])) {
      job_number = fromDesc[1].trim();
    }
  }

  return {
    job_id: job_id && isLikelyUuid(job_id) ? job_id : job_id || undefined,
    job_number: job_number || undefined,
  };
}

/** Pick payment-proof file refs from statement / invoice / payment payloads. */
function pickStatementProof(r: Record<string, unknown>): {
  proof_id?: string;
  proof_url?: string;
  proof_file_name?: string;
} {
  const nested =
    asRecord(r.payment_proof) ??
    asRecord(r.paymentProof) ??
    asRecord(r.proof) ??
    asRecord(r.latest_proof) ??
    asRecord(r.latestProof);
  const list =
    (Array.isArray(r.payment_proofs) && r.payment_proofs[0]) ||
    (Array.isArray(r.proofs) && r.proofs[0]) ||
    null;
  const fromList = asRecord(list);
  const src = nested ?? fromList;
  return {
    proof_id:
      str(r.proof_id) ??
      str(r.proofId) ??
      str(r.payment_proof_id) ??
      str(src?.id) ??
      undefined,
    proof_url:
      str(r.proof_url) ??
      str(r.proofUrl) ??
      str(r.proof_file_url) ??
      str(r.file_url) ??
      str(src?.file_url) ??
      str(src?.fileUrl) ??
      str(src?.url) ??
      str(src?.download_url) ??
      undefined,
    proof_file_name:
      str(r.proof_file_name) ??
      str(r.proof_filename) ??
      str(r.file_name) ??
      str(src?.file_name) ??
      str(src?.fileName) ??
      str(src?.name) ??
      undefined,
  };
}

export function normalizeStatementLine(
  raw: unknown,
  side: 'AR' | 'AP' = 'AR',
): StatementLine | null {
  const r = asRecord(raw);
  if (!r) return null;
  const job = pickStatementJob(r);
  const proof = pickStatementProof(r);
  return {
    ...r,
    id: str(r.id),
    date:
      str(r.date) ??
      str(r.transaction_date) ??
      str(r.doc_date) ??
      str(r.invoice_date) ??
      str(r.payment_date),
    type:
      str(r.type) ??
      str(r.document_type) ??
      str(r.invoice_type) ??
      str(r.payment_type),
    reference:
      str(r.reference) ??
      str(r.reference_number) ??
      str(r.number) ??
      str(r.invoice_number) ??
      str(r.payment_number),
    description: buildStatementDescription(r, { side, kind: 'line' }),
    notes: pickStatementNotes(r),
    job_id: job.job_id,
    job_number: job.job_number,
    proof_id: proof.proof_id,
    proof_url: proof.proof_url,
    proof_file_name: proof.proof_file_name,
    debit: num(r.debit) || num(r.debit_amount),
    credit: num(r.credit) || num(r.credit_amount),
    balance: num(r.balance) || num(r.running_balance),
    document_id: str(r.document_id) ?? str(r.invoice_id) ?? str(r.payment_id) ?? str(r.id),
    document_number: str(r.document_number) ?? str(r.invoice_number) ?? str(r.payment_number),
    payment_status:
      normalizeArPaymentStatus(
        r.payment_status ?? r.ar_status ?? r.ar_payment_status ?? r.status,
      ) ||
      (() => {
        const balance = num(r.balance) ?? num(r.balance_due) ?? num(r.outstanding_balance);
        const paid = num(r.paid_amount) ?? num(r.paidAmount);
        const total = num(r.total_amount) ?? num(r.amount);
        if (balance != null && balance <= 0) return 'PAID';
        if (paid != null && total != null && total > 0 && paid >= total) return 'PAID';
        if (
          r.proof_uploaded === true ||
          r.has_payment_proof === true ||
          Boolean(str(r.proof_id) || str(r.proof_url))
        ) {
          return 'PROOF_UPLOADED';
        }
        // Receipt / payment credit lines are settled payments.
        if (/receipt|payment|credit/i.test(String(r.type ?? r.document_type ?? ''))) {
          return 'PAID';
        }
        return undefined;
      })(),
  };
}

export function normalizePendingJobCharge(raw: unknown): PendingJobChargeLine | null {
  const r = asRecord(raw);
  if (!r) return null;
  const charge_id =
    str(r.charge_id) ?? str(r.job_charge_id) ?? str(r.id) ?? str(r.chargeId);
  if (!charge_id) return null;
  const sideRaw = (str(r.side) ?? str(r.charge_side) ?? str(r.chargeSide))?.toUpperCase();
  const side: PendingJobChargeLine['side'] =
    sideRaw === 'COST' || sideRaw === 'SALE'
      ? sideRaw
      : num(r.cost_amount) || num(r.costAmount)
        ? 'COST'
        : 'SALE';
  const sale_amount =
    num(r.sale_amount) || num(r.saleAmount) || (side === 'SALE' ? num(r.amount) : 0) || undefined;
  const cost_amount =
    num(r.cost_amount) || num(r.costAmount) || (side === 'COST' ? num(r.amount) : 0) || undefined;
  const amount =
    num(r.amount) ||
    (side === 'COST' ? cost_amount : sale_amount) ||
    sale_amount ||
    cost_amount ||
    undefined;
  return {
    charge_id,
    job_id: str(r.job_id) ?? str(r.jobId),
    job_number: str(r.job_number) ?? str(r.jobNumber),
    description: pickPendingChargeDescription(r),
    side,
    amount,
    sale_amount: sale_amount || undefined,
    cost_amount: cost_amount || undefined,
    currency_code: (str(r.currency_code) ?? str(r.currencyCode) ?? str(r.currency))?.toUpperCase(),
    needs_invoice:
      r.needs_invoice === true ||
      r.needsInvoice === true ||
      (!str(r.invoice_id) && !str(r.invoiceId)),
    raw: r,
  };
}

/**
 * Live API shape: { party, as_of, side, invoices[], payments[], summary }.
 * Build debit/credit statement lines with a running balance.
 * AR: invoice → debit, credit note / receipt → credit.
 * AP: purchase invoice → credit (we owe), payment / debit note → debit.
 */
function linesFromInvoicesAndPayments(
  root: Record<string, unknown>,
  side: 'AR' | 'AP',
): StatementLine[] {
  const invoices = Array.isArray(root.invoices) ? root.invoices : [];
  const payments = Array.isArray(root.payments) ? root.payments : [];
  const events: StatementLine[] = [];

  for (const inv of invoices) {
    const r = asRecord(inv);
    if (!r) continue;
    const type = str(r.invoice_type) ?? str(r.type) ?? 'INVOICE';
    const amount = num(r.total_amount) || num(r.balance_due) || num(r.amount);
    const balanceDue = num(r.balance_due) ?? num(r.outstanding_balance) ?? num(r.balance);
    const paidAmount = num(r.paid_amount) ?? num(r.paidAmount);
    const creditNote = isCreditNoteType(type);
    let debit = 0;
    let credit = 0;
    if (side === 'AR') {
      if (creditNote) credit = amount;
      else debit = amount;
    } else {
      if (creditNote || /debit.?note/i.test(type)) debit = amount;
      else credit = amount;
    }
    const payment_status =
      normalizeArPaymentStatus(
        r.payment_status ?? r.ar_status ?? r.ar_payment_status ?? r.status,
      ) ||
      (balanceDue != null && balanceDue <= 0
        ? 'PAID'
        : paidAmount != null && amount > 0 && paidAmount >= amount
          ? 'PAID'
          : r.proof_uploaded === true || r.has_payment_proof === true
            ? 'PROOF_UPLOADED'
            : undefined);
    const invJob = pickStatementJob(r);
    const invProof = pickStatementProof(r);
    events.push({
      id: str(r.id) ?? str(r.invoice_id),
      date: str(r.invoice_date) ?? str(r.date),
      type,
      reference: str(r.invoice_number) ?? str(r.number),
      description: buildStatementDescription(
        { ...r, type, invoice_type: type },
        { side, kind: 'invoice' },
      ),
      notes: pickStatementNotes(r),
      job_id: invJob.job_id,
      job_number: invJob.job_number,
      proof_id: invProof.proof_id,
      proof_url: invProof.proof_url,
      proof_file_name: invProof.proof_file_name,
      debit,
      credit,
      document_id: str(r.id) ?? str(r.invoice_id),
      document_number: str(r.invoice_number),
      currency_code: str(r.currency_code),
      payment_status,
    });
  }

  for (const pay of payments) {
    const r = asRecord(pay);
    if (!r) continue;
    const amount =
      num(r.amount) ||
      num(r.total_amount) ||
      num(r.allocated_amount) ||
      num(r.payment_amount);
    const type = str(r.payment_type) ?? str(r.type) ?? (side === 'AR' ? 'RECEIPT' : 'PAYMENT');
    // Credited receipts / posted payments are paid; show Paid when proof is attached too.
    const payment_status =
      normalizeArPaymentStatus(
        r.payment_status ?? r.ar_status ?? r.status ?? r.proof_status,
      ) ||
      (r.proof_id || r.proof_url || r.payment_proof_id || amount > 0
        ? 'PAID'
        : undefined);
    const payJob = pickStatementJob(r);
    const payProof = pickStatementProof(r);
    events.push({
      id: str(r.id) ?? str(r.payment_id),
      date: str(r.payment_date) ?? str(r.date) ?? str(r.paid_at),
      type,
      reference: str(r.payment_number) ?? str(r.number) ?? str(r.reference),
      description: buildStatementDescription(
        { ...r, type, payment_type: type },
        { side, kind: 'payment' },
      ),
      notes: pickStatementNotes(r),
      job_id: payJob.job_id,
      job_number: payJob.job_number,
      proof_id: payProof.proof_id,
      proof_url: payProof.proof_url,
      proof_file_name: payProof.proof_file_name,
      debit: side === 'AP' ? amount : 0,
      credit: side === 'AR' ? amount : 0,
      document_id: str(r.id) ?? str(r.payment_id),
      document_number: str(r.payment_number) ?? str(r.number),
      currency_code: str(r.currency_code),
      payment_status,
    });
  }

  events.sort((a, b) => String(a.date ?? '').localeCompare(String(b.date ?? '')));

  let running = 0;
  return events.map((line) => {
    running += statementBalanceDelta(line, side);
    return { ...line, balance: running };
  });
}

function unwrapStatementLines(raw: unknown): unknown[] {
  if (Array.isArray(raw)) return raw;
  const envelope = asRecord(raw);
  if (!envelope) return [];
  const named =
    (Array.isArray(envelope.lines) && envelope.lines) ||
    (Array.isArray(envelope.items) && envelope.items) ||
    (Array.isArray(envelope.transactions) && envelope.transactions) ||
    (Array.isArray(envelope.entries) && envelope.entries) ||
    (Array.isArray(envelope.data) && envelope.data);
  if (named) return named;
  const nested = asRecord(envelope.data);
  if (nested) {
    return (
      (Array.isArray(nested.lines) && nested.lines) ||
      (Array.isArray(nested.items) && nested.items) ||
      (Array.isArray(nested.transactions) && nested.transactions) ||
      []
    );
  }
  return [];
}

export function normalizeStatementReport(raw: unknown, partyId?: string) {
  const envelope = asRecord(raw);
  const nested = asRecord(envelope?.data);
  const root = nested ?? envelope ?? {};
  const party = asRecord(root.party) ?? asRecord(root.customer) ?? asRecord(root.vendor);
  const summary = asRecord(root.summary);
  const sideRaw = (str(root.side) ?? 'AR').toUpperCase();
  const side: 'AR' | 'AP' = sideRaw === 'AP' ? 'AP' : 'AR';

  let lines = unwrapStatementLines(raw)
    .map((line) => normalizeStatementLine(line, side))
    .filter((l): l is StatementLine => Boolean(l));

  if (!lines.length && (Array.isArray(root.invoices) || Array.isArray(root.payments))) {
    lines = linesFromInvoicesAndPayments(root, side);
  }

  const currencyFromLines = lines
    .map((l) => str(l.currency_code) ?? str(l.currencyCode))
    .find(Boolean);

  const pendingRaw =
    (Array.isArray(root.pending_job_charges) && root.pending_job_charges) ||
    (Array.isArray(root.pendingJobCharges) && root.pendingJobCharges) ||
    (Array.isArray(root.pending_charges) && root.pending_charges) ||
    (Array.isArray(summary?.pending_job_charges) && summary.pending_job_charges) ||
    [];
  const pending_job_charges = pendingRaw
    .map(normalizePendingJobCharge)
    .filter((c): c is PendingJobChargeLine => Boolean(c));

  const invoice_balance =
    num(root.invoice_balance) ||
    num(summary?.invoice_balance) ||
    num(root.invoiced) ||
    num(summary?.invoiced) ||
    num(root.invoiced_total) ||
    undefined;
  const pending_costing =
    num(root.pending_costing) ||
    num(summary?.pending_costing) ||
    num(root.pending_costing_total) ||
    pending_job_charges.reduce((s, c) => s + (c.amount ?? 0), 0) ||
    undefined;
  const paid =
    num(root.paid) ||
    num(summary?.paid) ||
    num(root.paid_total) ||
    num(summary?.receipts_total) ||
    undefined;
  const opening_balance =
    num(root.opening_balance) || num(summary?.opening_balance) || undefined;

  /**
   * Ledger closing must match the grid: opening (if not already a line) + running deltas.
   * Trust the statement lines, not API `invoice_balance` / aging Total from stale
   * balance_due, and never fold in pending_costing. Pending uninvoiced charges stay
   * in `pending_costing` only.
   *
   * Opening for AP is “amount we owe” (positive). If the API still sends a credit-
   * signed negative opening, flip it so the Balance column matches payables UX.
   */
  const openingEmbedded = lines.some((line) => {
    const blob = `${line.description ?? ''} ${line.type ?? ''} ${line.reference ?? ''}`;
    return /opening\s*balance/i.test(blob);
  });
  let runStart = openingEmbedded ? 0 : opening_balance ?? 0;
  if (side === 'AP' && runStart < 0) runStart = Math.abs(runStart);
  let running = runStart;
  const balancedLines = lines.map((line) => {
    running += statementBalanceDelta(line, side);
    return { ...line, balance: running };
  });
  const ledgerClosing = balancedLines.length ? running : runStart;

  return {
    party_id: str(root.party_id) ?? str(party?.id) ?? partyId,
    party_name: str(root.party_name) ?? str(party?.name) ?? str(root.name),
    as_of: str(root.as_of) ?? str(root.as_of_date),
    opening_balance: opening_balance || undefined,
    closing_balance: ledgerClosing,
    currency_code: (
      str(root.currency_code) ??
      str(party?.currency_code) ??
      currencyFromLines
    )?.toUpperCase(),
    invoice_balance: invoice_balance || undefined,
    invoiced: invoice_balance || undefined,
    pending_costing: pending_costing || undefined,
    paid: paid || undefined,
    open_balance: ledgerClosing,
    balance: ledgerClosing,
    lines: balancedLines,
    pending_job_charges,
    raw,
  };
}

/** Coerce API date fields (string | Date | { date } | epoch) to YYYY-MM-DD when possible. */
function pickOpenItemDate(
  ...candidates: unknown[]
): string | undefined {
  for (const value of candidates) {
    if (value == null || value === '') continue;
    if (typeof value === 'number' && Number.isFinite(value)) {
      // Epoch ms / seconds — only treat as date if in a plausible range
      const ms = value > 1e12 ? value : value > 1e9 ? value * 1000 : NaN;
      if (Number.isFinite(ms)) {
        const iso = new Date(ms).toISOString();
        if (iso) return iso.slice(0, 10);
      }
      continue;
    }
    if (value instanceof Date && !Number.isNaN(value.getTime())) {
      return value.toISOString().slice(0, 10);
    }
    const rec = asRecord(value);
    if (rec) {
      const nested =
        pickOpenItemDate(
          rec.date,
          rec.value,
          rec.due_date,
          rec.dueDate,
          rec.invoice_date,
          rec.invoiceDate,
        ) ?? undefined;
      if (nested) return nested;
      continue;
    }
    const s = String(value).trim();
    if (!s || /^\[object /i.test(s)) continue;
    // ISO / date-like → prefer calendar day
    const isoDay = s.match(/^(\d{4}-\d{2}-\d{2})/);
    if (isoDay) return isoDay[1];
    const parsed = Date.parse(s);
    if (Number.isFinite(parsed)) return new Date(parsed).toISOString().slice(0, 10);
    // Already a display date (e.g. 12-Dec-2026)
    if (/[a-zA-Z]/.test(s) || /^\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}$/.test(s)) {
      return s.slice(0, 32);
    }
  }
  return undefined;
}

function firstFiniteAmount(
  r: Record<string, unknown>,
  keys: string[],
): number | undefined {
  for (const key of keys) {
    if (!(key in r) || r[key] == null || r[key] === '') continue;
    const n = Number(r[key]);
    if (Number.isFinite(n)) return n;
  }
  return undefined;
}

function addDaysIso(isoDay: string, days: number): string | undefined {
  const t = Date.parse(`${isoDay}T00:00:00.000Z`);
  if (!Number.isFinite(t) || !Number.isFinite(days)) return undefined;
  return new Date(t + days * 86400000).toISOString().slice(0, 10);
}

function normalizeOpenItemLine(raw: unknown): import('../types/arApAging.types').OpenItemLine | null {
  const r = asRecord(raw);
  if (!r) return null;
  const nestedInvoice =
    asRecord(r.invoice) ??
    asRecord(r.document) ??
    asRecord(r.sale_invoice) ??
    asRecord(r.purchase_invoice) ??
    asRecord(r.customer_invoice) ??
    asRecord(r.vendor_invoice);
  const id =
    str(r.id) ??
    str(r.invoice_id) ??
    str(r.document_id) ??
    str(nestedInvoice?.id) ??
    str(nestedInvoice?.invoice_id);
  if (!id) return null;
  const party = asRecord(r.party) ?? asRecord(r.customer) ?? asRecord(r.vendor);

  const invoiceDate = pickOpenItemDate(
    r.invoice_date,
    r.invoiceDate,
    r.date,
    r.document_date,
    r.documentDate,
    r.posting_date,
    r.postingDate,
    nestedInvoice?.invoice_date,
    nestedInvoice?.invoiceDate,
    nestedInvoice?.date,
  );

  const dueDateDirect = pickOpenItemDate(
    r.due_date,
    r.dueDate,
    r.DueDate,
    r.payment_due_date,
    r.paymentDueDate,
    r.due_on,
    r.dueOn,
    r.maturity_date,
    r.maturityDate,
    r.payment_date_due,
    // Some payloads put a date string on `due` (not days-overdue)
    typeof r.due === 'string' || r.due instanceof Date || asRecord(r.due)
      ? r.due
      : undefined,
    nestedInvoice?.due_date,
    nestedInvoice?.dueDate,
    nestedInvoice?.payment_due_date,
    nestedInvoice?.paymentDueDate,
  );

  const termsDays =
    firstFiniteAmount(r, [
      'payment_terms_days',
      'paymentTermsDays',
      'terms_days',
      'credit_days',
      'creditDays',
      'due_days',
      'dueDays',
    ]) ??
    (nestedInvoice
      ? firstFiniteAmount(nestedInvoice, [
          'payment_terms_days',
          'paymentTermsDays',
          'terms_days',
          'credit_days',
          'creditDays',
        ])
      : undefined);

  const dueDate =
    dueDateDirect ??
    (invoiceDate && termsDays != null && termsDays >= 0
      ? addDaysIso(invoiceDate, termsDays)
      : undefined) ??
    // Last resort: many open-item payloads omit due_date and only send invoice_date
    invoiceDate;

  return {
    id,
    number:
      str(r.invoice_number) ??
      str(r.number) ??
      str(r.document_number) ??
      str(r.ref) ??
      str(r.reference) ??
      str(nestedInvoice?.invoice_number) ??
      str(nestedInvoice?.number) ??
      id,
    partyId: str(r.party_id) ?? str(r.partyId) ?? str(party?.id),
    partyName:
      str(r.party_name) ??
      str(r.partyName) ??
      str(r.customer_name) ??
      str(r.vendor_name) ??
      str(party?.name),
    invoiceDate,
    dueDate,
    currencyCode: (
      str(r.currency_code) ??
      str(r.currencyCode) ??
      str(r.currency) ??
      str(nestedInvoice?.currency_code) ??
      str(nestedInvoice?.currency)
    )?.toUpperCase(),
    status: str(r.status) ?? str(r.payment_status) ?? str(nestedInvoice?.status),
    totalAmount: firstFiniteAmount(r, [
      'total_amount',
      'totalAmount',
      'total',
      'invoice_amount',
      'invoiceAmount',
      'gross_amount',
      'grossAmount',
      'amount',
    ]) ??
      (nestedInvoice
        ? firstFiniteAmount(nestedInvoice, [
            'total_amount',
            'totalAmount',
            'total',
            'amount',
          ])
        : undefined),
    paidAmount: firstFiniteAmount(r, [
      'amount_paid',
      'paid_amount',
      'paidAmount',
      'paid',
      'receipts_total',
      'receiptsTotal',
      'allocated_amount',
      'allocatedAmount',
    ]),
    balanceDue: firstFiniteAmount(r, [
      'balance_due',
      'balanceDue',
      'outstanding_balance',
      'outstandingBalance',
      'outstanding',
      'open_amount',
      'openAmount',
      'amount_due',
      'amountDue',
      'remaining',
      'remaining_amount',
      'remainingAmount',
      'pending',
      'pending_amount',
      'pendingAmount',
      'unpaid_amount',
      'unpaidAmount',
      'balance',
    ]),
    raw: r,
  };
}

export function normalizeOpenItemsReport(
  raw: unknown,
  partyId?: string,
): import('../types/arApAging.types').OpenItemsResult {
  const envelope = asRecord(raw);
  const nested = asRecord(envelope?.data);
  const meta = asRecord(envelope?.meta) ?? asRecord(nested?.meta);
  const root = nested ?? envelope ?? {};
  const list =
    (Array.isArray(root.items) && root.items) ||
    (Array.isArray(root.open_items) && root.open_items) ||
    (Array.isArray(root.invoices) && root.invoices) ||
    (Array.isArray(root.results) && root.results) ||
    (Array.isArray(raw) && raw) ||
    (Array.isArray(envelope?.data) && (envelope.data as unknown[])) ||
    [];

  const items = (list as unknown[])
    .map(normalizeOpenItemLine)
    .filter((x): x is import('../types/arApAging.types').OpenItemLine => Boolean(x));

  const totalOutstanding =
    num(meta?.total_outstanding) ||
    num(root.total_outstanding) ||
    num(root.outstanding) ||
    items.reduce((s, i) => s + (i.balanceDue ?? 0), 0) ||
    undefined;
  const totalPaid =
    num(meta?.total_paid) ||
    num(root.total_paid) ||
    num(root.paid) ||
    items.reduce((s, i) => s + (i.paidAmount ?? 0), 0) ||
    undefined;

  const first = items[0];
  return {
    items,
    partyId: str(root.party_id) ?? first?.partyId ?? partyId,
    partyName: str(root.party_name) ?? str(root.name) ?? first?.partyName,
    currencyCode: (
      str(root.currency_code) ??
      str(root.currencyCode) ??
      first?.currencyCode
    )?.toUpperCase(),
    totalOutstanding: totalOutstanding || undefined,
    totalPaid: totalPaid || undefined,
    raw,
  };
}
