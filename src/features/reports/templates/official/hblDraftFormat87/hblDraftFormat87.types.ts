export const HBL_DRAFT_FORMAT_87_CODE = 'HBL_DRAFT_REPORT_FORMAT_87';

export function isHblDraftFormat87Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_87$/i.test(String(code || ''));
}
