export const HBL_DRAFT_FORMAT_67_CODE = 'HBL_DRAFT_REPORT_FORMAT_67';

export function isHblDraftFormat67Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_67$/i.test(String(code || ''));
}
