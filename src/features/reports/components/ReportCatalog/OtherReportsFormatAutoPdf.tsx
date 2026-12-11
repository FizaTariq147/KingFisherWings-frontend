import { formatPdfFilename } from '@/features/files/utils/pdfFilename';
import { getOtherReportsFormatSpec } from '../../constants/otherReportsFormatCatalog';
import { getOtherReportsFormatUiLayout } from '../../data/otherReportsFormatUiLayouts';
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

export function OtherReportsFormatAutoPdf({ code, context, autoOpen = true }: Props) {
  const spec = getOtherReportsFormatSpec(code);
  const layout = getOtherReportsFormatUiLayout(code);
  // Prefer layout code; fall back to catalogue code so dedicated generators
  // (Groupage / LCL Exports / ATD / …) still open when JSON shell is missing.
  const resolvedCode = layout?.code || spec?.code || code;
  const preview: InvoiceFormatPreview | undefined =
    layout || spec || code
      ? {
          code: resolvedCode,
          formatNumber: layout?.formatNumber || spec?.sortOrder || 0,
          name: layout?.name || spec?.name || resolvedCode,
          samplePdfUrl: null,
          layoutKind: 'warehouse',
          paper: layout?.paper || 'A4',
          orientation: layout?.orientation,
          rtl: layout?.rtl,
          sections: [],
        }
      : undefined;

  const layoutPdf = useCatalogFormatLayoutPdf({
    autoOpen: autoOpen && Boolean(preview),
    preview,
    fileName: formatPdfFilename(
      `OTHER-${layout?.formatNumber ?? spec?.sortOrder ?? 0}-${resolvedCode}`,
      'other-report-format',
    ),
    title: preview?.name || spec?.name,
    context,
    formatCode: preview?.code,
  });

  if (!preview) return null;
  return (
    <CatalogFormatPdfViewerShell
      layoutPdf={layoutPdf}
      title={preview.name || spec?.name}
    />
  );
}
