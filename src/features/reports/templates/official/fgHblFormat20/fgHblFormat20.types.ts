export const FG_HBL_FORMAT_20_CODE = 'FG_HBL_FORMAT_20';

export function isFgHblFormat20Code(code: string | null | undefined): boolean {
  return /^FG_HBL_FORMAT_20$/i.test(String(code || ''));
}
