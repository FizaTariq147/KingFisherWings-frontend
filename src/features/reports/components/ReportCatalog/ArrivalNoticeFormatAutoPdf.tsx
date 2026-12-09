import { formatPdfFilename } from '@/features/files/utils/pdfFilename';
import { getArrivalNoticeFormatSpec } from '../../constants/arrivalNoticeFormatCatalog';
import { getArrivalNoticeFormatUiLayout } from '../../data/arrivalNoticeFormatUiLayouts';
import type { InvoiceFormatPreview } from '../../types/invoiceFormatPreview.types';
import type { ReportContextIds } from '../../utils/reportParameterUtils';
import { hasCatalogLayoutPdf } from '../../utils/generateCatalogLayoutPdf';
import { supportsTemplateV2 } from '../../engines/preview/renderTemplateV2Pdf';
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
 * Arrival notice preview with live job/invoice hydrate + Edit values when bound.
 */
export function ArrivalNoticeFormatAutoPdf({ code, context, autoOpen = true }: Props) {
  const spec = getArrivalNoticeFormatSpec(code);
  const canOpen =
    Boolean(spec) &&
    (Boolean(getArrivalNoticeFormatUiLayout(code)) ||
      supportsTemplateV2(code) ||
      hasCatalogLayoutPdf(code));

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
    autoOpen: autoOpen && canOpen,
    preview,
    fileName: formatPdfFilename(
      `Arrival-${spec?.sortOrder || 0}-${spec?.code || code}`,
      'arrival-notice-format',
    ),
    title: spec?.name,
    context,
    formatCode: spec?.code,
    catalogGenerateOptions: {
      preferTemplateV2: false,
    },
  });

  if (!canOpen || !spec || !preview) return null;

  return <CatalogFormatPdfViewerShell layoutPdf={layoutPdf} title={spec.name} />;
}
