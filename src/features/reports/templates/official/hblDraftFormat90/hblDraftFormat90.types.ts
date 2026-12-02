export const HBL_DRAFT_FORMAT_90_CODE = 'HBL_DRAFT_REPORT_FORMAT_90';

export function isHblDraftFormat90Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_90$/i.test(String(code || ''));
}
