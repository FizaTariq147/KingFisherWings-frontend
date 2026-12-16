export const HBL_DRAFT_FORMAT_8_CODE = 'HBL_DRAFT_REPORT_FORMAT_8';

export function isHblDraftFormat8Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_8$/i.test(String(code || ''));
}
