/**
 * House record lists kept off the dashboard. Format-1 was hidden here as a duplicate; the document Fresa
 * publishes under that name is an air waybill of its own, so nothing is hidden now.
 */
const HIDDEN_JOB_HOUSE_DUPES = new Set<string>();

export const JOB_HOUSE_RECORD_LIST_ALIAS_TARGET = 'JOB_HOUSES_RECORD_LIST_REPORT_FORMAT';

export function isJobHouseRecordListDuplicateCatalogCode(code: string): boolean {
  return HIDDEN_JOB_HOUSE_DUPES.has(code.trim().toUpperCase());
}

/** False for a hidden house record list. */
export function shouldExposeJobHouseRecordListFaceInCatalogue(code: string): boolean {
  return !isJobHouseRecordListDuplicateCatalogCode(code);
}

/** Map a hidden list to the dedicated Job Houses list face for Generate. */
export function resolveJobHouseRecordListCanonicalCode(code: string): string {
  const key = code.trim().toUpperCase();
  if (isJobHouseRecordListDuplicateCatalogCode(key)) return JOB_HOUSE_RECORD_LIST_ALIAS_TARGET;
  return key;
}
