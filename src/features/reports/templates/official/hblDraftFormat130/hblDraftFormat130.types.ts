export const HBL_DRAFT_FORMAT_130_CODE = 'HBL_DRAFT_REPORT_FORMAT_130';

export function isHblDraftFormat130Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_130$/i.test(String(code || ''));
}
