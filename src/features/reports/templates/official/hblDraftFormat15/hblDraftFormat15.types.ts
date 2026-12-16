export const HBL_DRAFT_FORMAT_15_CODE = 'HBL_DRAFT_REPORT_FORMAT_15';

export function isHblDraftFormat15Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_15$/i.test(String(code || ''));
}
