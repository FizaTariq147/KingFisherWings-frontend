export const HBL_DRAFT_FORMAT_139_CODE = 'HBL_DRAFT_REPORT_FORMAT_139';

export function isHblDraftFormat139Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_139$/i.test(String(code || ''));
}
