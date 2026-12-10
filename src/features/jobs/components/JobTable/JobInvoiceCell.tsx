import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { isUuid } from '@/lib/isUuid';
import { invoiceService } from '@/features/invoices/services/invoice.service';
import { purchaseInvoiceService } from '@/features/purchaseInvoices/services/purchaseInvoice.service';
import {
  formatInvoiceStatusLabel,
  invoiceStatusToneClass,
  jobInvoiceFlags,
  pickPrimaryInvoiceStatus,
} from '@/features/auth/dashboard/utils/dashboardFormat';
import { jobKeys } from '../../hooks/useJobs';
import type { Job } from '../../types/job.types';

type InvoicePresence = {
  sale: boolean;
  purchase: boolean;
  saleStatus?: string;
  purchaseStatus?: string;
};

type Props = {
  job: Job;
  /** When true, hydrate missing flags via invoice list APIs. */
  hydrate?: boolean;
};

/**
 * Sale / Purchase ticks + status — same pattern as dashboard Active shipments.
 */
export function JobInvoiceCell({ job, hydrate = true }: Props) {
  const fromJob = jobInvoiceFlags(job);
  const needsHydrate =
    hydrate &&
    isUuid(job.id) &&
    (!fromJob.known || !fromJob.statusKnown);

  const { data: hydrated, isLoading, isFetching } = useQuery({
    queryKey: [...jobKeys.detail(job.id), 'job-table-invoice-flags'] as const,
    queryFn: async (): Promise<InvoicePresence> => {
      const [saleRes, purchaseRes] = await Promise.allSettled([
        invoiceService.list({ job_id: job.id, page: 1, limit: 10 }),
        purchaseInvoiceService.list({ job_id: job.id, page: 1, limit: 10 }),
      ]);
      const saleList = saleRes.status === 'fulfilled' ? saleRes.value.invoices ?? [] : [];
      const purchaseList =
        purchaseRes.status === 'fulfilled'
          ? purchaseRes.value.purchaseInvoices ?? []
          : [];
      // Same sale/purchase split as Active Shipments grid.
      const saleInvoices = saleList.filter((inv) => {
        const t = String(inv.invoice_type ?? '').toUpperCase();
        return (
          !t ||
          t.includes('CUSTOMER') ||
          t.includes('SALE') ||
          (t.includes('INVOICE') && !t.includes('PURCHASE'))
        );
      });
      const purchaseFromSaleApi = saleList.filter((inv) =>
        /PURCHASE|VENDOR|COST/i.test(String(inv.invoice_type ?? '')),
      );
      const purchaseInvoices = [...purchaseList, ...purchaseFromSaleApi];
      return {
        sale: saleInvoices.length > 0,
        purchase: purchaseInvoices.length > 0,
        saleStatus: pickPrimaryInvoiceStatus(saleInvoices.map((inv) => inv.status)),
        purchaseStatus: pickPrimaryInvoiceStatus(
          purchaseInvoices.map((inv) => inv.status),
        ),
      };
    },
    enabled: needsHydrate,
    staleTime: 60_000,
  });

  const presence = useMemo<InvoicePresence>(() => {
    const saleStatus = fromJob.saleStatus || hydrated?.saleStatus;
    const purchaseStatus = fromJob.purchaseStatus || hydrated?.purchaseStatus;
    // Match Active Shipments: a status string counts as presence even without has_* flags.
    return {
      sale: fromJob.sale ?? hydrated?.sale ?? Boolean(saleStatus),
      purchase: fromJob.purchase ?? hydrated?.purchase ?? Boolean(purchaseStatus),
      saleStatus,
      purchaseStatus,
    };
  }, [fromJob, hydrated]);

  if (needsHydrate && (isLoading || isFetching) && !hydrated) {
    return <span className="text-[11px] text-[var(--color-neutral-400)]">…</span>;
  }

  return (
    <div className="min-w-[132px] space-y-1.5">
      <InvoiceSide label="Sale" present={presence.sale} status={presence.saleStatus} />
      <InvoiceSide
        label="Purchase"
        present={presence.purchase}
        status={presence.purchaseStatus}
      />
    </div>
  );
}

function InvoiceSide({
  label,
  present,
  status,
}: {
  label: string;
  present: boolean;
  status?: string;
}) {
  return (
    <div className="flex items-center gap-1.5 text-[11px]">
      <span className="w-14 shrink-0 text-[var(--color-neutral-500)]">{label}</span>
      {present ? (
        <span className="inline-flex min-w-0 items-center gap-1.5">
          <Check
            className="h-3.5 w-3.5 shrink-0 text-[var(--dash-tone-success-soft,#3BA066)]"
            strokeWidth={2.5}
            aria-label={`${label} invoice created`}
          />
          {status ? (
            <span
              className={cn(
                'truncate rounded-full px-2 py-0.5 text-[10px] font-semibold',
                invoiceStatusToneClass(status),
              )}
            >
              {formatInvoiceStatusLabel(status)}
            </span>
          ) : null}
        </span>
      ) : (
        <span className="text-[var(--color-neutral-400)]">—</span>
      )}
    </div>
  );
}
