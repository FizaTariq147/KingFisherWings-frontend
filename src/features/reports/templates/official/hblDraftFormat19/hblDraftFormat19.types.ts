export const HBL_DRAFT_FORMAT_19_CODE = 'HBL_DRAFT_REPORT_FORMAT_19';

export function isHblDraftFormat19Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_19$/i.test(String(code || ''));
}
