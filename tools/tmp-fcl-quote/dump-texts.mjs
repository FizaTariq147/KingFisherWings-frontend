import { readFileSync, writeFileSync } from 'fs';

const s = readFileSync(
  'src/features/reports/templates/official/measuredFaces.generated.ts',
  'utf8',
);
const needle = '"code":"FCL_QUOTATION_REPORT_FORMAT"';
const idx = s.indexOf(needle);
let start = idx;
while (start > 0 && s[start] !== '{') start -= 1;
let d = 0;
let end = start;
for (let i = start; i < s.length; i++) {
  if (s[i] === '{') d += 1;
  else if (s[i] === '}') {
    d -= 1;
    if (d === 0) {
      end = i + 1;
      break;
    }
  }
}
const obj = JSON.parse(s.slice(start, end));
const page = obj.pages[0];
const texts = page.texts
  .map((t) => ({ text: t[0], x: t[1], y: t[2], size: t[3], bold: t[4] }))
  .filter((t) => t.y > 740 || t.y < 55 || /QUOTATION|FCL|User|Powered|h3|WEB|FRESA|Chennai/i.test(t.text));
console.log('header/title/footer texts:');
for (const t of texts.sort((a, b) => b.y - a.y || a.x - b.x)) {
  console.log(JSON.stringify(t));
}
const titleBand = page.texts.filter((t) => t[2] > 740 && t[2] < 770);
console.log('\ntitle-band all:');
for (const t of titleBand.sort((a, b) => a[1] - b[1])) {
  console.log(JSON.stringify({ text: t[0], x: t[1], y: t[2], size: t[3] }));
}
writeFileSync(
  'tools/tmp-fcl-quote/header-texts.json',
  JSON.stringify({ headerish: texts, titleBand }, null, 2),
);
