export const HBL_DRAFT_FORMAT_86_CODE = 'HBL_DRAFT_REPORT_FORMAT_86';

export function isHblDraftFormat86Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_86$/i.test(String(code || ''));
}
