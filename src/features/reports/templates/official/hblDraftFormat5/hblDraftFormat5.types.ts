export const HBL_DRAFT_FORMAT_5_CODE = 'HBL_DRAFT_REPORT_FORMAT_5';

export function isHblDraftFormat5Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_5$/i.test(String(code || ''));
}
