export const FG_HBL_MAGICLOGISYS_CODE = 'FG_HBL_MAGICLOGISYS';

export function isFgHblMagiclogisysCode(code: string): boolean {
  return /^FG_HBL_MAGICLOGISYS$/i.test(String(code || '').trim());
}
