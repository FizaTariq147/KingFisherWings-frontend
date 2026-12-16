export const HBL_DRAFT_FORMAT_12_CODE = 'HBL_DRAFT_REPORT_FORMAT_12';

export function isHblDraftFormat12Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_12$/i.test(String(code || ''));
}
