export const HBL_DRAFT_FORMAT_141_CODE = 'HBL_DRAFT_REPORT_FORMAT_141';

export function isHblDraftFormat141Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_141$/i.test(String(code || ''));
}
