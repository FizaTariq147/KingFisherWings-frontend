export const HBL_DRAFT_FORMAT_72_CODE = 'HBL_DRAFT_REPORT_FORMAT_72';

export function isHblDraftFormat72Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_72$/i.test(String(code || ''));
}
