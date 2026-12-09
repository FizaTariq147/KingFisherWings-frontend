import { formatPdfFilename } from '@/features/files/utils/pdfFilename';
import { getHawbFormatSpec } from '../../constants/hawbFormatCatalog';
import type { InvoiceFormatPreview } from '../../types/invoiceFormatPreview.types';
import type { ReportContextIds } from '../../utils/reportParameterUtils';
import {
  CatalogFormatPdfViewerShell,
  useCatalogFormatLayoutPdf,
} from '../../hooks/useCatalogFormatLayoutPdf';

type Props = {
  code: string;
  context?: ReportContextIds | null;
  autoOpen?: boolean;
};

/**
 * HAWB catalogue preview with live job hydrate + Edit values when bound.
 * Always Freightnest native + org branding — never a Fresa CDN sample PDF.
 */
export function HawbFormatAutoPdf({ code, context, autoOpen = true }: Props) {
  const spec = getHawbFormatSpec(code);

  const preview: InvoiceFormatPreview | null = spec
    ? {
        code: spec.code,
        formatNumber: spec.sortOrder || 0,
        name: spec.name,
        samplePdfUrl: null,
        layoutKind: 'generic',
        paper: 'A4',
        sections: [],
      }
    : null;

  const layoutPdf = useCatalogFormatLayoutPdf({
    autoOpen: autoOpen && Boolean(spec),
    preview,
    fileName: formatPdfFilename(
      `HAWB-${spec?.sortOrder || 0}-${spec?.code || code}`,
      'hawb-format',
    ),
    title: spec?.name,
    context,
    formatCode: spec?.code,
    catalogGenerateOptions: {
      preferTemplateV2: false,
      preferHawbOfficial: true,
    },
  });

  if (!spec || !preview) return null;

  return <CatalogFormatPdfViewerShell layoutPdf={layoutPdf} title={spec.name} />;
}
