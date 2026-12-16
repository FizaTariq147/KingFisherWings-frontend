export const HBL_DRAFT_FORMAT_11_CODE = 'HBL_DRAFT_REPORT_FORMAT_11';

export function isHblDraftFormat11Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_11$/i.test(String(code || ''));
}
