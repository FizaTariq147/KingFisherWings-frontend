/**
 * Sea Documents (Extra) JSON shells that duplicate other catalogue sections.
 * Specs stay on disk; do not list them as separate dashboard formats.
 *
 * Delivery Order Report Format-* belong in deliveryOrderFormatUiLayouts.
 */
const HIDDEN_SEA_DOCS_EXTRA_DUPES = new Set([
  'DELIVERY_ORDER_REPORT_FORMAT_2',
  'DELIVERY_ORDER_REPORT_FORMAT_4',
  'DELIVERY_ORDER_REPORT_FORMAT_5',
  'DELIVERY_ORDER_REPORT_FORMAT_6',
  'DELIVERY_ORDER_REPORT_FORMAT_7',
  'DELIVERY_ORDER_REPORT_FORMAT_11',
  'DELIVERY_ORDER_REPORT_FORMAT_12',
]);

export function isSeaDocsExtraDuplicateCode(code: string): boolean {
  return HIDDEN_SEA_DOCS_EXTRA_DUPES.has(code.trim().toUpperCase());
}

/** False for stray Delivery Order faces in seaDocsExtraFormatUiLayouts. */
export function shouldExposeSeaDocsExtraFaceInCatalogue(code: string): boolean {
  return !isSeaDocsExtraDuplicateCode(code);
}