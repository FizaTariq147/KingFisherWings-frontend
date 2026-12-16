/** Catalogue name: HBL Original - format 33 (code remains HBL_DRAFT_REPORT_FORMAT_33). */
export const HBL_DRAFT_FORMAT_33_CODE = 'HBL_DRAFT_REPORT_FORMAT_33';

export function isHblDraftFormat33Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_33$/i.test(String(code || ''));
}
