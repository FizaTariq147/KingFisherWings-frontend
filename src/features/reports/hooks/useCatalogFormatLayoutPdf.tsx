import { useEffect, useRef, useState } from 'react';
import { PdfViewerModal } from '@/features/files/components/PdfViewerModal';
import { usePdfViewer } from '@/features/files/hooks/usePdfViewer';
import type { InvoiceFormatPreview } from '../types/invoiceFormatPreview.types';
import { generateInvoiceFormatLayoutPdf } from '../utils/generateInvoiceFormatLayoutPdf';
import { generateCatalogLayoutPdf } from '../utils/generateCatalogLayoutPdf';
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

type UseCatalogFormatLayoutPdfArgs = {
  autoOpen?: boolean;
  preview: InvoiceFormatPreview | null | undefined;
  fileName: string;
  title?: string;
  context?: ReportContextIds | null;
  /** When set, invoice format-payload enrich is attempted. */
  formatCode?: string;
};

/** Invoice or job deep-link → always entity-bound (no pin demo restore). */
export function forceCatalogFormatEntityBound(
  context?: ReportContextIds | null,
): boolean {
  return Boolean(context?.invoice_id?.trim() || context?.job_id?.trim());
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
}: UseCatalogFormatLayoutPdfArgs) {
  const viewer = usePdfViewer();
  const [error, setError] = useState<string | null>(null);
  const [boundLabel, setBoundLabel] = useState<string | null>(null);
  const openedFor = useRef<string | null>(null);
  const contextKey = catalogContextCacheKey(context);
  const previewCode = preview?.code;

  useEffect(() => {
    if (!autoOpen || !preview || !previewCode) return;
    const key = `${previewCode}:${contextKey}`;
    // Allow Strict Mode remount / retry: only skip if this exact key already succeeded.
    if (openedFor.current === key) return;

    let cancelled = false;
    setError(null);
    setBoundLabel(null);

    void viewer
      .loadPreview(
        async () => {
          const [data, orgChrome] = await Promise.all([
            resolveCatalogContextPdfData(context, {
              formatCode: formatCode || previewCode,
            }),
            resolveReportOrgChrome(),
          ]);
          // Finance → invoice|job → format: always entity-bound so pin demo never
          // fills empty cells (even if a fetch partially fails).
          const forceBound = forceCatalogFormatEntityBound(context);
          if (forceBound) data.entityBound = true;
          if (!cancelled) {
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
          }
          const merged = {
            ...data,
            entityBound: forceBound || data.entityBound,
            companyName: coalesceCompanyName(data.companyName, orgChrome.company),
            companyAddress: data.companyAddress || orgChrome.address,
            companyWeb: data.companyWeb || orgChrome.web,
            companyPhone: data.companyPhone || orgChrome.phone,
            companyEmail: data.companyEmail || orgChrome.email,
            logoUrl: data.logoUrl || orgChrome.logoUrl,
          };
          // Always Freightnest generate — never open a Fresa CDN sample as the document.
          const preferCatalog =
            supportsTemplateV2(previewCode) ||
            data.entityBound ||
            isOfficialMeasuredNativeCode(previewCode) ||
            isReferenceAccuratePdfCode(previewCode) ||
            hasOfficialSamplePdf(previewCode);
          if (preferCatalog) {
            const generated = await generateCatalogLayoutPdf(previewCode, merged, {
              logoUrl: orgChrome.logoUrl,
              preferTemplateV2:
                !isOfficialMeasuredNativeCode(previewCode) &&
                !isReferenceAccuratePdfCode(previewCode),
              purpose: 'generate',
              workflow: REPORT_PDF_WORKFLOW.FREIGHTNEST_GENERATE,
            });
            if (generated) return generated.blob;
          }
          return generateInvoiceFormatLayoutPdf(preview, merged, {
            chrome: orgChrome,
            logoUrl: orgChrome.logoUrl,
          });
        },
        { fileName, title: title || preview.name },
      )
      .then(() => {
        if (!cancelled) openedFor.current = key;
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          openedFor.current = null;
          setError(err instanceof Error ? err.message : 'Could not open PDF.');
        }
      });

    return () => {
      cancelled = true;
      // Always clear so Strict Mode remount / dependency changes can reload.
      openedFor.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- open once per code / context
  }, [autoOpen, previewCode, contextKey, fileName, formatCode]);

  return { viewer, error, preview, boundLabel };
}

export function CatalogFormatPdfViewerShell({
  viewer,
  error,
  title,
  boundLabel,
}: {
  viewer: ReturnType<typeof usePdfViewer>;
  error: string | null;
  title?: string;
  boundLabel?: string | null;
}) {
  return (
    <>
      {boundLabel ? (
        <p className="text-xs text-[var(--color-success-700)]" role="status">
          Catalogue PDF {boundLabel}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-[var(--color-danger-600)]">
          {error}
        </p>
      ) : null}
      <PdfViewerModal
        open={viewer.open}
        onClose={viewer.close}
        src={viewer.src}
        blob={viewer.blob}
        fileName={viewer.fileName}
        title={viewer.title || title}
        loading={viewer.loading}
        error={viewer.error}
        skipBranding
      />
    </>
  );
}
