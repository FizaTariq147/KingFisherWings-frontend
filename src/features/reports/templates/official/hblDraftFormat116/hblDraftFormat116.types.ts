export const HBL_DRAFT_FORMAT_116_CODE = 'HBL_DRAFT_REPORT_FORMAT_116';

export function isHblDraftFormat116Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_116$/i.test(String(code || ''));
}
