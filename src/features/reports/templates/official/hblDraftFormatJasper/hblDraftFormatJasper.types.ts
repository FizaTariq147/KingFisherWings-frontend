/** Catalogue HBL Draft Report Format Jasper (typo pin: fomat-jasper). */
export const HBL_DRAFT_FORMAT_JASPER_CODE = 'HBL_DRAFT_REPORT_FORMAT_JASPER';

export function isHblDraftFormatJasperDedicatedCode(
  code: string | null | undefined,
): boolean {
  return /^HBL_DRAFT_REPORT_FORMAT_JASPER$/i.test(String(code || ''));
}
