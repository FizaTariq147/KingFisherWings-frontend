import { readFileSync } from 'fs';

const src = readFileSync(
  'src/features/reports/templates/official/measuredFaces.generated.ts',
  'utf8',
);
const key = 'FG_HBL_HKG';
const i = src.indexOf(`"code":"${key}"`);
const next = src.indexOf('"code":"', i + 20);
const chunk = src.slice(i, next > 0 ? next : i + 80000);
const marker = '"lines":';
const at = chunk.indexOf(marker);
let p = at + marker.length;
while (chunk[p] === ' ') p++;
let depth = 0;
let end = -1;
for (let q = p; q < chunk.length; q++) {
  if (chunk[q] === '[') depth++;
  else if (chunk[q] === ']') {
    depth--;
    if (depth === 0) {
      end = q;
      break;
    }
  }
}
const body = chunk.slice(p, end + 1);
const lines = [];
const re = /\[([\d.]+),([\d.]+),([\d.]+),([\d.]+)/g;
let m;
while ((m = re.exec(body))) {
  lines.push({ x1: +m[1], y1: +m[2], x2: +m[3], y2: +m[4] });
}

const nearLeft = lines.filter((l) => Math.abs(Math.min(l.x1, l.x2) - 20) < 2 || Math.abs(l.x1 - 20) < 1);
const nearRight = lines.filter((l) => Math.abs(Math.max(l.x1, l.x2) - 575) < 2);
console.log(
  'near left 20',
  nearLeft.map((l) => `(${l.x1},${l.y1})-(${l.x2},${l.y2})`),
);
console.log(
  'near right 575',
  nearRight.map((l) => `(${l.x1},${l.y1})-(${l.x2},${l.y2})`),
);

// all verticals longer than 30
const verts = lines
  .filter((l) => Math.abs(l.x1 - l.x2) < 1 && Math.abs(l.y1 - l.y2) > 30)
  .sort((a, b) => a.x1 - b.x1 || Math.min(a.y1, a.y2) - Math.min(b.y1, b.y2));
console.log('long verticals');
for (const l of verts) {
  console.log(`V x=${l.x1} y=${Math.min(l.y1, l.y2)}→${Math.max(l.y1, l.y2)}`);
}
