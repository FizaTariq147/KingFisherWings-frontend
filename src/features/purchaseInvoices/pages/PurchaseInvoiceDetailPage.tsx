import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { DetailPageTemplate } from '@/components/templates/DetailPageTemplate';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/Table';
import { InvoiceStatusBadge } from '@/features/invoices/components/InvoiceStatusBadge';
import { useJob } from '@/features/jobs/hooks/useJobs';
import { jobDisplayNumber } from '@/features/jobs/utils/jobRoute';
import { OpsContinuumRail } from '@/features/ops-activity';
import { StaffPurchaseInvoicePaymentProofPanel } from '@/features/payment-proofs/components/StaffPurchaseInvoicePaymentProofPanel';
import { adjustInvoiceAmountsWithProofs } from '@/features/payment-proofs/utils/adjustInvoiceAmountsWithProofs';
import { PURCHASE_INVOICE_ROUTE_PREFIX } from '../api/purchaseInvoice.api';
import {
  PURCHASE_INVOICE_STATUS_LABELS,
  PURCHASE_INVOICE_TYPE_LABELS,
  type PurchaseInvoiceType,
} from '../constants/purchaseInvoice.constants';
import {
  useDeletePurchaseInvoice,
  usePostPurchaseInvoice,
  usePurchaseInvoice,
  usePurchaseInvoicePaymentProofs,
} from '../hooks/usePurchaseInvoices';
import { getErrorMessage } from '../utils/getErrorMessage';
import { purchaseInvoiceDisplayNumber } from '../utils/normalizePurchaseInvoice';

function Field({ label, value }: { label: string; value?: string | number | null }) {
  return (
    <div>
      <dt className="text-xs text-[var(--color-neutral-400)]">{label}</dt>
      <dd className="text-sm text-[var(--color-neutral-800)] mt-0.5">{value ?? '—'}</dd>
    </div>
  );
}

export default function PurchaseInvoiceDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { data: invoice, isLoading, isError, error, refetch } = usePurchaseInvoice(id);
  const { data: proofs = [] } = usePurchaseInvoicePaymentProofs(id);
  const { data: linkedJob } = useJob(invoice?.job_id || '');
  const post = usePostPurchaseInvoice(id);
  const remove = useDeletePurchaseInvoice();
  const [pending, setPending] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const amounts = useMemo(() => {
    if (!invoice) return null;
    return adjustInvoiceAmountsWithProofs(
      {
        totalAmount:
          invoice.total_amount != null ? Number(invoice.total_amount) : undefined,
        paidAmount: invoice.paid_amount != null ? Number(invoice.paid_amount) : undefined,
        outstandingBalance:
          invoice.outstanding_balance != null
            ? Number(invoice.outstanding_balance)
            : undefined,
        status: invoice.status,
      },
      proofs,
    );
  }, [invoice, proofs]);

  if (isLoading) {
    return <p className="text-sm text-[var(--color-neutral-400)]">Loading…</p>;
  }
  if (isError || !invoice) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-[var(--color-danger-600)]">
          {getErrorMessage(error) || 'Purchase invoice not found.'}
        </p>
        <button type="button" className="text-sm underline" onClick={() => refetch()}>
          Retry
        </button>
      </div>
    );
  }

  const lines = invoice.lines ?? [];
  const displayStatus = amounts?.displayStatus || invoice.status;
  const canPost = invoice.status === 'DRAFT' || invoice.status === 'SUBMITTED';
  const editable = invoice.status === 'DRAFT';
  /** DELETE /purchase-invoices/:id — OpenAPI: Soft-delete a draft purchase invoice. */
  const canDelete = invoice.status === 'DRAFT';
  const displayPaid =
    amounts != null ? amounts.paidAmount : invoice.paid_amount != null ? Number(invoice.paid_amount) : undefined;
  const displayBalance =
    amounts != null
      ? amounts.remainingAmount
      : invoice.outstanding_balance != null
        ? Number(invoice.outstanding_balance)
        : undefined;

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
            onClick: () => navigate(`${PURCHASE_INVOICE_ROUTE_PREFIX}/${id}/edit`),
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
                () => post.mutateAsync(),
                'Purchase invoice posted. It will appear on the vendor portal for this party.',
              ),
            variant: 'primary' as const,
          },
        ]
      : []),
    ...(canDelete
      ? [
          {
            label: 'Delete',
            onClick: () => setConfirmDelete(true),
            variant: 'danger' as const,
          },
        ]
      : []),
  ];

  return (
    <>
      {actionError ? (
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
      ) : null}
      {actionMessage ? (
        <div
          role="status"
          className="mb-3 rounded-lg border px-3 py-2 text-sm"
          style={{
            background: 'var(--color-success-100)',
            borderColor: '#BBF7D0',
            color: 'var(--color-success-700)',
          }}
        >
          {actionMessage}
        </div>
      ) : null}

      <OpsContinuumRail
        entityType="PURCHASE_INVOICE"
        entityId={invoice.id}
        pathHints={invoice.path_hints ?? ['ops_continuum']}
        opsContinuum={invoice.ops_continuum}
        links={{
          jobId: invoice.job_id,
          purchaseInvoiceId: invoice.id,
        }}
      />
      <DetailPageTemplate
        reserveContinuumRail
        title={purchaseInvoiceDisplayNumber(invoice)}
        subtitle={
          invoice.invoice_type
            ? PURCHASE_INVOICE_TYPE_LABELS[invoice.invoice_type as PurchaseInvoiceType] ??
              invoice.invoice_type
            : invoice.party_name
        }
        statusLabel={
          PURCHASE_INVOICE_STATUS_LABELS[
            displayStatus as keyof typeof PURCHASE_INVOICE_STATUS_LABELS
          ] ?? displayStatus
        }
        statusTone={
          displayStatus === 'PAID'
            ? 'emerald'
            : displayStatus === 'CANCELLED' || displayStatus === 'VOID'
              ? 'rose'
              : displayStatus === 'SENT' ||
                  displayStatus === 'PARTIALLY_PAID' ||
                  displayStatus === 'SUBMITTED'
                ? 'amber'
                : 'slate'
        }
        backTo={PURCHASE_INVOICE_ROUTE_PREFIX}
        backLabel="Purchase Invoices"
        actions={headerActions}
        actionsDisabled={pending || post.isPending}
        tabs={[
          {
            key: 'overview',
            label: 'Overview',
            content: (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <InvoiceStatusBadge status={displayStatus} />
                </div>
                <Card>
                  <CardHeader>
                    <CardTitle>Details</CardTitle>
                  </CardHeader>
                  <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4 pt-0">
                    <Field label="Vendor" value={invoice.party_name || invoice.party_id} />
                    <Field label="Currency" value={invoice.currency_code} />
                    <Field label="Exchange rate" value={invoice.exchange_rate} />
                    <Field label="VAT rate %" value={invoice.vat_rate} />
                    <Field label="Invoice date" value={invoice.invoice_date} />
                    <Field label="Due date" value={invoice.due_date} />
                    <Field label="LPO" value={invoice.lpo_number} />
                    <Field
                      label="Job number"
                      value={
                        linkedJob
                          ? jobDisplayNumber(linkedJob)
                          : (invoice as { job_number?: string }).job_number
                      }
                    />
                    <Field label="Subtotal" value={invoice.subtotal} />
                    <Field label="Tax" value={invoice.tax_total} />
                    <Field
                      label="Total"
                      value={
                        invoice.total_amount != null
                          ? `${invoice.currency_code} ${invoice.total_amount}`
                          : undefined
                      }
                    />
                    <Field
                      label="Paid"
                      value={
                        displayPaid != null
                          ? `${invoice.currency_code} ${displayPaid}`
                          : undefined
                      }
                    />
                    <Field
                      label="Balance due"
                      value={
                        displayBalance != null
                          ? `${invoice.currency_code} ${displayBalance}`
                          : undefined
                      }
                    />
                    {amounts?.includesPendingProofs ? (
                      <Field
                        label="Pending proofs"
                        value={
                          amounts.pendingProofAmount != null
                            ? `${invoice.currency_code} ${amounts.pendingProofAmount}`
                            : undefined
                        }
                      />
                    ) : null}
                    <Field label="Remarks" value={invoice.remarks} />
                    <Field label="Internal notes" value={invoice.internal_notes} />
                  </dl>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle>Lines</CardTitle>
                  </CardHeader>
                  <div className="p-4 pt-0">
                    {lines.length === 0 ? (
                      <p className="text-sm text-[var(--color-neutral-400)]">No lines.</p>
                    ) : (
                      <Table className="min-w-[640px]">
                        <TableHeader>
                          <TableRow className="hover:bg-transparent">
                            <TableHead>Description</TableHead>
                            <TableHead>Qty</TableHead>
                            <TableHead>Unit price</TableHead>
                            <TableHead>Total</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {lines.map((line) => (
                            <TableRow key={line.id}>
                              <TableCell>{line.description || '—'}</TableCell>
                              <TableCell mono>{line.quantity}</TableCell>
                              <TableCell mono>{line.unit_price}</TableCell>
                              <TableCell mono>
                                {line.line_total != null ? line.line_total : '—'}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    )}
                  </div>
                </Card>
              </div>
            ),
          },
          {
            key: 'payment-proofs',
            label: 'Payment proofs',
            content: (
              <Card>
                <CardHeader>
                  <CardTitle>Payment proofs</CardTitle>
                </CardHeader>
                <div className="p-4 pt-0">
                  <StaffPurchaseInvoicePaymentProofPanel
                    purchaseInvoiceId={id}
                    currencyCode={invoice.currency_code}
                    invoiceStatus={invoice.status}
                    remainingAmount={
                      displayBalance != null
                        ? displayBalance
                        : invoice.total_amount != null
                          ? Number(invoice.total_amount)
                          : undefined
                    }
                  />
                </div>
              </Card>
            ),
          },
        ]}
      />

      <Modal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Delete purchase invoice?"
        size="sm"
        footer={
          <>
            <Button
              type="button"
              variant="secondary"
              disabled={pending || remove.isPending}
              onClick={() => setConfirmDelete(false)}
            >
              Close
            </Button>
            <Button
              type="button"
              variant="danger"
              disabled={pending || remove.isPending}
              onClick={() => {
                setConfirmDelete(false);
                void run(async () => {
                  await remove.mutateAsync(id);
                  navigate(PURCHASE_INVOICE_ROUTE_PREFIX);
                });
              }}
            >
              Delete
            </Button>
          </>
        }
      >
        <p className="text-sm text-[var(--color-neutral-700)]">
          Soft-delete draft{' '}
          <span className="font-medium text-[var(--color-neutral-900)]">
            {purchaseInvoiceDisplayNumber(invoice)}
          </span>{' '}
          (DELETE /purchase-invoices/:id).
        </p>
      </Modal>
    </>
  );
}
