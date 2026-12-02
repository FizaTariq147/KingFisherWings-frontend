export const HBL_DRAFT_FORMAT_127_CODE = 'HBL_DRAFT_REPORT_FORMAT_127';

export function isHblDraftFormat127Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_127$/i.test(String(code || ''));
}
