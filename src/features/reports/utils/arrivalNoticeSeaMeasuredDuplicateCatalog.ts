/**
 * Measured RPM-REF faces that duplicate catalogue Arrival Notice entries.
 * Keep the measured specs for harness/compare, but do not list them as
 * separate formats on the dashboard.
 */
const HIDDEN_ARRIVAL_NOTICE_MEASURED_DUPES = new Set([
  // SEA Format-1 / Format-2 / base SEA / FCL Vietnam / LCL Vietnam
  'CARGO_ARRIVAL_NOTICE_SEA_FORMAT1_RPM_REF_446',
  'CARGO_ARRIVAL_NOTICE_SEA_FORMAT2_RPM_REF_592',
  'CARGO_ARRIVAL_NOTICE_SEA_RPM_REF_27',
  'SEA_ARRIVAL_NOTICE_FCL_VIETNAM_RPM_REF_420',
  'SEA_ARRIVAL_NOTICE_LCL_VIETNAM_RPM_REF_422',
  // FG Arrival Notice / Format-2 / Format-3 (keep FG_ARRIVAL_NOTICE*)
  'FG_ARRIVAL_NOTICE_RPM_REF_399',
  'FG_ARRIVAL_NOTICE_FORMAT2_RPM_REF_593',
  'FG_ARRIVAL_NOTICE_FORMAT3_RPM_REF_893',
  // FG Cargo Arrival Notice / Format-1 CRO (keep FG_CARGO_ARRIVAL_NOTICE*)
  'FG_CARGO_ARRIVAL_NOTICE_RPM_REF_233',
  'FG_CARGO_ARRIVAL_NOTICE_FORMAT1_RPM_REF_553',
  // FG SEA Format-3 duplicates CARGO_ARRIVAL_NOTICE_SEA_FORMAT_3 (+ RPM pin)
  'FG_CARGO_ARRIVAL_NOTICE_SEA_FORMAT_3',
  'FG_CARGO_ARRIVAL_NOTICE_SEA_FORMAT3_RPM_REF_1322',
  // Without Charges RPM pins (keep CARGO_ARRIVAL_NOTICE_*_WITHOUT_CHARGES)
  'CARGO_ARRIVAL_NOTICE_AIR_WITHOUT_CHARGES_RPM_REF_363',
  'CARGO_ARRIVAL_NOTICE_SEA_WITHOUT_CHARGES_RPM_REF_251',
  // Arrival Confirmation / Information RPM pins (keep ARRIVAL_CONFIRMATION*, ARRIVAL_INFORMATION, FG_ARRIVAL_INFORMATION)
  'ARRIVAL_CONFIRMATION_FORMAT1_RPM_REF_732',
  'ARRIVAL_CONFIRMATION_RPM_REF_152',
  'ARRIVAL_INFORMATION_RPM_REF_839',
  'FG_ARRIVAL_INFORMATION_RPM_REF_871',
]);

export function isArrivalNoticeSeaMeasuredDuplicateCode(code: string): boolean {
  return HIDDEN_ARRIVAL_NOTICE_MEASURED_DUPES.has(code.trim().toUpperCase());
}

/** False for repetitive Arrival Notice RPM REF measured faces. */
export function shouldExposeArrivalNoticeSeaMeasuredFaceInCatalogue(
  code: string,
): boolean {
  return !isArrivalNoticeSeaMeasuredDuplicateCode(code);
}
