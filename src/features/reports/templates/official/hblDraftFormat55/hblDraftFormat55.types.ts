export const HBL_DRAFT_FORMAT_55_CODE = 'HBL_DRAFT_REPORT_FORMAT_55';

export function isHblDraftFormat55Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_55$/i.test(String(code || ''));
}
