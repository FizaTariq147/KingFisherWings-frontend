export const HBL_DRAFT_FORMAT_26_CODE = 'HBL_DRAFT_REPORT_FORMAT_26';

export function isHblDraftFormat26Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_26$/i.test(String(code || ''));
}
