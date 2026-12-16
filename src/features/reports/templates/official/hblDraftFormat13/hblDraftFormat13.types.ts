export const HBL_DRAFT_FORMAT_13_CODE = 'HBL_DRAFT_REPORT_FORMAT_13';

export function isHblDraftFormat13Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_13$/i.test(String(code || ''));
}
