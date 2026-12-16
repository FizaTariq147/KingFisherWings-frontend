export const HBL_DRAFT_FORMAT_4_CODE = 'HBL_DRAFT_REPORT_FORMAT_4';

export function isHblDraftFormat4Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_4$/i.test(String(code || ''));
}
