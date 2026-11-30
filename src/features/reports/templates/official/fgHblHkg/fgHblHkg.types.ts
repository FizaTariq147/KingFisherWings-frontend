export const FG_HBL_HKG_CODE = 'FG_HBL_HKG';

export function isFgHblHkgCode(code: string): boolean {
  return /^FG_HBL_HKG$/i.test(String(code || '').trim());
}

export type FgHblHkgContainerRow = {
  marks: string;
  packages: string;
  description: string;
  weight: string;
  measurement: string;
};
