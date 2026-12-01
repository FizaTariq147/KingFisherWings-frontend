export const HBL_DRAFT_FORMAT_65_CODE = 'HBL_DRAFT_REPORT_FORMAT_65';

export function isHblDraftFormat65Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_65$/i.test(String(code || ''));
}
