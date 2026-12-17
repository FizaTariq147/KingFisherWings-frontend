/**
 * Measured RPM-REF / alias faces that duplicate HBL catalogue entries.
 * Keep specs for harness/compare; do not list them on the dashboard.
 *
 * Canonical kept: FG_HBL_FORMAT_10 (HBL Draft Jasper 10), FG_HBL_MAGICLOGISYS, etc.
 */
const HIDDEN_HBL_MEASURED_DUPES = new Set([
  // Duplicate Jasper format 10 pin listed as its own measured face
  'FG_HBL_FORMAT10_RPM_REF_472',
]);

export function isHblMeasuredDuplicateCatalogCode(code: string): boolean {
  return HIDDEN_HBL_MEASURED_DUPES.has(code.trim().toUpperCase());
}

/** False for hidden HBL RPM REF / alias faces. */
export function shouldExposeHblMeasuredFaceInCatalogue(code: string): boolean {
  return !isHblMeasuredDuplicateCatalogCode(code);
}
