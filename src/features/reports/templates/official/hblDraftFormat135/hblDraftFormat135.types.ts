export const HBL_DRAFT_FORMAT_135_CODE = 'HBL_DRAFT_REPORT_FORMAT_135';

export function isHblDraftFormat135Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_135$/i.test(String(code || ''));
}
