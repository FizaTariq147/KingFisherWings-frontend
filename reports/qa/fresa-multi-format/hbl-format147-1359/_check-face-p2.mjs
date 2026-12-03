import fs from 'node:fs';

const t = fs.readFileSync(
  'src/features/reports/templates/official/measuredFaces.generated.ts',
  'utf8',
);
const key = '"code":"HBL_DRAFT_REPORT_FORMAT_147"';
const i = t.indexOf(key);
let start = i;
while (start > 0 && t[start] !== '{') start -= 1;
let depth = 0;
let end = start;
for (let j = start; j < t.length; j += 1) {
  if (t[j] === '{') depth += 1;
  else if (t[j] === '}') {
    depth -= 1;
    if (depth === 0) {
      end = j + 1;
      break;
    }
  }
}
const face = JSON.parse(t.slice(start, end));
console.log('pages', face.pages.length);
console.log('p2 texts', JSON.stringify(face.pages[1].texts, null, 2));
