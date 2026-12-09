import { formatPdfFilename } from '@/features/files/utils/pdfFilename';
import { getDeliveryOrderFormatSpec } from '../../constants/deliveryOrderFormatCatalog';
import { getDeliveryOrderFormatUiLayout } from '../../data/deliveryOrderFormatUiLayouts';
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

/** Delivery order preview with live job hydrate + Edit values when bound. */
export function DeliveryOrderFormatAutoPdf({ code, context, autoOpen = true }: Props) {
  const spec = getDeliveryOrderFormatSpec(code);
  const canOpen =
    Boolean(spec) &&
    (Boolean(getDeliveryOrderFormatUiLayout(code)) ||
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
      `DO-${spec?.sortOrder || 0}-${spec?.code || code}`,
      'delivery-order-format',
    ),
    title: spec?.name,
    context,
    formatCode: spec?.code,
    catalogGenerateOptions: {
      preferTemplateV2: true,
    },
  });

  if (!canOpen || !spec || !preview) return null;

  return <CatalogFormatPdfViewerShell layoutPdf={layoutPdf} title={spec.name} />;
}
