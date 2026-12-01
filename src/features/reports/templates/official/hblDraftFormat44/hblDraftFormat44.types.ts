export const HBL_DRAFT_FORMAT_44_CODE = 'HBL_DRAFT_REPORT_FORMAT_44';

export function isHblDraftFormat44Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_44$/i.test(String(code || ''));
}
