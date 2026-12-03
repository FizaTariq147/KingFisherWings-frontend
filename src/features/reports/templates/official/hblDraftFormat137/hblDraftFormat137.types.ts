export const HBL_DRAFT_FORMAT_137_CODE = 'HBL_DRAFT_REPORT_FORMAT_137';

export function isHblDraftFormat137Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_137$/i.test(String(code || ''));
}
