export const HBL_DRAFT_FORMAT_99_CODE = 'HBL_DRAFT_REPORT_FORMAT_99';

export function isHblDraftFormat99Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_99$/i.test(String(code || ''));
}
