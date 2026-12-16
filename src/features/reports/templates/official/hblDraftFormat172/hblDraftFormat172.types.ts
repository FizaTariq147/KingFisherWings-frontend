export const HBL_DRAFT_FORMAT_172_CODE = 'HBL_DRAFT_REPORT_FORMAT_172';

export function isHblDraftFormat172Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_172$/i.test(String(code || ''));
}
