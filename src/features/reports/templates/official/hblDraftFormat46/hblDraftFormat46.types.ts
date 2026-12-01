export const HBL_DRAFT_FORMAT_46_CODE = 'HBL_DRAFT_REPORT_FORMAT_46';

export function isHblDraftFormat46Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_46$/i.test(String(code || ''));
}
