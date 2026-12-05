import { readFileSync, writeFileSync } from 'fs';

const s = readFileSync(
  'src/features/reports/templates/official/measuredFaces.generated.ts',
  'utf8',
);
const needle = '"code":"HAWB_DRAFT_REPORT_FORMAT_2"';
const idx = s.indexOf(needle);
let start = idx;
while (start > 0 && s[start] !== '{') start -= 1;
let depth = 0;
let end = start;
for (let i = start; i < s.length; i++) {
  if (s[i] === '{') depth++;
  else if (s[i] === '}') {
    depth--;
    if (depth === 0) {
      end = i + 1;
      break;
    }
  }
}
const obj = s.slice(start, end);
const hits = [];
for (const re of [
  /Shipper certifies[^"]+/g,
  /INSURANCE[^"]+/g,
  /Issuing Carrier[^"]+/g,
  /Signature of Issuing[^"]+/g,
]) {
  let m;
  while ((m = re.exec(obj))) hits.push(m[0].slice(0, 200));
}
writeFileSync('tools/tmp-hawb-draft2/face-cert.txt', hits.join('\n---\n'));
console.log(hits.join('\n---\n'));
