export const HBL_DRAFT_FORMAT_40_CODE = 'HBL_DRAFT_REPORT_FORMAT_40';

export function isHblDraftFormat40Code(code: string | undefined | null): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_40$/i.test(String(code || ''));
}
