export const HBL_DRAFT_FORMAT_132_CODE = 'HBL_DRAFT_REPORT_FORMAT_132';

export function isHblDraftFormat132Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_132$/i.test(String(code || ''));
}
