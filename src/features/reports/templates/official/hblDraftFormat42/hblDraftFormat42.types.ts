export const HBL_DRAFT_FORMAT_42_CODE = 'HBL_DRAFT_REPORT_FORMAT_42';

export function isHblDraftFormat42Code(code: string | undefined | null): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_42$/i.test(String(code || ''));
}
