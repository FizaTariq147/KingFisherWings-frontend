export const HBL_DRAFT_FORMAT_138_CODE = 'HBL_DRAFT_REPORT_FORMAT_138';

export function isHblDraftFormat138Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_138$/i.test(String(code || ''));
}
