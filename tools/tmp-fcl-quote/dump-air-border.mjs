import { readFileSync } from 'fs';

const s = readFileSync(
  'src/features/reports/templates/official/measuredFaces.generated.ts',
  'utf8',
);
const i = s.indexOf('"code":"AIR_QUOTATION_REPORT_FORMAT"');
let start = i;
while (start > 0 && s[start] !== '{') start -= 1;
let d = 0;
let end = start;
for (let j = start; j < s.length; j++) {
  if (s[j] === '{') d += 1;
  else if (s[j] === '}') {
    d -= 1;
    if (d === 0) {
      end = j + 1;
      break;
    }
  }
}
const o = JSON.parse(s.slice(start, end));
const page = o.pages[0];
const vs = page.lines.filter((l) => Math.abs(l[0] - l[2]) < 1 && Math.abs(l[1] - l[3]) > 600);
const hs = page.lines.filter((l) => Math.abs(l[1] - l[3]) < 1 && Math.abs(l[0] - l[2]) > 500);
console.log('long V', vs.slice(0, 8));
console.log(
  'edge H',
  hs.filter((l) => l[1] > 800 || l[1] < 50).slice(0, 10),
);
console.log(
  'charges-ish lines y 300-480',
  page.lines
    .filter((l) => Math.min(l[1], l[3]) > 300 && Math.max(l[1], l[3]) < 480)
    .slice(0, 20),
);
