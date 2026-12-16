export const HBL_DRAFT_FORMAT_18_CODE = 'HBL_DRAFT_REPORT_FORMAT_18';

export function isHblDraftFormat18Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_18$/i.test(String(code || ''));
}
