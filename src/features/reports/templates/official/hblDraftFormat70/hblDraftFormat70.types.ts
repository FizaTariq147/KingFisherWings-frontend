export const HBL_DRAFT_FORMAT_70_CODE = 'HBL_DRAFT_REPORT_FORMAT_70';

export function isHblDraftFormat70Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_70$/i.test(String(code || ''));
}
