const fs = require('fs');
const s = fs.readFileSync(
  'src/features/reports/templates/official/measuredFaces.generated.ts',
  'utf8',
);
const needle = 'HBL_DRAFT_REPORT_FORMAT_29';
const m = s.indexOf(`"code":"${needle}"`);
console.log('found', m);
if (m < 0) process.exit(1);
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
console.log('page', obj.widthPt, obj.heightPt);
console.log('branding', obj.branding);
console.log('logo', obj.logo);
console.log('addressLines', obj.addressLines);
const page = obj.pages[0];
const lines = page.lines || [];
// horizontals near consign or top
const hs = lines
  .filter((l) => {
    const [, y1, , y2] = l;
    const y = (y1 + y2) / 2;
    return Math.abs(y1 - y2) < 1.2 && y >= 680 && y <= 830;
  })
  .map((l) => ({
    x1: +l[0].toFixed(1),
    y: +l[1].toFixed(1),
    x2: +l[2].toFixed(1),
  }))
  .sort((a, b) => b.y - a.y || a.x1 - b.x1);
console.log('H lines 680-830', JSON.stringify(hs, null, 2));
const texts = page.texts
  .filter((t) => t[2] >= 680)
  .map((t) => ({ t: t[0], x: +t[1].toFixed(1), y: +t[2].toFixed(1), sz: +t[3].toFixed(1) }))
  .sort((a, b) => b.y - a.y || a.x - b.x);
console.log('texts y>=680', JSON.stringify(texts, null, 2));
