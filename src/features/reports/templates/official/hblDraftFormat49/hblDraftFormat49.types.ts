export const HBL_DRAFT_FORMAT_49_CODE = 'HBL_DRAFT_REPORT_FORMAT_49';

export function isHblDraftFormat49Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_49$/i.test(String(code || ''));
}
