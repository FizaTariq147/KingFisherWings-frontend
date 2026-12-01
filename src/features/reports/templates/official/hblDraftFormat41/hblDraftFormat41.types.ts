export const HBL_DRAFT_FORMAT_41_CODE = 'HBL_DRAFT_REPORT_FORMAT_41';

export function isHblDraftFormat41Code(code: string | undefined | null): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_41$/i.test(String(code || ''));
}
