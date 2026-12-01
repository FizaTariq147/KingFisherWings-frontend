export const HBL_DRAFT_FORMAT_56_CODE = 'HBL_DRAFT_REPORT_FORMAT_56';

export function isHblDraftFormat56Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_56$/i.test(String(code || ''));
}
