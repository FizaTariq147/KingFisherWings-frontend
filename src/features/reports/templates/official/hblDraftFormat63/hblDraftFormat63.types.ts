export const HBL_DRAFT_FORMAT_63_CODE = 'HBL_DRAFT_REPORT_FORMAT_63';

export function isHblDraftFormat63Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_63$/i.test(String(code || ''));
}
