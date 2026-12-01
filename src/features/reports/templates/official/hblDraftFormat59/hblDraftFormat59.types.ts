export const HBL_DRAFT_FORMAT_59_CODE = 'HBL_DRAFT_REPORT_FORMAT_59';

export function isHblDraftFormat59Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_59$/i.test(String(code || ''));
}
