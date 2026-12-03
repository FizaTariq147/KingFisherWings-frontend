export const HBL_DRAFT_FORMAT_128_CODE = 'HBL_DRAFT_REPORT_FORMAT_128';

export function isHblDraftFormat128Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_128$/i.test(String(code || ''));
}
