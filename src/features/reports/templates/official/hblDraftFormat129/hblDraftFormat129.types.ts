export const HBL_DRAFT_FORMAT_129_CODE = 'HBL_DRAFT_REPORT_FORMAT_129';

export function isHblDraftFormat129Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_129$/i.test(String(code || ''));
}
