export const HBL_DRAFT_FORMAT_69_CODE = 'HBL_DRAFT_REPORT_FORMAT_69';

export function isHblDraftFormat69Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_69$/i.test(String(code || ''));
}
