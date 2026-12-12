/** POST /gl/ar|ap/opening-balance — PartyOpeningBalanceDto (live OpenAPI). */
export interface PostArApOpeningBalanceDto {
  party_id: string;
  amount: number;
  /** ISO 4217 code (min 3 chars) — OpenAPI `currency_code`. */
  currency_code: string;
  /** FE alias — BE whitelists so forbidNonWhitelisted does not 400. */
  currency?: string;
  /** ISO date for invoice / voucher. */
  date?: string;
  /** Default true — posts a Customer/Purchase Invoice with job_id null. */
  create_manual_invoice?: boolean;
  company_id?: string;
  /**
   * When true, also bump the AR/AP control account opening_balance
   * (boolean in live OpenAPI — not a CoA id string).
   */
  link_coa?: boolean;
  /** OpenAPI `narration` (1–500). */
  narration?: string;
}

export interface PostGlAccountOpeningBalanceDto {
  amount: number;
  /** DEBIT | CREDIT */
  type?: 'DEBIT' | 'CREDIT' | string;
  date?: string;
  /** When true, post opening balance voucher against retained earnings (3200). */
  post_voucher?: boolean;
  remarks?: string;
}

export interface OpeningBalanceResult {
  invoice_id?: string;
  invoice_number?: string;
  voucher_id?: string;
  voucher_number?: string;
  message?: string;
  raw?: Record<string, unknown>;
}
