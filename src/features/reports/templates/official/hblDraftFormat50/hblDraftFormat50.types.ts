export const HBL_DRAFT_FORMAT_50_CODE = 'HBL_DRAFT_REPORT_FORMAT_50';

export function isHblDraftFormat50Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_50$/i.test(String(code || ''));
}
