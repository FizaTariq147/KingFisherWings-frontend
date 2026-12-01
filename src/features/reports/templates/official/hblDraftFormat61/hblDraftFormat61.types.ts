export const HBL_DRAFT_FORMAT_61_CODE = 'HBL_DRAFT_REPORT_FORMAT_61';

export function isHblDraftFormat61Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_61$/i.test(String(code || ''));
}
