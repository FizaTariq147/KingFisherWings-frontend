export const HBL_DRAFT_FORMAT_148_CODE = 'HBL_DRAFT_REPORT_FORMAT_148';

export function isHblDraftFormat148Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_148$/i.test(String(code || ''));
}
