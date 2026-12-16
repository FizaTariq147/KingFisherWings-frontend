export const HBL_DRAFT_FORMAT_20_CODE = 'HBL_DRAFT_REPORT_FORMAT_20';

export function isHblDraftFormat20Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_20$/i.test(String(code || ''));
}
