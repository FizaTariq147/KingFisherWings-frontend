const fs = require('fs');
const s = fs.readFileSync(
  'src/features/reports/templates/official/measuredFaces.generated.ts',
  'utf8',
);
for (const needle of [
  'INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA',
  'INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA',
  'INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA',
  'INVOICE_REPORT_FORMAT_4_STANDARD_TAX_INVOICE',
]) {
  const m = s.indexOf(`"code":"${needle}"`);
  if (m < 0) {
    console.log(needle, 'MISSING');
    continue;
  }
  let i = m;
  while (i > 0 && s[i] !== '{') i--;
  let depth = 0;
  let end = -1;
  for (let j = i; j < s.length; j++) {
    if (s[j] === '{') depth++;
    else if (s[j] === '}') {
      depth--;
      if (depth === 0) {
        end = j + 1;
        break;
      }
    }
  }
  const obj = JSON.parse(s.slice(i, end));
  console.log('\n===', needle, '===');
  console.log('fieldSlots', JSON.stringify(obj.fieldSlots, null, 2));
}
