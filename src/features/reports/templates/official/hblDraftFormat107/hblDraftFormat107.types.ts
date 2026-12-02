export const HBL_DRAFT_FORMAT_107_CODE = 'HBL_DRAFT_REPORT_FORMAT_107';

export function isHblDraftFormat107Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_107$/i.test(String(code || ''));
}
