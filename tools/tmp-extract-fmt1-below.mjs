import fs from 'node:fs';
const s = fs.readFileSync(
  'src/features/reports/templates/official/measuredFaces.generated.ts',
  'utf8',
);
const marker = '"code":"INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA"';
const i = s.indexOf(marker);
const start = s.lastIndexOf('{', i);
let depth = 0;
let end = start;
for (let p = start; p < s.length; p++) {
  const ch = s[p];
  if (ch === '{') depth++;
  else if (ch === '}') {
    depth--;
    if (depth === 0) {
      end = p + 1;
      break;
    }
  }
}
const obj = JSON.parse(s.slice(start, end));
const texts = obj.pages[0].texts;
for (const [name, y0, y1] of [
  ['below billTo 720-741', 720, 741.2],
  ['below consignee 650-675', 650, 675.6],
  ['below narration 590-615', 590, 614.6],
]) {
  console.log('\n--', name, '--');
  for (const t of texts.filter((r) => r[2] >= y0 && r[2] <= y1).sort((a, b) => b[2] - a[2] || a[1] - b[1])) {
    console.log(JSON.stringify(t));
  }
}
