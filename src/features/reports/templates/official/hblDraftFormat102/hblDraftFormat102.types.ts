export const HBL_DRAFT_FORMAT_102_CODE = 'HBL_DRAFT_REPORT_FORMAT_102';

export function isHblDraftFormat102Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_102$/i.test(String(code || ''));
}
