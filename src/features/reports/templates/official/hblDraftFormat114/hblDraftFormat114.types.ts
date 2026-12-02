export const HBL_DRAFT_FORMAT_114_CODE = 'HBL_DRAFT_REPORT_FORMAT_114';

export function isHblDraftFormat114Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_114$/i.test(String(code || ''));
}
