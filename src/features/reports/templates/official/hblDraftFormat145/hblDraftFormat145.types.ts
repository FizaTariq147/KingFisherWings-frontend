export const HBL_DRAFT_FORMAT_145_CODE = 'HBL_DRAFT_REPORT_FORMAT_145';

export function isHblDraftFormat145Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_145$/i.test(String(code || ''));
}
