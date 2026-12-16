export const HBL_DRAFT_FORMAT_7_CODE = 'HBL_DRAFT_REPORT_FORMAT_7';

export function isHblDraftFormat7Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_7$/i.test(String(code || ''));
}
