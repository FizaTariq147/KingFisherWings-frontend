export const HBL_DRAFT_FORMAT_47_CODE = 'HBL_DRAFT_REPORT_FORMAT_47';

export function isHblDraftFormat47Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_47$/i.test(String(code || ''));
}
