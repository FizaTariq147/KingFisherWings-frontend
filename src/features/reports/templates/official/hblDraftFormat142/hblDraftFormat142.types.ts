export const HBL_DRAFT_FORMAT_142_CODE = 'HBL_DRAFT_REPORT_FORMAT_142';

export function isHblDraftFormat142Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_142$/i.test(String(code || ''));
}
