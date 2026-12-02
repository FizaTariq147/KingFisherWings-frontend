export const HBL_DRAFT_FORMAT_122_CODE = 'HBL_DRAFT_REPORT_FORMAT_122';

export function isHblDraftFormat122Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_122$/i.test(String(code || ''));
}
