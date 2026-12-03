export const HBL_DRAFT_FORMAT_134_CODE = 'HBL_DRAFT_REPORT_FORMAT_134';

export function isHblDraftFormat134Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_134$/i.test(String(code || ''));
}
