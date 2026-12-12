import { useEffect, useMemo, useState } from 'react';
import { appType } from '@/lib/erpTypography';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AlertCircle, Download, Mail, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { isUuid } from '@/lib/isUuid';
import {
  formatShareEmailSuccess,
  ShareEmailModal,
} from '@/features/shared/share-email';
import {
  canPostPartyOpeningBalance,
  resolveAccountsArApVisibility,
} from '@/features/chartOfAccounts/utils/accountsArApVisibility';
import { isApPartyType } from '@/features/parties/constants/party.constants';
import { useParty } from '@/features/parties/hooks/useParties';
import { useAuth } from '@/hooks/useAuth';
import { AR_AGING_ROUTE } from '../api/arApAging.api';
import { AgingFilters } from '../components/AgingFilters';
import { PartyOpeningBalanceModal } from '../components/PartyOpeningBalanceModal';
import { PendingJobChargesTable } from '../components/PendingJobChargesTable';
import {
  StatementTable,
  statementLineKey,
} from '../components/StatementTable';
import { useArStatement, useSendArStatementEmail } from '../hooks/useArApAging';
import { downloadGlStatementPdf } from '../utils/downloadGlStatementPdf';
import { getErrorMessage } from '../utils/getErrorMessage';
import type { StatementLine } from '../types/arApAging.types';

function formatMoney(amount: number | undefined, currency?: string) {
  if (amount == null || !Number.isFinite(amount)) return null;
  return `${currency || ''} ${amount.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`.trim();
}

export default function ArStatementPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const canPostOpening = canPostPartyOpeningBalance(user, 'ar');
  const { partyId = '' } = useParams<{ partyId: string }>();
  const [searchParams] = useSearchParams();
  const [asOf, setAsOf] = useState(searchParams.get('as_of') ?? '');
  const [companyId, setCompanyId] = useState(searchParams.get('company_id') ?? '');
  const [pdfPending, setPdfPending] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [emailOpen, setEmailOpen] = useState(false);
  const [emailMessage, setEmailMessage] = useState<string | null>(null);
  const [openingOpen, setOpeningOpen] = useState(false);
  /** User-entered Notes for PDF (keyed by statement line). */
  const [notesByKey, setNotesByKey] = useState<Record<string, string>>({});
  const sendEmail = useSendArStatementEmail(partyId);

  const partyValid = isUuid(partyId);
  const filtersValid = !companyId.trim() || isUuid(companyId.trim());
  const { data: partyMeta } = useParty(partyValid ? partyId : '');

  // Purchase-invoice / cost-only staff, or vendor parties → AP statement.
  useEffect(() => {
    const qs = searchParams.toString();
    const { canSeeAr, canSeeAp } = resolveAccountsArApVisibility(user);
    if (!canSeeAr && canSeeAp) {
      if (partyValid) {
        navigate(`/gl/ap/statement/${partyId}${qs ? `?${qs}` : ''}`, { replace: true });
      } else {
        navigate(`/gl/ap/aging${qs ? `?${qs}` : ''}`, { replace: true });
      }
      return;
    }
    if (!partyValid || !partyMeta) return;
    if (!isApPartyType(partyMeta.party_type)) return;
    navigate(`/gl/ap/statement/${partyId}${qs ? `?${qs}` : ''}`, { replace: true });
  }, [user, partyValid, partyMeta, partyId, searchParams, navigate]);

  const params = useMemo(
    () => ({
      as_of: asOf.trim() || undefined,
      company_id: companyId.trim() && isUuid(companyId.trim()) ? companyId.trim() : undefined,
    }),
    [asOf, companyId],
  );

  const { data, isLoading, isFetching, isError, error, refetch } = useArStatement(
    partyId,
    params,
    partyValid && filtersValid,
  );

  /** Always match the grid — never stale invoice_balance (99,193) or + pending (127,193). */
  const ledgerClosing = useMemo(() => {
    const lines = data?.lines ?? [];
    if (lines.length) {
      const last = lines[lines.length - 1]?.balance;
      if (last != null && Number.isFinite(last)) return last;
      return lines.reduce((sum, line) => sum + (line.debit ?? 0) - (line.credit ?? 0), 0);
    }
    return data?.closing_balance ?? data?.open_balance ?? data?.balance;
  }, [data]);

  const linesForPdf = useMemo((): StatementLine[] => {
    const lines = data?.lines ?? [];
    return lines.map((line, idx) => {
      const key = statementLineKey(line, idx);
      if (!Object.prototype.hasOwnProperty.call(notesByKey, key)) return line;
      const notes = notesByKey[key]?.trim() || undefined;
      return { ...line, notes };
    });
  }, [data?.lines, notesByKey]);

  useEffect(() => {
    setNotesByKey({});
  }, [partyId, asOf, companyId]);

  const handleDownloadPdf = async () => {
    if (!data) return;
    setPdfError(null);
    setPdfPending(true);
    try {
      await downloadGlStatementPdf(
        {
          ...data,
          lines: linesForPdf,
          closing_balance: ledgerClosing ?? data.closing_balance,
          open_balance: ledgerClosing ?? data.open_balance,
          balance: ledgerClosing ?? data.balance,
        },
        'ar',
      );
    } catch (err) {
      setPdfError(getErrorMessage(err) || 'Could not download statement PDF.');
    } finally {
      setPdfPending(false);
    }
  };

  if (!partyValid) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-[var(--color-danger-600)]">Invalid party id in URL.</p>
        <Button type="button" variant="secondary" onClick={() => navigate(AR_AGING_ROUTE)}>
          Back to AR Aging
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <button
            type="button"
            className="text-xs font-medium text-[var(--color-neutral-400)] hover:text-[var(--color-neutral-600)] mb-1"
            onClick={() => navigate(AR_AGING_ROUTE)}
          >
            ← AR Aging
          </button>
          <h2 className={appType.pageTitle}>
            Customer statement
          </h2>
          <p className="text-sm text-[var(--color-neutral-400)] mt-0.5">
            {data?.party_name || partyId} — posted invoices/receipts plus uninvoiced sale
            charges (GET /gl/ar/statement/:partyId).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="create"
            onClick={() => setOpeningOpen(true)}
            disabled={!partyValid || !canPostOpening}
            title={
              canPostOpening
                ? undefined
                : 'Needs gl.post / gl.view_aging / sale visibility (or Tenant Admin). Re-login after permissions change.'
            }
          >
            Opening balance
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() =>
              navigate(
                `/gl/ar/open-items?party_id=${encodeURIComponent(partyId)}${
                  companyId.trim() && isUuid(companyId.trim())
                    ? `&company_id=${encodeURIComponent(companyId.trim())}`
                    : ''
                }`,
              )
            }
          >
            Open items
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => navigate(`/gl/ar/aging?party_id=${encodeURIComponent(partyId)}`)}
          >
            Aging
          </Button>
          <Button type="button" variant="secondary" onClick={() => window.print()}>
            Print
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={!data || pdfPending || isLoading || isError}
            onClick={() => void handleDownloadPdf()}
          >
            <Download className="h-4 w-4" />
            {pdfPending ? 'Preparing PDF…' : 'Download PDF'}
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={!data || isLoading || isError || sendEmail.isPending}
            onClick={() => {
              setEmailMessage(null);
              setEmailOpen(true);
            }}
          >
            <Mail className="h-4 w-4" />
            Email
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => refetch()}
            disabled={isFetching || !filtersValid}
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {pdfError ? (
        <p className="text-sm text-[var(--color-danger-600)]" role="alert">
          {pdfError}
        </p>
      ) : null}
      {emailMessage ? (
        <p className="text-sm text-emerald-700" role="status">
          {emailMessage}
        </p>
      ) : null}

      <Card className="p-4 space-y-4">
        <AgingFilters
          asOf={asOf}
          onAsOfChange={setAsOf}
          partyId={partyId}
          onPartyIdChange={() => {}}
          companyId={companyId}
          onCompanyIdChange={setCompanyId}
        />

        {!filtersValid ? (
          <p className="text-sm text-[var(--color-danger-600)] py-6">Invalid company UUID.</p>
        ) : isError ? (
          <div className="space-y-3 py-8">
            <p className="flex items-start gap-2 text-sm text-[var(--color-danger-600)]">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              {getErrorMessage(error) || 'Failed to load customer statement.'}
            </p>
            <Button type="button" variant="secondary" onClick={() => refetch()}>
              Retry
            </Button>
          </div>
        ) : isLoading ? (
          <p className="text-sm text-[var(--color-neutral-400)] py-10 text-center">Loading…</p>
        ) : (
          <>
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-[var(--color-neutral-600)]">
              {data?.as_of ? <span>As of {data.as_of}</span> : null}
              {data?.opening_balance != null && data.opening_balance !== 0 ? (
                <span>Opening: {formatMoney(data.opening_balance, data.currency_code)}</span>
              ) : null}
              {(data?.invoice_balance ?? data?.invoiced) != null ? (
                <span>
                  Invoice balance:{' '}
                  {formatMoney(data?.invoice_balance ?? data?.invoiced, data?.currency_code)}
                </span>
              ) : null}
              {data?.pending_costing != null ? (
                <span>
                  Pending costing: {formatMoney(data.pending_costing, data.currency_code)}
                </span>
              ) : null}
              {data?.paid != null ? (
                <span>Paid: {formatMoney(data.paid, data.currency_code)}</span>
              ) : null}
              {ledgerClosing != null ? (
                <span className="font-medium text-[var(--color-neutral-800)]">
                  Closing balance: {formatMoney(ledgerClosing, data?.currency_code)}
                </span>
              ) : null}
            </div>
            <div className="overflow-x-auto">
              <p className="mb-2 text-[11px] text-[var(--color-neutral-500)]">
                Edit the Notes column before Download PDF — notes are included in the statement PDF.
              </p>
              <StatementTable
                lines={data?.lines ?? []}
                currencyCode={data?.currency_code}
                editableNotes
                notesByKey={notesByKey}
                onNoteChange={(key, notes) =>
                  setNotesByKey((prev) => ({ ...prev, [key]: notes }))
                }
              />
            </div>
            {(data?.pending_job_charges?.length ?? 0) > 0 ? (
              <div className="space-y-2 pt-2 border-t border-[var(--color-neutral-100)]">
                <h3 className="text-sm font-medium text-[var(--color-neutral-800)]">
                  Pending job charges (sale)
                </h3>
                <p className="text-xs text-[var(--color-neutral-500)]">
                  Uninvoiced SALE costing lines for this bill-to party. Mark paid uploads proof and
                  creates/posts the sale invoice + RECEIPT (POST /jobs/:id/charges/:chargeId/mark-paid).
                </p>
                <div className="overflow-x-auto">
                  <PendingJobChargesTable
                    charges={data?.pending_job_charges ?? []}
                    statementSide="AR"
                    onMarkedPaid={() => void refetch()}
                  />
                </div>
              </div>
            ) : null}
          </>
        )}
      </Card>

      <ShareEmailModal
        open={emailOpen}
        title="Email AR statement"
        isPending={sendEmail.isPending}
        onClose={() => setEmailOpen(false)}
        onSend={async (dto) => {
          const result = await sendEmail.mutateAsync(dto);
          setEmailOpen(false);
          setEmailMessage(formatShareEmailSuccess(result));
        }}
      />

      <PartyOpeningBalanceModal
        open={openingOpen}
        kind="ar"
        defaultPartyId={partyId}
        companyId={
          companyId.trim() && isUuid(companyId.trim()) ? companyId.trim() : undefined
        }
        onClose={() => setOpeningOpen(false)}
        onSuccess={() => void refetch()}
      />
    </div>
  );
}
