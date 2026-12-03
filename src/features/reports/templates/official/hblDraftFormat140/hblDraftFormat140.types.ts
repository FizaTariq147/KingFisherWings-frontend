export const HBL_DRAFT_FORMAT_140_CODE = 'HBL_DRAFT_REPORT_FORMAT_140';

export function isHblDraftFormat140Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_140$/i.test(String(code || ''));
}
