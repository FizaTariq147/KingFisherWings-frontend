import fs from 'node:fs';
const c = JSON.parse(fs.readFileSync('reports/specs/MAWB_DRAFT_REPORT_FORMAT.chrome.json', 'utf8'));
const big = c.rects.filter((r) => r[2] * r[3] > 30);
console.log('big', big.length, 'small', c.rects.length - big.length);
console.log(big.map((r) => r.join(',')).join(' | '));
console.log('dashes sample', JSON.stringify(c.dashes.slice(0, 3)), c.dashes.length);
const ys = {};
for (const d of c.dashes) ys[d[1]] = (ys[d[1]] || 0) + 1;
console.log(ys);
