export const HBL_DRAFT_FORMAT_144_CODE = 'HBL_DRAFT_REPORT_FORMAT_144';

export function isHblDraftFormat144Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_144$/i.test(String(code || ''));
}
