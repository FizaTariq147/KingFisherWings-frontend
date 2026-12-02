export const HBL_DRAFT_FORMAT_96_CODE = 'HBL_DRAFT_REPORT_FORMAT_96';

export function isHblDraftFormat96Code(code: string | null | undefined): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_96$/i.test(String(code || ''));
}
