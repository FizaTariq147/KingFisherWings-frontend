export const HBL_DRAFT_FORMAT_60_CODE = 'HBL_DRAFT_REPORT_FORMAT_60';

export function isHblDraftFormat60Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_60$/i.test(String(code || ''));
}
