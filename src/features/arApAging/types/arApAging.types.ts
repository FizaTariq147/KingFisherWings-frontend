export interface AgingReportParams {
  as_of?: string;
  party_id?: string;
  company_id?: string;
}

export interface StatementReportParams {
  as_of?: string;
  party_id?: string;
  company_id?: string;
}

export interface AgingLine {
  party_id?: string;
  party_name?: string;
  party_code?: string;
  currency_code?: string;
  current: number;
  days_1_30: number;
  days_31_60: number;
  days_61_90: number;
  days_over_90: number;
  total: number;
  [key: string]: unknown;
}

export interface AgingReportResult {
  as_of?: string;
  lines: AgingLine[];
  totals?: AgingLine;
  raw: unknown;
}

/** AR row payment lifecycle (posted invoice / receipt rows). */
export type ArPaymentRowStatus = 'UNPAID' | 'PROOF_UPLOADED' | 'PAID';

export interface StatementLine {
  id?: string;
  date?: string;
  type?: string;
  reference?: string;
  description?: string;
  /** Line notes / remarks from GET /gl/ar|ap/statement (notes, remarks, memo, …). */
  notes?: string;
  /** Linked job when the document / charge carries job_id. */
  job_id?: string;
  /** Human job number / ref for Job column (UI + PDF). */
  job_number?: string;
  /** Payment-proof file linked to this statement line (mark-paid / invoice proof). */
  proof_id?: string;
  proof_url?: string;
  proof_file_name?: string;
  debit?: number;
  credit?: number;
  balance?: number;
  document_id?: string;
  document_number?: string;
  /** UNPAID | PROOF_UPLOADED | PAID when API sends ar_status / payment_status. */
  payment_status?: ArPaymentRowStatus | string;
  [key: string]: unknown;
}

/** Uninvoiced job costing lines on party AR (SALE) / AP (COST) statements. */
export type PendingJobChargeSide = 'SALE' | 'COST';

export interface PendingJobChargeLine {
  charge_id: string;
  job_id?: string;
  job_number?: string;
  description?: string;
  /** SALE → sale_amount; COST → cost_amount; also exposed as amount. */
  side?: PendingJobChargeSide;
  amount?: number;
  sale_amount?: number;
  cost_amount?: number;
  currency_code?: string;
  /** Legacy flag when API still signals invoice needed before settle. */
  needs_invoice?: boolean;
  raw?: Record<string, unknown>;
}

export interface StatementReportResult {
  party_id?: string;
  party_name?: string;
  as_of?: string;
  opening_balance?: number;
  closing_balance?: number;
  currency_code?: string;
  /**
   * Plain-sum totals from API:
   * invoice_balance (sum balance_due), pending_costing, paid, opening_balance,
   * open_balance (open items summed — no FX/GP math).
   */
  invoice_balance?: number;
  /** @deprecated Prefer invoice_balance */
  invoiced?: number;
  pending_costing?: number;
  paid?: number;
  open_balance?: number;
  /** @deprecated Prefer open_balance */
  balance?: number;
  lines: StatementLine[];
  pending_job_charges: PendingJobChargeLine[];
  raw: unknown;
}

/** Per-invoice open item with paid vs pending (balance due). */
export interface OpenItemLine {
  id: string;
  number?: string;
  partyId?: string;
  partyName?: string;
  invoiceDate?: string;
  dueDate?: string;
  currencyCode?: string;
  status?: string;
  totalAmount?: number;
  paidAmount?: number;
  balanceDue?: number;
  raw?: Record<string, unknown>;
}

export interface OpenItemsParams {
  party_id: string;
  /** Optional — omit when session has no company; wrong company returns empty. */
  company_id?: string;
}

export interface OpenItemsResult {
  items: OpenItemLine[];
  partyId?: string;
  partyName?: string;
  currencyCode?: string;
  totalOutstanding?: number;
  totalPaid?: number;
  raw: unknown;
}
