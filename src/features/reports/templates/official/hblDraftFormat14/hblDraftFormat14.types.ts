/** Legacy catalogue MTD — distinct from FG_HBL_FORMAT_14 / Jasper 14. */
export const HBL_DRAFT_FORMAT_14_CODE = 'HBL_DRAFT_REPORT_FORMAT_14';

export function isHblDraftFormat14Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_14$/i.test(String(code || ''));
}
