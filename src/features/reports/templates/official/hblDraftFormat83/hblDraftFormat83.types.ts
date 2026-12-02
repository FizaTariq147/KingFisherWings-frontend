export const HBL_DRAFT_FORMAT_83_CODE = 'HBL_DRAFT_REPORT_FORMAT_83';

export function isHblDraftFormat83Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_83$/i.test(String(code || ''));
}
