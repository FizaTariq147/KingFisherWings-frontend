export const HBL_DRAFT_FORMAT_54_CODE = 'HBL_DRAFT_REPORT_FORMAT_54';

export function isHblDraftFormat54Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_54$/i.test(String(code || ''));
}
