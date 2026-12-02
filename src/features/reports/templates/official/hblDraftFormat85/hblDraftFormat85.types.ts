export const HBL_DRAFT_FORMAT_85_CODE = 'HBL_DRAFT_REPORT_FORMAT_85';

export function isHblDraftFormat85Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_85$/i.test(String(code || ''));
}
