export const HBL_DRAFT_FORMAT_171_CODE = 'HBL_DRAFT_REPORT_FORMAT_171';

export function isHblDraftFormat171Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_171$/i.test(String(code || ''));
}
