import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { DetailPageTemplate } from '@/components/templates/DetailPageTemplate';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { PdfReadyModal } from '@/features/files/components/PdfReadyModal';
import { formatPdfFilename } from '@/features/files/utils/pdfFilename';
import { useJob } from '@/features/jobs/hooks/useJobs';
import { jobDisplayNumber } from '@/features/jobs/utils/jobRoute';
import { isUuid } from '@/lib/isUuid';
import { useOrganizationProfile } from '@/features/organization/hooks/useOrganizationProfile';
import { useParty } from '@/features/parties/hooks/useParties';
import { useTenantCompanies } from '@/features/users/hooks/useTenantCompanies';
import { INVOICE_ROUTE_PREFIX } from '../api/invoice.api';
import { StaffMarkPaidPanel } from '@/features/payment-proofs/components/StaffMarkPaidPanel';
import { StaffPaymentProofReviewPanel } from '@/features/payment-proofs/components/StaffPaymentProofReviewPanel';
import { useInvoicePaymentProofs } from '@/features/payment-proofs/hooks/usePaymentProofs';
import { adjustInvoiceAmountsWithProofs } from '@/features/payment-proofs/utils/adjustInvoiceAmountsWithProofs';
import { InvoiceOnlinePaymentsPanel } from '@/features/online-payments/components/InvoiceOnlinePaymentsPanel';
import { OpsContinuumRail } from '@/features/ops-activity';
import {
  InvoiceConfirmModal,
  type InvoiceConfirmKind,
} from '../components/InvoiceConfirmModal';
import { InvoiceEmailModal } from '../components/InvoiceEmailModal';
import { InvoiceHistoryPanel } from '../components/InvoiceHistoryPanel';
import { InvoiceLinesEditor } from '../components/InvoiceLinesEditor';
import { InvoiceStatusBadge } from '../components/InvoiceStatusBadge';
import {
  INVOICE_STATUS_LABELS,
  INVOICE_TYPE_LABELS,
  type InvoiceType,
} from '../constants/invoice.constants';
import { useInvoiceActions, useInvoicePdf } from '../hooks/useInvoiceActions';
import { useDeleteInvoice, useInvoice } from '../hooks/useInvoices';
import { fetchOrganizationLogoBytes } from '@/features/organization/utils/embedOrganizationPdfLogo';
import { generateInvoicePdfChoice, INVOICE_V2_FALLBACK_NOTICE, renderInvoiceV2InBrowser } from '@/features/reports/engine/invoiceV2Gate';
import { readDefaultPdfStyle, reportsEngine } from '@/features/reports/engine/reportsEngine';
import { generateInvoicePdf } from '../utils/generateInvoicePdf';
import { getErrorMessage } from '../utils/getErrorMessage';
import { invoiceToPdfModel } from '../utils/invoiceToPdfModel';
import { loadInvoiceJobForPdf } from '../utils/loadInvoiceJobForPdf';
import { invoiceDisplayNumber } from '../utils/normalizeInvoice';
import { resolveInvoicePdfBankAccountsAsync } from '../utils/resolveInvoicePdfBankAccounts';
import { resolveInvoicePdfCompanyAsync } from '../utils/resolveInvoicePdfCompany';
import { buildInvoiceFresaCatalogPath } from '@/features/reports/constants/fresaPdfParity.constants';

function Field({ label, value }: { label: string; value?: string | number | null }) {
  return (
    <div>
      <dt className="text-xs text-[var(--color-neutral-400)]">{label}</dt>
      <dd className="text-sm text-[var(--color-neutral-800)] mt-0.5">{value ?? '—'}</dd>
    </div>
  );
}

export default function InvoiceDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const {
    data: invoice,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useInvoice(id);
  const { data: proofs = [] } = useInvoicePaymentProofs(id, Boolean(id));
  const actions = useInvoiceActions(id);
  const remove = useDeleteInvoice();
  const { data: pdfInfo, refetch: refetchPdf } = useInvoicePdf(id, Boolean(id));
  const { data: party } = useParty(invoice?.party_id || '');
  const { data: job } = useJob(invoice?.job_id || '');
  const { data: companies = [] } = useTenantCompanies(true);
  const { data: orgProfile } = useOrganizationProfile();
  const [pending, setPending] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [emailOpen, setEmailOpen] = useState(false);
  const [pdfReadyOpen, setPdfReadyOpen] = useState(false);
  const [pdfReadyUrl, setPdfReadyUrl] = useState<string | null>(null);
  const [pdfReadyBlob, setPdfReadyBlob] = useState<Blob | null>(null);
  const [confirmKind, setConfirmKind] = useState<InvoiceConfirmKind | null>(null);

  const amounts = useMemo(
    () =>
      adjustInvoiceAmountsWithProofs(
        {
          totalAmount: invoice?.total_amount,
          paidAmount: invoice?.paid_amount,
          outstandingBalance: invoice?.outstanding_balance,
          status: invoice?.status,
        },
        proofs,
      ),
    [
      invoice?.total_amount,
      invoice?.paid_amount,
      invoice?.outstanding_balance,
      invoice?.status,
      proofs,
    ],
  );

  if (!isUuid(id)) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-[var(--color-danger-600)]">
          Invalid invoice link. Go back to the invoice list and open the invoice again.
        </p>
        <button
          type="button"
          className="text-sm underline"
          onClick={() => navigate(INVOICE_ROUTE_PREFIX)}
        >
          Back to invoices
        </button>
      </div>
    );
  }

  if (isLoading || (isFetching && !invoice && !isError)) {
    return <p className="text-sm text-[var(--color-neutral-400)]">Loading…</p>;
  }
  if (isError && !invoice) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-[var(--color-danger-600)]">
          {getErrorMessage(error) || 'Invoice not found.'}
        </p>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="text-sm underline" onClick={() => refetch()}>
            Retry
          </button>
          <button
            type="button"
            className="text-sm underline"
            onClick={() => navigate(INVOICE_ROUTE_PREFIX)}
          >
            Back to invoices
          </button>
        </div>
      </div>
    );
  }
  if (!invoice) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-[var(--color-danger-600)]">Invoice not found.</p>
        <button
          type="button"
          className="text-sm underline"
          onClick={() => navigate(INVOICE_ROUTE_PREFIX)}
        >
          Back to invoices
        </button>
      </div>
    );
  }

  const editable = invoice.status === 'DRAFT';
  const canPost = invoice.status === 'DRAFT';
  const canCancel = !['CANCELLED', 'VOID', 'PAID'].includes(invoice.status);
  /** DELETE /invoices/:id — OpenAPI: Soft-delete a draft invoice. */
  const canDelete = invoice.status === 'DRAFT';
  const invoiceNumber = invoiceDisplayNumber(invoice);
  const pdfFileName = formatPdfFilename(invoiceNumber, 'invoice');
  const companyMatch =
    companies.find((c) => c.id && invoice.company_id && c.id === invoice.company_id) || companies[0];

  const buildClientPdf = async () => {
    // Always reload job + containers + port/vessel labels so SHIPMENT DETAILS is dynamic.
    // Default face = KingFisher TAX INVOICE / STATEMENT OF CHARGES (dynamic logo + org + lines).
    const pdfJob = (await loadInvoiceJobForPdf(invoice.job_id)) || job || null;
    const [company, bankAccounts] = await Promise.all([
      resolveInvoicePdfCompanyAsync({
        profile: orgProfile,
        companyName: companyMatch?.name,
      }),
      resolveInvoicePdfBankAccountsAsync(),
    ]);
    return generateInvoicePdf(
      invoiceToPdfModel(invoice, {
        party,
        job: pdfJob,
        company,
        bankAccounts,
      }),
    );
  };

  const openClientPdf = async (alsoGenerateServer: boolean) => {
    setActionError(null);
    setActionMessage(null);
    setPending(true);
    setPdfReadyUrl(null);
    setPdfReadyBlob(null);
    setPdfReadyOpen(true);
    try {
      const style = [companyMatch, orgProfile]
        .map((source) => readDefaultPdfStyle(source))
        .find((value) => value !== 'classic') || 'classic';
      const result = await generateInvoicePdfChoice({
        engine: reportsEngine(),
        style,
        renderClassic: buildClientPdf,
        renderV2: async () => {
          const profile = orgProfile as { logo_url?: string; logoUrl?: string } | null | undefined;
          const logoBytes = await fetchOrganizationLogoBytes(profile?.logo_url || profile?.logoUrl || null);
          let logoBase64: string | undefined;
          if (logoBytes) {
            const view = new Uint8Array(logoBytes);
            let binary = '';
            for (let index = 0; index < view.length; index += 0x8000) {
              binary += String.fromCharCode(...view.subarray(index, index + 0x8000));
            }
            logoBase64 = btoa(binary);
          }
          const pdfJob = (await loadInvoiceJobForPdf(invoice.job_id)) || job || null;
          return renderInvoiceV2InBrowser({
            code: style,
            invoice,
            job: pdfJob,
            party,
            organization: orgProfile,
            logoBase64,
          });
        },
      });
      setPdfReadyBlob(result.blob);
      setActionMessage(result.notice || 'PDF ready.');
      if (alsoGenerateServer) {
        try {
          const info = await actions.generatePdf.mutateAsync();
          let url = info?.pdf_url || info?.customer_pdf_url;
          for (let attempt = 0; attempt < 8 && !url; attempt += 1) {
            await new Promise((resolve) => {
              window.setTimeout(resolve, 1500);
            });
            try {
              const refreshed = await refetchPdf();
              url = refreshed.data?.pdf_url || refreshed.data?.customer_pdf_url || url;
            } catch {
              /* PDF info may lag while generation runs */
            }
          }
          if (url) setPdfReadyUrl(url);
        } catch {
          // Client layout already shown — server generate is best-effort for stored/email PDFs.
        }
      }
      refetch();
    } catch (err) {
      setPdfReadyOpen(false);
      setActionError(getErrorMessage(err));
    } finally {
      setPending(false);
    }
  };

  const run = async (fn: () => Promise<unknown>, successMsg?: string) => {
    setActionError(null);
    setActionMessage(null);
    setPending(true);
    try {
      await fn();
      setActionMessage(successMsg || 'Action completed.');
      refetch();
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setPending(false);
    }
  };

  const headerActions = [
    ...(editable
      ? [
          {
            label: 'Edit',
            onClick: () => navigate(`${INVOICE_ROUTE_PREFIX}/${id}/edit`),
            variant: 'secondary' as const,
          },
        ]
      : []),
    ...(canPost
      ? [
          {
            label: 'Post',
            onClick: () =>
              void run(
                () => actions.post.mutateAsync(),
                'Invoice posted. It will appear on the customer portal for this party.',
              ),
            variant: 'primary' as const,
          },
        ]
      : []),
    ...(invoice.status === 'POSTED'
      ? [
          {
            label: 'Credit note',
            onClick: () => navigate(`/credit-notes/new?invoice=${id}`),
            variant: 'secondary' as const,
          },
          {
            label: 'Debit note',
            onClick: () => navigate(`/debit-notes/new?invoice=${id}`),
            variant: 'secondary' as const,
          },
          {
            label: 'Payment request',
            onClick: () => navigate(`/payment-requests/new?invoice=${id}`),
            variant: 'secondary' as const,
          },
        ]
      : []),
    {
      label: 'Send',
      onClick: () => setEmailOpen(true),
      variant: 'secondary' as const,
    },
    {
      label: 'Generate PDF',
      onClick: () => {
        if (invoice.status === 'DRAFT') {
          setConfirmKind('draft-pdf');
          return;
        }
        void openClientPdf(true);
      },
      variant: 'secondary' as const,
    },
    {
      label: 'Formats',
      onClick: () =>
        navigate(
          buildInvoiceFresaCatalogPath(id, {
            job_id: invoice?.job_id,
            party_id: invoice?.party_id,
          }),
        ),
      variant: 'secondary' as const,
    },
    {
      label: 'Reports catalog',
      onClick: () =>
        navigate(
          buildInvoiceFresaCatalogPath(id, {
            job_id: invoice?.job_id,
            party_id: invoice?.party_id,
          }),
        ),
      variant: 'secondary' as const,
    },
    ...(canCancel
      ? [
          {
            label: 'Cancel',
            onClick: () => setConfirmKind('cancel'),
            variant: 'danger' as const,
          },
        ]
      : []),
    ...(canDelete
      ? [
          {
            label: 'Delete',
            onClick: () => setConfirmKind('delete'),
            variant: 'danger' as const,
          },
        ]
      : []),
  ];

  const closeConfirm = () => setConfirmKind(null);

  const handleConfirm = () => {
    if (confirmKind === 'draft-pdf') {
      closeConfirm();
      void openClientPdf(true);
      return;
    }
    if (confirmKind === 'cancel') {
      closeConfirm();
      void run(() => actions.cancel.mutateAsync(), 'Invoice cancelled.');
      return;
    }
    if (confirmKind === 'delete') {
      closeConfirm();
      void run(async () => {
        await remove.mutateAsync(id);
        navigate(INVOICE_ROUTE_PREFIX);
      });
    }
  };

  const handlePostThenGenerate = () => {
    closeConfirm();
    void (async () => {
      setActionError(null);
      setActionMessage(null);
      setPending(true);
      try {
        await actions.post.mutateAsync();
        setActionMessage(
          'Invoice posted. It will appear on the customer portal for this party.',
        );
        await refetch();
        setPending(false);
        await openClientPdf(true);
      } catch (err) {
        setActionError(getErrorMessage(err));
        setPending(false);
      }
    })();
  };

  return (
    <>
      <OpsContinuumRail
        entityType="INVOICE"
        entityId={invoice.id}
        pathHints={invoice.path_hints ?? ['ops_continuum']}
        opsContinuum={invoice.ops_continuum}
        links={{
          jobId: invoice.job_id,
          invoiceId: invoice.id,
        }}
      />
      {actionError && (
        <div
          role="alert"
          className="mb-3 rounded-lg border px-3 py-2 text-sm"
          style={{
            background: 'var(--color-danger-100)',
            borderColor: '#FECACA',
            color: 'var(--color-danger-700)',
          }}
        >
          {actionError}
        </div>
      )}
      {actionMessage && (
        <div
          role="status"
          className="mb-3 rounded-lg border px-3 py-2 text-sm"
          style={actionMessage === INVOICE_V2_FALLBACK_NOTICE ? {
            background: 'var(--color-warning-100, #FEF3C7)',
            borderColor: '#FCD34D',
            color: 'var(--color-warning-800, #92400E)',
          } : {
            background: 'var(--color-success-100)',
            borderColor: '#BBF7D0',
            color: 'var(--color-success-700)',
          }}
        >
          {actionMessage}
        </div>
      )}

      <DetailPageTemplate
        reserveContinuumRail
        title={invoiceNumber}
        subtitle={
          invoice.invoice_type
            ? INVOICE_TYPE_LABELS[invoice.invoice_type as InvoiceType] ?? invoice.invoice_type
            : invoice.party_name
        }
        statusLabel={
          INVOICE_STATUS_LABELS[amounts.displayStatus as keyof typeof INVOICE_STATUS_LABELS] ??
          amounts.displayStatus
        }
        statusTone={
          amounts.displayStatus === 'PAID'
            ? 'emerald'
            : amounts.displayStatus === 'CANCELLED' || amounts.displayStatus === 'VOID'
              ? 'rose'
              : amounts.displayStatus === 'SENT' || amounts.displayStatus === 'PARTIALLY_PAID'
                ? 'amber'
                : 'slate'
        }
        backTo={INVOICE_ROUTE_PREFIX}
        backLabel="Invoices"
        actions={headerActions}
        actionsDisabled={pending}
        tabs={[
          {
            key: 'overview',
            label: 'Overview',
            content: (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <InvoiceStatusBadge status={amounts.displayStatus} />
                </div>
                <Card>
                  <CardHeader>
                    <CardTitle>Details</CardTitle>
                  </CardHeader>
                  <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4 pt-0">
                    <Field label="Party" value={invoice.party_name || invoice.party_id} />
                    <Field label="Currency" value={invoice.currency_code} />
                    <Field label="Exchange rate" value={invoice.exchange_rate} />
                    <Field label="VAT rate %" value={invoice.vat_rate} />
                    <Field label="Invoice date" value={invoice.invoice_date} />
                    <Field label="Due date" value={invoice.due_date} />
                    <Field label="LPO" value={invoice.lpo_number} />
                    <Field
                      label="Job number"
                      value={
                        job
                          ? jobDisplayNumber(job)
                          : invoice.job_number || undefined
                      }
                    />
                    <Field label="Subtotal" value={invoice.subtotal} />
                    <Field label="Tax" value={invoice.tax_total} />
                    <div>
                      <dt className="text-xs text-[var(--color-neutral-400)]">Total</dt>
                      <dd className="mt-0.5 text-sm text-[var(--color-neutral-800)]">
                        {amounts.totalAmount != null || invoice.total_amount != null
                          ? `${invoice.currency_code} ${amounts.totalAmount ?? invoice.total_amount}`
                          : '—'}
                        <span className="mt-0.5 block text-xs tabular-nums text-[var(--color-neutral-500)]">
                          Paid {invoice.currency_code} {amounts.paidAmount}
                          {amounts.includesPendingProofs ? ' (incl. pending proof)' : ''}
                        </span>
                      </dd>
                    </div>
                    <Field
                      label="Paid"
                      value={`${invoice.currency_code} ${amounts.paidAmount}`}
                    />
                    <Field
                      label="Balance due"
                      value={`${invoice.currency_code} ${amounts.remainingAmount}`}
                    />
                    <Field label="Remarks" value={invoice.remarks} />
                    <Field label="Internal notes" value={invoice.internal_notes} />
                  </dl>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle>PDF</CardTitle>
                  </CardHeader>
                  <div className="p-4 pt-0 text-sm">
                    <button
                      type="button"
                      className="font-medium text-[var(--color-primary-600)] hover:underline disabled:opacity-50"
                      disabled={pending}
                      onClick={() => void openClientPdf(false)}
                    >
                      Open PDF
                    </button>
                  </div>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle>Payment proofs</CardTitle>
                  </CardHeader>
                  <div className="space-y-4 p-4 pt-0">
                    {amounts.remainingAmount > 0 ? (
                      <StaffMarkPaidPanel
                        invoiceId={id}
                        remainingAmount={amounts.remainingAmount}
                        currencyCode={invoice.currency_code}
                      />
                    ) : null}
                    <StaffPaymentProofReviewPanel invoiceId={id} />
                  </div>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle>Online payments</CardTitle>
                  </CardHeader>
                  <InvoiceOnlinePaymentsPanel
                    invoiceId={id}
                    invoicePaidAmount={amounts.paidAmount}
                    invoiceRemainingAmount={amounts.remainingAmount}
                    invoiceTotalAmount={amounts.totalAmount}
                    invoiceStatus={amounts.displayStatus}
                    currencyCode={invoice.currency_code}
                  />
                </Card>
                <InvoiceLinesEditor
                  invoiceId={id}
                  lines={invoice.lines ?? []}
                  editable={editable}
                />
              </div>
            ),
          },
          {
            key: 'history',
            label: 'History',
            content: (
              <Card>
                <CardHeader>
                  <CardTitle>Change history</CardTitle>
                </CardHeader>
                <div className="p-4 pt-0">
                  <InvoiceHistoryPanel invoiceId={id} />
                </div>
              </Card>
            ),
          },
        ]}
      />

      <InvoiceEmailModal
        open={emailOpen}
        isPending={actions.send.isPending || actions.generatePdf.isPending}
        defaultTo={party?.email || ''}
        onClose={() => setEmailOpen(false)}
        onSend={async (dto) => {
          try {
            const { ensureInvoiceEmailPdf } = await import('../utils/ensureInvoiceEmailPdf');
            const pdf = await ensureInvoiceEmailPdf({
              invoice,
              party,
              job,
              companyName: companyMatch?.name,
              orgProfile,
            });
            // SMTP: attach client KingFisher PDF (multipart / pdf_base64 per live OpenAPI).
            await actions.send.mutateAsync({
              dto,
              pdfBlob: pdf.blob,
              fileName: pdf.fileName,
            });
            const { formatShareEmailSuccess } = await import('@/features/shared/share-email');
            setActionMessage(formatShareEmailSuccess({}) || 'Invoice email sent.');
            setEmailOpen(false);
            setActionError(null);
            refetch();
          } catch (err) {
            // Modal shows the error; keep page error banner in sync for SMTP/503.
            setActionMessage(null);
            setActionError(
              err instanceof Error ? err.message : 'Could not send invoice email.',
            );
          }
        }}
      />

      <PdfReadyModal
        open={pdfReadyOpen}
        onClose={() => {
          setPdfReadyOpen(false);
          setPdfReadyBlob(null);
          setPdfReadyUrl(null);
        }}
        blob={pdfReadyBlob}
        url={pdfReadyBlob ? null : pdfReadyUrl}
        title="Invoice PDF ready"
        fileName={pdfFileName}
        skipBranding
        description="Your invoice PDF was created successfully."
      />

      <InvoiceConfirmModal
        open={confirmKind != null}
        kind={confirmKind ?? 'draft-pdf'}
        invoiceLabel={invoiceNumber}
        isPending={pending}
        canPost={canPost}
        onClose={closeConfirm}
        onConfirm={handleConfirm}
        onPostThenGenerate={
          confirmKind === 'draft-pdf' ? handlePostThenGenerate : undefined
        }
      />
    </>
  );
}
