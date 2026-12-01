export const HBL_DRAFT_FORMAT_36_CODE = 'HBL_DRAFT_REPORT_FORMAT_36';

export function isHblDraftFormat36Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_36$/i.test(String(code || ''));
}
