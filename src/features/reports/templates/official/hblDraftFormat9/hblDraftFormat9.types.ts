export const HBL_DRAFT_FORMAT_9_CODE = 'HBL_DRAFT_REPORT_FORMAT_9';

export function isHblDraftFormat9Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_9$/i.test(String(code || ''));
}
