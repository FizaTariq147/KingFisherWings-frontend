export const HBL_DRAFT_FORMAT_97_CODE = 'HBL_DRAFT_REPORT_FORMAT_97';

export function isHblDraftFormat97Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_97$/i.test(String(code || ''));
}
