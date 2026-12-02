export const HBL_DRAFT_FORMAT_118_CODE = 'HBL_DRAFT_REPORT_FORMAT_118';

export function isHblDraftFormat118Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_118$/i.test(String(code || ''));
}
