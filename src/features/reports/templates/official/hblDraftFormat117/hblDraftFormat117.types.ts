export const HBL_DRAFT_FORMAT_117_CODE = 'HBL_DRAFT_REPORT_FORMAT_117';

export function isHblDraftFormat117Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_117$/i.test(String(code || ''));
}
