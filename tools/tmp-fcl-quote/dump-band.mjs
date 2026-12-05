import { readFileSync } from 'fs';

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
const cyanish = page.rects.filter((r) => {
  const [, y, w, h, rC, g, b] = r;
  return h > 10 && h < 40 && w > 200 && g > 150 && b > 180 && rC < 200;
});
console.log('cyanish bands', cyanish);
const nearTitle = page.rects.filter((r) => r[1] >= 730 && r[1] <= 780);
console.log('rects y 730-780', nearTitle.slice(0, 30));
// letter body exact match test
const body = page.texts.find((t) => /While thanking/i.test(t[0]));
console.log('body text length', body?.[0]?.length);
console.log('body ends with', JSON.stringify(body?.[0]?.slice(-40)));
const labelsPartial = 'While thanking you for giving us an opportunity to quote for you requirement. Please find';
console.log('LABELS exact match?', body?.[0]?.trim() === labelsPartial);
console.log('LABELS startsWith?', body?.[0]?.trim().startsWith(labelsPartial));
