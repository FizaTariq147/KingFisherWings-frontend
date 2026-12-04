export const HBL_DRAFT_FORMAT_149_CODE = 'HBL_DRAFT_REPORT_FORMAT_149';

export function isHblDraftFormat149Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_149$/i.test(String(code || ''));
}
