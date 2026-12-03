export const HBL_DRAFT_FORMAT_147_CODE = 'HBL_DRAFT_REPORT_FORMAT_147';

export function isHblDraftFormat147Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_147$/i.test(String(code || ''));
}
