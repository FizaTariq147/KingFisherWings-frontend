export const HBL_DRAFT_FORMAT_84_CODE = 'HBL_DRAFT_REPORT_FORMAT_84';

export function isHblDraftFormat84Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_84$/i.test(String(code || ''));
}
