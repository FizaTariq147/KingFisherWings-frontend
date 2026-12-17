import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { PdfViewerModal } from '@/features/files/components/PdfViewerModal';
import { usePdfViewer } from '@/features/files/hooks/usePdfViewer';
import { CatalogFormatEditValuesPanel } from '../components/ReportCatalog/CatalogFormatEditValuesPanel';
import type { InvoiceFormatPreview } from '../types/invoiceFormatPreview.types';
import { generateInvoiceFormatLayoutPdf } from '../utils/generateInvoiceFormatLayoutPdf';
import {
  generateCatalogLayoutPdf,
  hasCatalogLayoutPdf,
  prefersDedicatedClientPdfOverPack,
  type GenerateCatalogLayoutPdfOptions,
} from '../utils/generateCatalogLayoutPdf';
import {
  catalogContextCacheKey,
  resolveCatalogContextPdfData,
} from '../utils/resolveCatalogContextPdfData';
import type { ReportContextIds } from '../utils/reportParameterUtils';
import { resolveReportOrgChrome } from '../utils/resolveReportOrgChrome';
import { supportsTemplateV2 } from '../engines/preview/renderTemplateV2Pdf';
import { hasOfficialSamplePdf } from '../utils/preferOfficialSamplePdf';
import {
  FRESA_REFERENCE_SAMPLE_LABEL,
  REPORT_PDF_WORKFLOW,
} from '../utils/reportPdfWorkflow';
import { isOfficialMeasuredNativeCode } from '../templates/official';
import { coalesceCompanyName } from '../templates/official/officialBranding';
import { isReferenceAccuratePdfCode } from '../templates/referenceAccurate';
import type { InvoiceFormatPdfData } from '../utils/invoiceFormatToInvoicePdfModel';
import {
  saveFormatEditValues,
  type FormatEditValues,
} from '../utils/saveFormatEditValues';

type UseCatalogFormatLayoutPdfArgs = {
  autoOpen?: boolean;
  preview: InvoiceFormatPreview | null | undefined;
  fileName: string;
  title?: string;
  context?: ReportContextIds | null;
  /** When set, invoice format-payload enrich is attempted. */
  formatCode?: string;
  /** Passed through to `generateCatalogLayoutPdf` (HAWB official, DO template-v2, …). */
  catalogGenerateOptions?: Partial<GenerateCatalogLayoutPdfOptions>;
};

/** Invoice, job, or quotation deep-link → always entity-bound (no pin demo restore). */
export function forceCatalogFormatEntityBound(
  context?: ReportContextIds | null,
): boolean {
  return Boolean(
    context?.invoice_id?.trim() ||
      context?.job_id?.trim() ||
      context?.quotation_id?.trim(),
  );
}

/**
 * Shared auto-open layout PDF preview with optional live entity hydration
 * from report catalogue deep-link context (invoice / quotation / job / party).
 */
export function useCatalogFormatLayoutPdf({
  autoOpen = true,
  preview,
  fileName,
  title,
  context,
  formatCode,
  catalogGenerateOptions,
}: UseCatalogFormatLayoutPdfArgs) {
  const viewer = usePdfViewer();
  const [error, setError] = useState<string | null>(null);
  const [boundLabel, setBoundLabel] = useState<string | null>(null);
  const [lastData, setLastData] = useState<InvoiceFormatPdfData | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const openedFor = useRef<string | null>(null);
  const contextKey = catalogContextCacheKey(context);
  const previewCode = preview?.code;
  const canEditValues = forceCatalogFormatEntityBound(context);

  const buildPdfBlob = useCallback(
    async (dataOverrides?: Partial<InvoiceFormatPdfData>) => {
      if (!preview || !previewCode) {
        throw new Error('Format preview is not available.');
      }
      const [data, orgChrome] = await Promise.all([
        resolveCatalogContextPdfData(context, {
          formatCode: formatCode || previewCode,
        }),
        resolveReportOrgChrome(),
      ]);
      const forceBound = forceCatalogFormatEntityBound(context);
      if (forceBound) data.entityBound = true;
      const label =
        data.invoiceNumber ||
        data.jobNumber ||
        data.billToName ||
        (contextKey ? 'live record' : null);
      setBoundLabel(
        label
          ? `bound to ${label}`
          : hasOfficialSamplePdf(previewCode)
            ? `${FRESA_REFERENCE_SAMPLE_LABEL}. Preview uses Freightnest native with your organization branding.`
            : null,
      );
      const merged: InvoiceFormatPdfData = {
        ...data,
        ...dataOverrides,
        entityBound: forceBound || data.entityBound || dataOverrides?.entityBound,
        companyName: coalesceCompanyName(
          dataOverrides?.companyName || data.companyName,
          orgChrome.company,
        ),
        companyAddress:
          dataOverrides?.companyAddress || data.companyAddress || orgChrome.address,
        companyWeb: dataOverrides?.companyWeb || data.companyWeb || orgChrome.web,
        companyPhone: dataOverrides?.companyPhone || data.companyPhone || orgChrome.phone,
        companyEmail: dataOverrides?.companyEmail || data.companyEmail || orgChrome.email,
        logoUrl: dataOverrides?.logoUrl || data.logoUrl || orgChrome.logoUrl,
      };
      setLastData(merged);
      // Dedicated pdf-lib faces (Arrival Notice SEA Without Charges, etc.) must
      // never fall through to JSON pin shells that clip titles to "CARGO ARRIV".
      const preferCatalog =
        prefersDedicatedClientPdfOverPack(previewCode) ||
        hasCatalogLayoutPdf(previewCode) ||
        supportsTemplateV2(previewCode) ||
        merged.entityBound ||
        isOfficialMeasuredNativeCode(previewCode) ||
        isReferenceAccuratePdfCode(previewCode) ||
        hasOfficialSamplePdf(previewCode);
      if (preferCatalog) {
        const generated = await generateCatalogLayoutPdf(previewCode, merged, {
          logoUrl: orgChrome.logoUrl,
          preferTemplateV2:
            catalogGenerateOptions?.preferTemplateV2 ??
            (!prefersDedicatedClientPdfOverPack(previewCode) &&
              !isOfficialMeasuredNativeCode(previewCode) &&
              !isReferenceAccuratePdfCode(previewCode)),
          preferHawbOfficial:
            catalogGenerateOptions?.preferHawbOfficial ??
            /^HAWB_/i.test(previewCode),
          purpose: 'generate',
          workflow: REPORT_PDF_WORKFLOW.FREIGHTNEST_GENERATE,
          ...catalogGenerateOptions,
        });
        if (generated) return generated.blob;
      }
      return generateInvoiceFormatLayoutPdf(preview, merged, {
        chrome: orgChrome,
        logoUrl: orgChrome.logoUrl,
      });
    },
    [catalogGenerateOptions, context, contextKey, formatCode, preview, previewCode],
  );

  const openPdf = useCallback(
    async (opts?: { force?: boolean; dataOverrides?: Partial<InvoiceFormatPdfData> }) => {
      if (!preview || !previewCode) return;
      const key = `${previewCode}:${contextKey}`;
      if (!opts?.force && openedFor.current === key) return;

      setError(null);
      try {
        await viewer.loadPreview(
          () => buildPdfBlob(opts?.dataOverrides),
          { fileName, title: title || preview.name },
        );
        openedFor.current = key;
      } catch (err: unknown) {
        openedFor.current = null;
        setError(err instanceof Error ? err.message : 'Could not open PDF.');
      }
    },
    [buildPdfBlob, contextKey, fileName, preview, previewCode, title, viewer],
  );

  useEffect(() => {
    if (!autoOpen || !preview || !previewCode) return;
    let cancelled = false;
    void openPdf().then(() => {
      if (cancelled) openedFor.current = null;
    });
    return () => {
      cancelled = true;
      openedFor.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- open once per code / context
  }, [autoOpen, previewCode, contextKey, fileName, formatCode]);

  const saveAndRegenerate = useCallback(
    async (values: FormatEditValues) => {
      setSaving(true);
      setSaveError(null);
      try {
        const result = await saveFormatEditValues({
          context,
          values,
          previous: lastData,
        });
        openedFor.current = null;
        await openPdf({ force: true });
        if (result.skipped.length) {
          // Keep panel open with a warning so backend gaps are visible.
          setSaveError(
            `Saved: ${result.saved.join(', ') || 'ok'}. Not persisted (needs backend): ${result.skipped.join('; ')}.`,
          );
        } else {
          setEditOpen(false);
        }
      } catch (err: unknown) {
        setSaveError(
          err instanceof Error ? err.message : 'Could not save values. PDF was not refreshed.',
        );
      } finally {
        setSaving(false);
      }
    },
    [context, lastData, openPdf],
  );

  return {
    viewer,
    error,
    preview,
    boundLabel,
    canEditValues,
    editOpen,
    setEditOpen,
    lastData,
    saving,
    saveError,
    saveAndRegenerate,
  };
}

type CatalogFormatLayoutPdfState = ReturnType<typeof useCatalogFormatLayoutPdf>;

/** Wire Edit values + PDF modal from `useCatalogFormatLayoutPdf`. */
export function CatalogFormatPdfViewerShell({
  viewer,
  error,
  title,
  boundLabel,
  canEditValues,
  editOpen,
  onEditOpenChange,
  lastData,
  saving,
  saveError,
  onSaveAndRegenerate,
  layoutPdf,
}: {
  viewer?: ReturnType<typeof usePdfViewer>;
  error?: string | null;
  title?: string;
  boundLabel?: string | null;
  canEditValues?: boolean;
  editOpen?: boolean;
  onEditOpenChange?: (open: boolean) => void;
  lastData?: InvoiceFormatPdfData | null;
  saving?: boolean;
  saveError?: string | null;
  onSaveAndRegenerate?: (values: FormatEditValues) => void | Promise<void>;
  /** Preferred: pass the full hook result. */
  layoutPdf?: CatalogFormatLayoutPdfState;
}) {
  const resolvedViewer = layoutPdf?.viewer ?? viewer;
  const resolvedError = layoutPdf?.error ?? error ?? null;
  const resolvedBound = layoutPdf?.boundLabel ?? boundLabel;
  const resolvedCanEdit = layoutPdf?.canEditValues ?? canEditValues;
  const resolvedEditOpen = layoutPdf?.editOpen ?? editOpen;
  const resolvedLastData = layoutPdf?.lastData ?? lastData;
  const resolvedSaving = layoutPdf?.saving ?? saving;
  const resolvedSaveError = layoutPdf?.saveError ?? saveError;
  const openEdit = onEditOpenChange ?? layoutPdf?.setEditOpen;
  const saveFn = onSaveAndRegenerate ?? layoutPdf?.saveAndRegenerate;
  const showEdit = Boolean(resolvedCanEdit && openEdit && saveFn);

  if (!resolvedViewer) return null;

  return (
    <>
      {resolvedBound ? (
        <p className="text-xs text-[var(--color-success-700)]" role="status">
          Catalogue PDF {resolvedBound}
        </p>
      ) : null}
      {resolvedError ? (
        <p role="alert" className="text-sm text-[var(--color-danger-600)]">
          {resolvedError}
        </p>
      ) : null}
      <PdfViewerModal
        open={resolvedViewer.open}
        onClose={resolvedViewer.close}
        src={resolvedViewer.src}
        blob={resolvedViewer.blob}
        fileName={resolvedViewer.fileName}
        title={resolvedViewer.title || title}
        loading={resolvedViewer.loading}
        error={resolvedViewer.error}
        skipBranding
        extraActions={
          showEdit ? (
            <Button
              type="button"
              variant="secondary"
              disabled={resolvedViewer.loading}
              onClick={() => openEdit?.(true)}
            >
              Edit values
            </Button>
          ) : null
        }
      />
      {showEdit ? (
        <CatalogFormatEditValuesPanel
          open={Boolean(resolvedEditOpen)}
          onClose={() => openEdit?.(false)}
          data={resolvedLastData}
          saving={resolvedSaving}
          error={resolvedSaveError}
          onSave={(values) => void saveFn?.(values)}
        />
      ) : null}
    </>
  );
}
