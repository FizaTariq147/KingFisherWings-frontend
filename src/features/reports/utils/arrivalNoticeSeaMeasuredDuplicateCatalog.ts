/**
 * Measured RPM-REF faces that duplicate catalogue SEA Format-1 / Format-2 /
 * Format-5 (base SEA) / FCL Vietnam / LCL Vietnam entries. Keep the measured
 * specs for harness/compare, but do not list them as separate formats on the
 * dashboard.
 */
const HIDDEN_SEA_MEASURED_DUPES = new Set([
  'CARGO_ARRIVAL_NOTICE_SEA_FORMAT1_RPM_REF_446',
  'CARGO_ARRIVAL_NOTICE_SEA_FORMAT2_RPM_REF_592',
  'CARGO_ARRIVAL_NOTICE_SEA_RPM_REF_27',
  'SEA_ARRIVAL_NOTICE_FCL_VIETNAM_RPM_REF_420',
  'SEA_ARRIVAL_NOTICE_LCL_VIETNAM_RPM_REF_422',
]);

export function isArrivalNoticeSeaMeasuredDuplicateCode(code: string): boolean {
  return HIDDEN_SEA_MEASURED_DUPES.has(code.trim().toUpperCase());
}

/** False for the three repetitive SEA RPM REF measured faces. */
export function shouldExposeArrivalNoticeSeaMeasuredFaceInCatalogue(
  code: string,
): boolean {
  return !isArrivalNoticeSeaMeasuredDuplicateCode(code);
}
