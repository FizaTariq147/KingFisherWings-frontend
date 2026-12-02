export const HBL_DRAFT_FORMAT_75_CODE = 'HBL_DRAFT_REPORT_FORMAT_75';

export function isHblDraftFormat75Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_75$/i.test(String(code || ''));
}
