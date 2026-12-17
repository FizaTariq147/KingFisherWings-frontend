/**
 * Job House Record List Format-1 duplicates the canonical list face.
 * Keep specs for harness; do not list Format-1 on the dashboard.
 *
 * Canonical kept: JOB_HOUSE_RECORD_LIST_REPORT_FORMAT /
 * JOB_HOUSES_RECORD_LIST_REPORT_FORMAT.
 */
const HIDDEN_JOB_HOUSE_DUPES = new Set(['JOB_HOUSE_RECORD_LIST_REPORT_FORMAT_1']);

export const JOB_HOUSE_RECORD_LIST_ALIAS_TARGET = 'JOB_HOUSES_RECORD_LIST_REPORT_FORMAT';

export function isJobHouseRecordListDuplicateCatalogCode(code: string): boolean {
  return HIDDEN_JOB_HOUSE_DUPES.has(code.trim().toUpperCase());
}

/** False for Job House Record List Report Format-1. */
export function shouldExposeJobHouseRecordListFaceInCatalogue(code: string): boolean {
  return !isJobHouseRecordListDuplicateCatalogCode(code);
}

/** Map hidden Format-1 to the dedicated Job Houses list face for Generate. */
export function resolveJobHouseRecordListCanonicalCode(code: string): string {
  const key = code.trim().toUpperCase();
  if (isJobHouseRecordListDuplicateCatalogCode(key)) return JOB_HOUSE_RECORD_LIST_ALIAS_TARGET;
  return key;
}
