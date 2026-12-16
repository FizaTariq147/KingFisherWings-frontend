export const HBL_DRAFT_FORMAT_151_CODE = 'HBL_DRAFT_REPORT_FORMAT_151';

export function isHblDraftFormat151Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_151$/i.test(String(code || ''));
}
