import { axiosInstance } from '@/lib/axios';
import type { ApiEnvelope } from '@/lib/apiEnvelope';
import { isUuid } from '@/lib/isUuid';
import { withGatewayRetry } from '@/lib/wakeApi';
import { jobService } from '@/features/jobs/services/job.service';
import { postShareEmail, type ShareEmailDto, type ShareEmailResult } from '@/features/shared/share-email';
import { AR_AP_AGING_API } from '../api/arApAging.api';
import { partyService } from '@/features/parties/services/party.service';
import {
  applyPaymentProofNotesToStatementLines,
  computeAgingTotals,
  normalizeAgingReport,
  normalizeOpenItemsReport,
  normalizeStatementReport,
  scaleAgingLineToClosing,
} from '../utils/normalizeArApAging';
import type {
  AgingLine,
  AgingReportParams,
  AgingReportResult,
  OpenItemsParams,
  OpenItemsResult,
  StatementLine,
  StatementReportParams,
  StatementReportResult,
} from '../types/arApAging.types';

/** Merge mark-paid / proof notes into RECEIPT Description on the customer/vendor statement. */
async function enrichStatementDescriptions(
  statement: StatementReportResult,
  partyId: string,
): Promise<StatementReportResult> {
  try {
    const payments = await partyService.listPayments(partyId);
    if (!payments.length) return statement;
    const lines = applyPaymentProofNotesToStatementLines(statement.lines ?? [], payments);
    return { ...statement, lines };
  } catch {
    return statement;
  }
}

/**
 * Fill Job column with human job numbers (JOB/AE/11/26/00024) when the statement
 * payload only carried UUID job_id.
 */
async function enrichStatementJobNumbers(
  statement: StatementReportResult,
): Promise<StatementReportResult> {
  const lines = statement.lines ?? [];
  const missingIds = Array.from(
    new Set(
      lines
        .map((line) => {
          const number = String(line.job_number ?? '').trim();
          if (number) return null;
          const id = String(line.job_id ?? '').trim();
          return id && isUuid(id) ? id : null;
        })
        .filter((id): id is string => Boolean(id)),
    ),
  ).slice(0, 40);
  if (!missingIds.length) return statement;

  const resolved = new Map<string, string>();
  await Promise.all(
    missingIds.map(async (jobId) => {
      try {
        const job = await jobService.getById(jobId);
        const number = String(job.job_number ?? '').trim();
        if (number) resolved.set(jobId, number);
      } catch {
        /* leave blank — do not show truncated UUID */
      }
    }),
  );
  if (!resolved.size) return statement;

  const nextLines: StatementLine[] = lines.map((line) => {
    if (String(line.job_number ?? '').trim()) return line;
    const id = String(line.job_id ?? '').trim();
    const number = id ? resolved.get(id) : undefined;
    return number ? { ...line, job_number: number } : line;
  });
  return { ...statement, lines: nextLines };
}

async function enrichStatement(
  statement: StatementReportResult,
  partyId: string,
): Promise<StatementReportResult> {
  const withNotes = await enrichStatementDescriptions(statement, partyId);
  return enrichStatementJobNumbers(withNotes);
}

function formatAxiosError(error: unknown): Error {
  if (error instanceof Error && !(error as { response?: unknown }).response) return error;
  const axiosErr = error as {
    response?: { data?: { message?: string | string[]; error?: string }; status?: number };
    message?: string;
  };
  const data = axiosErr.response?.data;
  const message = data?.message;
  const raw =
    (Array.isArray(message) ? message.map(String).join('; ') : undefined) ||
    (typeof message === 'string' ? message : undefined) ||
    (typeof data?.error === 'string' ? data.error : undefined) ||
    axiosErr.message ||
    'Request failed';
  if (/gl\.view_aging/i.test(raw)) {
    return new Error(
      `${raw} Live API authorizes aging via gl.view_aging, Tenant Admin, can_see_ar_ap, or side flags (purchase/cost → AP; sale → AR). Sign out and sign back in so /auth/me flags refresh, then retry. See docs/be-brief-gl-view-aging-permission.md.`,
    );
  }
  if (/gl\.post\b/i.test(raw)) {
    return new Error(
      `${raw} Live API also authorizes opening-balance via gl.view_aging, Tenant Admin, can_see_ar_ap, or side flags (purchase/cost → AP; sale → AR). Sign out and sign back in so /auth/me flags refresh, then retry. See docs/be-brief-gl-post-opening-balance.md.`,
    );
  }
  return new Error(raw);
}

function buildQuery(params: AgingReportParams | StatementReportParams): Record<string, string> {
  const query: Record<string, string> = {};
  if (params.as_of?.trim()) query.as_of = params.as_of.trim();
  if (params.party_id && isUuid(params.party_id)) query.party_id = params.party_id;
  if (params.company_id && isUuid(params.company_id)) query.company_id = params.company_id;
  return query;
}

function assertPartyId(partyId: string): asserts partyId is string {
  if (!partyId || !isUuid(partyId)) throw new Error('Invalid party id.');
}

/**
 * Until BE aging uses the same open AR/AP as statement ledger closing, overlay each
 * party row with GET …/statement/:partyId closing (e.g. ABDO 114,193 not 99,193).
 */
async function enrichAgingWithStatementClosings(
  lines: AgingLine[],
  side: 'ar' | 'ap',
  params: AgingReportParams,
): Promise<AgingLine[]> {
  const stmtParams: StatementReportParams = {
    as_of: params.as_of,
    company_id: params.company_id,
  };
  return Promise.all(
    lines.map(async (line) => {
      const partyId = line.party_id?.trim();
      if (!partyId || !isUuid(partyId)) return line;
      try {
        const statement =
          side === 'ar'
            ? await arApAgingService.getArStatement(partyId, stmtParams)
            : await arApAgingService.getApStatement(partyId, stmtParams);
        const closing =
          statement.closing_balance ?? statement.open_balance ?? statement.balance;
        if (closing == null || !Number.isFinite(closing)) return line;
        return scaleAgingLineToClosing(line, closing);
      } catch {
        return line;
      }
    }),
  );
}

export const arApAgingService = {
  async getArAging(params: AgingReportParams = {}): Promise<AgingReportResult> {
    try {
      const { data } = await withGatewayRetry(() =>
        axiosInstance.get<ApiEnvelope<unknown> | unknown>(AR_AP_AGING_API.arAging, {
          params: buildQuery(params),
        }),
      );
      const normalized = normalizeAgingReport(data);
      const lines = await enrichAgingWithStatementClosings(normalized.lines, 'ar', params);
      const totals = computeAgingTotals({ lines });
      totals.party_name = normalized.totals?.party_name || 'Totals';
      totals.currency_code =
        totals.currency_code ||
        normalized.totals?.currency_code ||
        lines.find((l) => l.currency_code)?.currency_code;
      return { ...normalized, lines, totals, raw: data };
    } catch (error) {
      throw formatAxiosError(error);
    }
  },

  async getApAging(params: AgingReportParams = {}): Promise<AgingReportResult> {
    try {
      const { data } = await withGatewayRetry(() =>
        axiosInstance.get<ApiEnvelope<unknown> | unknown>(AR_AP_AGING_API.apAging, {
          params: buildQuery(params),
        }),
      );
      const normalized = normalizeAgingReport(data);
      const lines = await enrichAgingWithStatementClosings(normalized.lines, 'ap', params);
      const totals = computeAgingTotals({ lines });
      totals.party_name = normalized.totals?.party_name || 'Totals';
      totals.currency_code =
        totals.currency_code ||
        normalized.totals?.currency_code ||
        lines.find((l) => l.currency_code)?.currency_code;
      return { ...normalized, lines, totals, raw: data };
    } catch (error) {
      throw formatAxiosError(error);
    }
  },

  async getArStatement(
    partyId: string,
    params: StatementReportParams = {},
  ): Promise<StatementReportResult> {
    assertPartyId(partyId);
    try {
      const { data } = await withGatewayRetry(() =>
        axiosInstance.get<ApiEnvelope<unknown> | unknown>(
          AR_AP_AGING_API.arStatement(partyId),
          { params: buildQuery(params) },
        ),
      );
      const statement = normalizeStatementReport(data, partyId);
      return enrichStatement(statement, partyId);
    } catch (error) {
      throw formatAxiosError(error);
    }
  },

  async getApStatement(
    partyId: string,
    params: StatementReportParams = {},
  ): Promise<StatementReportResult> {
    assertPartyId(partyId);
    try {
      const { data } = await withGatewayRetry(() =>
        axiosInstance.get<ApiEnvelope<unknown> | unknown>(
          AR_AP_AGING_API.apStatement(partyId),
          { params: buildQuery(params) },
        ),
      );
      const statement = normalizeStatementReport(data, partyId);
      return enrichStatement(statement, partyId);
    } catch (error) {
      throw formatAxiosError(error);
    }
  },

  async getArOpenItems(params: OpenItemsParams): Promise<OpenItemsResult> {
    if (!isUuid(params.party_id)) throw new Error('party_id must be a valid UUID.');
    try {
      const query: Record<string, string> = { party_id: params.party_id };
      if (params.company_id && isUuid(params.company_id)) {
        query.company_id = params.company_id;
      }
      const { data } = await withGatewayRetry(() =>
        axiosInstance.get<ApiEnvelope<unknown> | unknown>(AR_AP_AGING_API.arOpenItems, {
          params: query,
        }),
      );
      return normalizeOpenItemsReport(data, params.party_id);
    } catch (error) {
      throw formatAxiosError(error);
    }
  },

  async getApOpenItems(params: OpenItemsParams): Promise<OpenItemsResult> {
    if (!isUuid(params.party_id)) throw new Error('party_id must be a valid UUID.');
    try {
      const query: Record<string, string> = { party_id: params.party_id };
      if (params.company_id && isUuid(params.company_id)) {
        query.company_id = params.company_id;
      }
      const { data } = await withGatewayRetry(() =>
        axiosInstance.get<ApiEnvelope<unknown> | unknown>(AR_AP_AGING_API.apOpenItems, {
          params: query,
        }),
      );
      return normalizeOpenItemsReport(data, params.party_id);
    } catch (error) {
      throw formatAxiosError(error);
    }
  },

  async sendArStatementEmail(
    partyId: string,
    dto: ShareEmailDto = {},
  ): Promise<ShareEmailResult> {
    assertPartyId(partyId);
    return postShareEmail(axiosInstance, AR_AP_AGING_API.arStatementSendEmail(partyId), dto);
  },

  async sendApStatementEmail(
    partyId: string,
    dto: ShareEmailDto = {},
  ): Promise<ShareEmailResult> {
    assertPartyId(partyId);
    return postShareEmail(axiosInstance, AR_AP_AGING_API.apStatementSendEmail(partyId), dto);
  },

  /** POST /gl/ar/opening-balance — PartyOpeningBalanceDto. */
  async postArOpeningBalance(
    dto: import('../types/openingBalance.types').PostArApOpeningBalanceDto,
  ): Promise<import('../types/openingBalance.types').OpeningBalanceResult> {
    try {
      const { data } = await withGatewayRetry(() =>
        axiosInstance.post(
          AR_AP_AGING_API.arOpeningBalance,
          buildPartyOpeningBalanceBody(dto),
        ),
      );
      return normalizeOpeningBalanceResult(data);
    } catch (error) {
      throw formatAxiosError(error);
    }
  },

  /** POST /gl/ap/opening-balance — PartyOpeningBalanceDto. */
  async postApOpeningBalance(
    dto: import('../types/openingBalance.types').PostArApOpeningBalanceDto,
  ): Promise<import('../types/openingBalance.types').OpeningBalanceResult> {
    try {
      const { data } = await withGatewayRetry(() =>
        axiosInstance.post(
          AR_AP_AGING_API.apOpeningBalance,
          buildPartyOpeningBalanceBody(dto),
        ),
      );
      return normalizeOpeningBalanceResult(data);
    } catch (error) {
      throw formatAxiosError(error);
    }
  },
};

/** Map FE DTO → live PartyOpeningBalanceDto (link_coa boolean, narration). */
function buildPartyOpeningBalanceBody(
  dto: import('../types/openingBalance.types').PostArApOpeningBalanceDto,
): Record<string, unknown> {
  const code = dto.currency_code.trim().toUpperCase();
  return {
    party_id: dto.party_id,
    amount: dto.amount,
    currency_code: code,
    currency: dto.currency?.trim().toUpperCase() || code,
    create_manual_invoice: dto.create_manual_invoice !== false,
    link_coa: dto.link_coa === true,
    ...(dto.date?.trim() ? { date: dto.date.trim().slice(0, 10) } : {}),
    ...(dto.company_id?.trim() ? { company_id: dto.company_id.trim() } : {}),
    ...(dto.narration?.trim()
      ? { narration: dto.narration.trim().slice(0, 500) }
      : {}),
  };
}

function normalizeOpeningBalanceResult(
  raw: unknown,
): import('../types/openingBalance.types').OpeningBalanceResult {
  const rec =
    raw && typeof raw === 'object' && !Array.isArray(raw)
      ? ((raw as { data?: unknown }).data &&
        typeof (raw as { data?: unknown }).data === 'object'
          ? ((raw as { data: Record<string, unknown> }).data)
          : (raw as Record<string, unknown>))
      : {};
  return {
    invoice_id: String(rec.invoice_id ?? rec.invoiceId ?? '').trim() || undefined,
    invoice_number:
      String(rec.invoice_number ?? rec.invoiceNumber ?? '').trim() || undefined,
    voucher_id: String(rec.voucher_id ?? rec.voucherId ?? '').trim() || undefined,
    voucher_number:
      String(rec.voucher_number ?? rec.voucherNumber ?? '').trim() || undefined,
    message: String(rec.message ?? '').trim() || undefined,
    raw: rec,
  };
}
