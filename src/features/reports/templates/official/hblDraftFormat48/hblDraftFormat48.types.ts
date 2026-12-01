export const HBL_DRAFT_FORMAT_48_CODE = 'HBL_DRAFT_REPORT_FORMAT_48';

export function isHblDraftFormat48Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_48$/i.test(String(code || ''));
}
