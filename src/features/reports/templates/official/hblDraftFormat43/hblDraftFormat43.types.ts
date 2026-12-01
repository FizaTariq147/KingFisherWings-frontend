export const HBL_DRAFT_FORMAT_43_CODE = 'HBL_DRAFT_REPORT_FORMAT_43';

export function isHblDraftFormat43Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_43$/i.test(String(code || ''));
}
