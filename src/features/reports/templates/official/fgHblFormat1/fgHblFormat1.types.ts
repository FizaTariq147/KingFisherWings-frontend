export const FG_HBL_FORMAT_1_CODE = 'FG_HBL_FORMAT_1';

export function isFgHblFormat1Code(code: string): boolean {
  return /^FG_HBL_FORMAT_1$/i.test(String(code || '').trim());
}
