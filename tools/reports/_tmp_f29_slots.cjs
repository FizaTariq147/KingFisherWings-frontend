const fs = require('fs');
const s = fs.readFileSync(
  'src/features/reports/templates/official/measuredFaces.generated.ts',
  'utf8',
);
const needle = 'HBL_DRAFT_REPORT_FORMAT_29';
const m = s.indexOf(`"code":"${needle}"`);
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
console.log(JSON.stringify(obj.fieldSlots, null, 2));
console.log('brandingSlots related', obj.branding, obj.logo, obj.company);
// more H lines around consign
const lines = obj.pages[0].lines || [];
const allH = lines
  .filter((l) => Math.abs(l[1] - l[3]) < 1.2)
  .map((l) => ({ x1: +l[0].toFixed(1), y: +l[1].toFixed(1), x2: +l[2].toFixed(1) }))
  .sort((a, b) => b.y - a.y);
console.log('all H', JSON.stringify(allH.slice(0, 40), null, 2));
