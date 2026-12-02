export const HBL_DRAFT_FORMAT_101_CODE = 'HBL_DRAFT_REPORT_FORMAT_101';

export function isHblDraftFormat101Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_101$/i.test(String(code || ''));
}
