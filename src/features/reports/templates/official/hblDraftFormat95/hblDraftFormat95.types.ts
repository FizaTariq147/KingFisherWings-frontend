export const HBL_DRAFT_FORMAT_95_CODE = 'HBL_DRAFT_REPORT_FORMAT_95';

export function isHblDraftFormat95Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_95$/i.test(String(code || ''));
}
