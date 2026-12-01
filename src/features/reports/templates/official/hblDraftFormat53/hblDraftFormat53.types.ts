export const HBL_DRAFT_FORMAT_53_CODE = 'HBL_DRAFT_REPORT_FORMAT_53';

export function isHblDraftFormat53Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_53$/i.test(String(code || ''));
}
