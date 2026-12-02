export const HBL_DRAFT_FORMAT_88_CODE = 'HBL_DRAFT_REPORT_FORMAT_88';

export function isHblDraftFormat88Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_88$/i.test(String(code || ''));
}
