export const HBL_DRAFT_FORMAT_77_CODE = 'HBL_DRAFT_REPORT_FORMAT_77';

export function isHblDraftFormat77Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_77$/i.test(String(code || ''));
}
