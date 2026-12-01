export const HBL_DRAFT_FORMAT_51_CODE = 'HBL_DRAFT_REPORT_FORMAT_51';

export function isHblDraftFormat51Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_51$/i.test(String(code || ''));
}
