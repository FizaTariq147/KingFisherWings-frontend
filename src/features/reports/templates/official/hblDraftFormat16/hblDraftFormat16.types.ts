export const HBL_DRAFT_FORMAT_16_CODE = 'HBL_DRAFT_REPORT_FORMAT_16';

export function isHblDraftFormat16Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_16$/i.test(String(code || ''));
}
