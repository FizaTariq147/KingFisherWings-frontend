export const HBL_DRAFT_FORMAT_89_CODE = 'HBL_DRAFT_REPORT_FORMAT_89';

export function isHblDraftFormat89Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_89$/i.test(String(code || ''));
}
