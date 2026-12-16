export const HBL_DRAFT_FORMAT_17_CODE = 'HBL_DRAFT_REPORT_FORMAT_17';

export function isHblDraftFormat17Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_17$/i.test(String(code || ''));
}
