export const FG_HBL_FORMAT_14_CODE = 'FG_HBL_FORMAT_14';

export function isFgHblFormat14Code(code: string): boolean {
  return /^FG_HBL_FORMAT_14$/i.test(String(code || '').trim());
}
