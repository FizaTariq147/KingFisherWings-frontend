export const FG_HBL_ORIGINAL_FORMAT_87_CODE = 'FG_HBL_ORIGINAL_FORMAT_87';

export function isFgHblOriginalFormat87Code(code: string | null | undefined): boolean {
  return /^FG_HBL_ORIGINAL_FORMAT_87$/i.test(String(code || ''));
}
