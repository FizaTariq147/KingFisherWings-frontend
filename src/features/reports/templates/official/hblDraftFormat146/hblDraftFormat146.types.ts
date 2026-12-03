export const HBL_DRAFT_FORMAT_146_CODE = 'HBL_DRAFT_REPORT_FORMAT_146';

export function isHblDraftFormat146Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_146$/i.test(String(code || ''));
}
