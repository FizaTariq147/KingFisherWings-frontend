export const HBL_DRAFT_FORMAT_2_CODE = 'HBL_DRAFT_REPORT_FORMAT_2';

export function isHblDraftFormat2Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_2$/i.test(String(code || ''));
}
