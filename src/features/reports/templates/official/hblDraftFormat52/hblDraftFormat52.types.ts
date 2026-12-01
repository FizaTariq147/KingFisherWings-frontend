export const HBL_DRAFT_FORMAT_52_CODE = 'HBL_DRAFT_REPORT_FORMAT_52';

export function isHblDraftFormat52Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_52$/i.test(String(code || ''));
}
