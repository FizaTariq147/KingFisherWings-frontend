export const HBL_DRAFT_FORMAT_120_CODE = 'HBL_DRAFT_REPORT_FORMAT_120';

export function isHblDraftFormat120Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_120$/i.test(String(code || ''));
}
