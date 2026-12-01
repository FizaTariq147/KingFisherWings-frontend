export const HBL_DRAFT_FORMAT_64_CODE = 'HBL_DRAFT_REPORT_FORMAT_64';

export function isHblDraftFormat64Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_64$/i.test(String(code || ''));
}
