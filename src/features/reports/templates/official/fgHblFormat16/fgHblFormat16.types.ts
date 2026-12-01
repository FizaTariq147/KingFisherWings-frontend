export const FG_HBL_FORMAT_16_CODE = 'FG_HBL_FORMAT_16';

export function isFgHblFormat16Code(code: string | null | undefined): boolean {
  return /^FG_HBL_FORMAT_16$/i.test(String(code || ''));
}
