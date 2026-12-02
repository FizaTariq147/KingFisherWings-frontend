export const HBL_DRAFT_FORMAT_92_CODE = 'HBL_DRAFT_REPORT_FORMAT_92';

export function isHblDraftFormat92Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_92$/i.test(String(code || ''));
}
