export const HBL_DRAFT_FORMAT_109_CODE = 'HBL_DRAFT_REPORT_FORMAT_109';

export function isHblDraftFormat109Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_109$/i.test(String(code || ''));
}
