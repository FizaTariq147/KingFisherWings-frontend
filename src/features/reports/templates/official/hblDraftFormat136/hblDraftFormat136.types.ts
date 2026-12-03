export const HBL_DRAFT_FORMAT_136_CODE = 'HBL_DRAFT_REPORT_FORMAT_136';

export function isHblDraftFormat136Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_136$/i.test(String(code || ''));
}
