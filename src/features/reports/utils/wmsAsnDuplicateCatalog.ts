/**
 * Measured ASN faces that duplicate catalogue Location Wise entries.
 * Keep specs for harness/compare; do not list them on the WMS – ASN dashboard.
 *
 * Canonical kept: ADVANCE_SHIPPING_NOTE_LOCATION_WISE,
 * ADVANCE_SHIPPING_NOTE_LOCATION_WISE_2.
 */
const HIDDEN_WMS_ASN_DUPES = new Set([
  'ADVANCE_SHIPPING_NOTE_LOCATION_WISE_1',
  'ADVANCE_SHIPPING_NOTE_LOCATION_WISE_REF',
]);

/** Canonical dedicated face for a hidden Location Wise alias (same pin PDF). */
export const WMS_ASN_LOCATION_WISE_ALIAS_TARGET =
  'ADVANCE_SHIPPING_NOTE_LOCATION_WISE_2';

export function isWmsAsnDuplicateCatalogCode(code: string): boolean {
  return HIDDEN_WMS_ASN_DUPES.has(code.trim().toUpperCase());
}

/** False for Location Wise 1 / REF measured duplicates. */
export function shouldExposeWmsAsnFaceInCatalogue(code: string): boolean {
  return !isWmsAsnDuplicateCatalogCode(code);
}

/** Map hidden aliases to the dedicated Location Wise-2 face for Generate. */
export function resolveWmsAsnCanonicalCode(code: string): string {
  const key = code.trim().toUpperCase();
  if (isWmsAsnDuplicateCatalogCode(key)) return WMS_ASN_LOCATION_WISE_ALIAS_TARGET;
  return key;
}
