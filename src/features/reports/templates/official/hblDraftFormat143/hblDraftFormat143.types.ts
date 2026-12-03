export const HBL_DRAFT_FORMAT_143_CODE = 'HBL_DRAFT_REPORT_FORMAT_143';

export function isHblDraftFormat143Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_143$/i.test(String(code || ''));
}
