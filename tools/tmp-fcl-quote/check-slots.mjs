import { readFileSync } from 'fs';

const s = readFileSync(
  'src/features/reports/templates/official/brandingSlots.generated.ts',
  'utf8',
);
for (const code of [
  'AIR_QUOTATION_WITH_AIRLINE_REPORT_FORMAT',
  'AIR_QUOTATION_REPORT_FORMAT',
  'FCL_QUOTATION_REPORT_FORMAT',
]) {
  const i = s.indexOf(`"code":"${code}"`);
  console.log(code, i >= 0 ? 'yes' : 'no');
  if (i >= 0) console.log(s.slice(i, i + 280));
}
