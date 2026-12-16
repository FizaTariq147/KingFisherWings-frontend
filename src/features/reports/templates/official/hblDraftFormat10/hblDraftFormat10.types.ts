export const HBL_DRAFT_FORMAT_10_CODE = 'HBL_DRAFT_REPORT_FORMAT_10';

export function isHblDraftFormat10Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_10$/i.test(String(code || ''));
}
