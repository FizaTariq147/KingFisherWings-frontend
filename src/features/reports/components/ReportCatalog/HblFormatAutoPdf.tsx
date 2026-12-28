import { useCallback, useEffect, useRef, useState } from 'react';
import { formatPdfFilename } from '@/features/files/utils/pdfFilename';
import { PdfViewerModal } from '@/features/files/components/PdfViewerModal';
import { usePdfViewer } from '@/features/files/hooks/usePdfViewer';
import { Button } from '@/components/ui/Button';
import { getHblFormatSpec } from '../../constants/hblFormatCatalog';
import type { ReportContextIds } from '../../utils/reportParameterUtils';
import {
  catalogContextCacheKey,
  resolveCatalogContextPdfData,
} from '../../utils/resolveCatalogContextPdfData';
import { generateHblFamilyClassicPdf } from '@/features/shared/bl-draft/generateHblFamilyClassicPdf';
import { resolveReportOrgChrome } from '../../utils/resolveReportOrgChrome';
import { catalogPreviewSourceLabel } from '../../utils/catalogFormatStatus';
import { getSharedLayoutSource } from '../../data/sharedLayoutSource';
import { FRESA_REFERENCE_SAMPLE_LABEL } from '../../utils/reportPdfWorkflow';
import { generateCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';
import { forceCatalogFormatEntityBound } from '../../hooks/useCatalogFormatLayoutPdf';
import { CatalogFormatEditValuesPanel } from './CatalogFormatEditValuesPanel';
import type { InvoiceFormatPdfData } from '../../utils/invoiceFormatToInvoicePdfModel';
import {
  saveFormatEditValues,
  type FormatEditValues,
} from '../../utils/saveFormatEditValues';

type Props = {
  code: string;
  context?: ReportContextIds | null;
  autoOpen?: boolean;
};

/**
 * HBL catalogue preview (Phase 3).
 * Always Freightnest classic / native / Jasper — never a Fresa CDN sample PDF.
 */
export function HblFormatAutoPdf({ code, context, autoOpen = true }: Props) {
  const spec = getHblFormatSpec(code);
  const viewer = usePdfViewer();
  const [error, setError] = useState<string | null>(null);
  const [boundLabel, setBoundLabel] = useState<string | null>(null);
  const [lastData, setLastData] = useState<InvoiceFormatPdfData | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const openedFor = useRef<string | null>(null);
  const contextKey = catalogContextCacheKey(context);
  const canEditValues = forceCatalogFormatEntityBound(context);

  useEffect(() => {
    if (!autoOpen || !spec) return;

    let cancelled = false;

    const key = `${spec.code}:${contextKey}`;
    if (openedFor.current === key) return;

    setError(null);
    setBoundLabel(null);

    void viewer
      .loadPreview(
        async () => {
          const [data, orgChrome] = await Promise.all([
            resolveCatalogContextPdfData(context, { formatCode: spec.code }),
            resolveReportOrgChrome(),
          ]);
          const forceBound = forceCatalogFormatEntityBound(context);
          if (forceBound) data.entityBound = true;
          if (!cancelled) {
            const shared = getSharedLayoutSource(spec.code);
            const source = catalogPreviewSourceLabel({
              entityBound: forceBound || data.entityBound,
              preferOfficialSample: false,
              isSharedLayout: Boolean(shared?.isSharedLayout),
            });
            const label =
              data.jobNumber ||
              data.shipmentNumber ||
              data.referenceNo ||
              (contextKey ? 'live record' : null);
            setBoundLabel(`${source.label}${label ? ` · ${label}` : ''} — ${source.detail}`);
          }

          const merged = {
            ...data,
            entityBound: forceBound || data.entityBound,
            companyName: data.companyName || orgChrome.company,
            companyAddress: data.companyAddress || orgChrome.address,
            companyWeb: data.companyWeb || orgChrome.web,
            companyPhone: data.companyPhone || orgChrome.phone,
            companyEmail: data.companyEmail || orgChrome.email,
            logoUrl: data.logoUrl || orgChrome.logoUrl,
          };
          if (!cancelled) setLastData(merged);

          // Always Freightnest generate — never open a Fresa CDN sample as the document.
          const generated = await generateCatalogLayoutPdf(spec.code, merged, {
            logoUrl: orgChrome.logoUrl,
            purpose: 'generate',
            workflow: 'freightnest_generate',
            hblMode: 'classic',
          });
          if (!generated) {
            const { blob } = await generateHblFamilyClassicPdf(spec.code, merged, {
              appendCustomerTerms: true,
            });
            return blob;
          }
          if (!cancelled && !data.entityBound) {
            setBoundLabel(
              `${FRESA_REFERENCE_SAMPLE_LABEL}. Preview uses Freightnest native with your organization branding.`,
            );
          }
          return generated.blob;
        },
        {
          fileName: formatPdfFilename(
            `HBL-${spec.sortOrder || 0}-${spec.code}`,
            'hbl-format',
          ),
          title: spec.name,
        },
      )
      .then(() => {
        if (!cancelled) openedFor.current = key;
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          openedFor.current = null;
          setError(err instanceof Error ? err.message : 'Could not open HBL PDF.');
        }
      });

    return () => {
      cancelled = true;
      openedFor.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- open once per code / context
  }, [autoOpen, spec?.code, contextKey]);

  const saveAndRegenerate = useCallback(
    async (values: FormatEditValues) => {
      if (!spec) return;
      setSaving(true);
      setSaveError(null);
      try {
        const result = await saveFormatEditValues({
          context,
          values,
          previous: lastData,
        });
        openedFor.current = null;
        // Force effect re-run by clearing key then reopening via contextKey change is hard;
        // regenerate PDF in place.
        const [data, orgChrome] = await Promise.all([
          resolveCatalogContextPdfData(context, { formatCode: spec.code }),
          resolveReportOrgChrome(),
        ]);
        const forceBound = forceCatalogFormatEntityBound(context);
        if (forceBound) data.entityBound = true;
        const merged = {
          ...data,
          entityBound: forceBound || data.entityBound,
          companyName: data.companyName || orgChrome.company,
          companyAddress: data.companyAddress || orgChrome.address,
          companyWeb: data.companyWeb || orgChrome.web,
          companyPhone: data.companyPhone || orgChrome.phone,
          companyEmail: data.companyEmail || orgChrome.email,
          logoUrl: data.logoUrl || orgChrome.logoUrl,
        };
        setLastData(merged);
        await viewer.loadPreview(
          async () => {
            const generated = await generateCatalogLayoutPdf(spec.code, merged, {
              logoUrl: orgChrome.logoUrl,
              purpose: 'generate',
              workflow: 'freightnest_generate',
              hblMode: 'classic',
            });
            if (generated) return generated.blob;
            const { blob } = await generateHblFamilyClassicPdf(spec.code, merged, {
              appendCustomerTerms: true,
            });
            return blob;
          },
          {
            fileName: formatPdfFilename(
              `HBL-${spec.sortOrder || 0}-${spec.code}`,
              'hbl-format',
            ),
            title: spec.name,
          },
        );
        if (result.skipped.length) {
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
    [context, lastData, spec, viewer],
  );

  if (!spec) return null;

  return (
    <>
      {boundLabel ? (
        <p className="text-xs text-[var(--color-success-700)]" role="status">
          HBL PDF · {boundLabel}
        </p>
      ) : null}
      {error ? (
        <p className="text-xs text-[var(--color-danger-700)]" role="alert">
          {error}
        </p>
      ) : null}

      <PdfViewerModal
        open={viewer.open}
        onClose={viewer.close}
        src={viewer.src}
        blob={viewer.blob}
        fileName={viewer.fileName}
        title={viewer.title || spec.name}
        loading={viewer.loading}
        error={viewer.error}
        skipBranding
        extraActions={
          canEditValues ? (
            <Button
              type="button"
              variant="secondary"
              disabled={viewer.loading || saving}
              onClick={() => setEditOpen(true)}
            >
              Edit values
            </Button>
          ) : null
        }
      />
      {canEditValues ? (
        <CatalogFormatEditValuesPanel
          open={editOpen}
          onClose={() => setEditOpen(false)}
          data={lastData}
          saving={saving}
          error={saveError}
          onSave={(values) => void saveAndRegenerate(values)}
        />
      ) : null}
    </>
  );
}
