export const HBL_DRAFT_FORMAT_100_CODE = 'HBL_DRAFT_REPORT_FORMAT_100';

export function isHblDraftFormat100Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_100$/i.test(String(code || ''));
}
