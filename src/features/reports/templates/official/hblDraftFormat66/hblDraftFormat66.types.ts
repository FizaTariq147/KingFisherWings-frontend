export const HBL_DRAFT_FORMAT_66_CODE = 'HBL_DRAFT_REPORT_FORMAT_66';

export function isHblDraftFormat66Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_66$/i.test(String(code || ''));
}
