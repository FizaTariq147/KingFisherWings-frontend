export const HBL_DRAFT_FORMAT_27_CODE = 'HBL_DRAFT_REPORT_FORMAT_27';

export function isHblDraftFormat27Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_27$/i.test(String(code || ''));
}
