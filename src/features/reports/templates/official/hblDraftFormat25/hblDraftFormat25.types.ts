export const HBL_DRAFT_FORMAT_25_CODE = 'HBL_DRAFT_REPORT_FORMAT_25';

export function isHblDraftFormat25Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_25$/i.test(String(code || ''));
}
