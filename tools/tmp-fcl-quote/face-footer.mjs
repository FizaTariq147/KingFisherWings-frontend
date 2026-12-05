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
const obj = s.slice(start, end);
for (const re of [/FCL QUOTATION/g, /User :/g, /Powered by/g, /<h3>/g]) {
  const hits = obj.match(re);
  console.log(String(re), hits && hits.length);
}
// crude footer rect hunt
const rectRe = /\[(\d+(?:\.\d+)?),(\d+(?:\.\d+)?),(\d+(?:\.\d+)?),(\d+(?:\.\d+)?),(\d+),(\d+),(\d+),1\]/g;
let m;
const footer = [];
while ((m = rectRe.exec(obj))) {
  const y = +m[2];
  const w = +m[3];
  const h = +m[4];
  if (y < 55 && w > 50 && h > 8 && h < 30) {
    footer.push({
      x: +m[1],
      y,
      w,
      h,
      r: +m[5],
      g: +m[6],
      b: +m[7],
    });
  }
}
console.log('footer fills', footer);

const slots = readFileSync(
  'src/features/reports/templates/official/brandingSlots.generated.ts',
  'utf8',
);
const si = slots.indexOf('"code":"FCL_QUOTATION_REPORT_FORMAT"');
console.log('brandingSlots idx', si);
if (si >= 0) console.log(slots.slice(si, si + 600));
