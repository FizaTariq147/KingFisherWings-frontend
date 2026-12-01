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
const mid = lines
  .filter((l) => {
    const minY = Math.min(l.y1, l.y2);
    const maxY = Math.max(l.y1, l.y2);
    return maxY > 480 && minY < 820;
  })
  .sort(
    (a, b) =>
      Math.max(b.y1, b.y2) - Math.max(a.y1, a.y2) ||
      a.x1 - b.x1,
  );
for (const l of mid) {
  const h = Math.abs(l.y1 - l.y2) < 1;
  console.log(
    h
      ? `H y=${l.y1} x=${Math.min(l.x1, l.x2)}→${Math.max(l.x1, l.x2)}`
      : `V x=${l.x1} y=${Math.min(l.y1, l.y2)}→${Math.max(l.y1, l.y2)}`,
  );
}
console.log('--- routing verts ---');
const verts = lines
  .filter(
    (l) =>
      Math.abs(l.x1 - l.x2) < 1 &&
      Math.max(l.y1, l.y2) > 480 &&
      Math.min(l.y1, l.y2) < 580,
  )
  .sort((a, b) => a.x1 - b.x1);
for (const l of verts) {
  console.log(`V x=${l.x1} y=${Math.min(l.y1, l.y2)}→${Math.max(l.y1, l.y2)}`);
}
