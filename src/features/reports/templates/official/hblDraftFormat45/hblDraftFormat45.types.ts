export const HBL_DRAFT_FORMAT_45_CODE = 'HBL_DRAFT_REPORT_FORMAT_45';

export function isHblDraftFormat45Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_45$/i.test(String(code || ''));
}
