import { readFileSync } from 'fs';

const src = readFileSync(
  'src/features/reports/templates/official/measuredFaces.generated.ts',
  'utf8',
);
const key = 'FG_HBL_HKG';
const i = src.indexOf(`"code":"${key}"`);
const next = src.indexOf('"code":"', i + 20);
const chunk = src.slice(i, next > 0 ? next : i + 80000);

function extract(label) {
  const marker = `"${label}":`;
  const at = chunk.indexOf(marker);
  if (at < 0) return null;
  let p = at + marker.length;
  while (chunk[p] === ' ') p++;
  if (chunk[p] !== '[') return null;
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
  return chunk.slice(p, end + 1);
}

const body = extract('lines') || '';
const lines = [];
const re = /\[([\d.]+),([\d.]+),([\d.]+),([\d.]+)/g;
let m;
while ((m = re.exec(body))) {
  lines.push({ x1: +m[1], y1: +m[2], x2: +m[3], y2: +m[4] });
}
console.log('line count', lines.length);

// Party column / mid page horizontals and the center divider
const interesting = lines
  .filter((l) => {
    const minY = Math.min(l.y1, l.y2);
    const maxY = Math.max(l.y1, l.y2);
    const minX = Math.min(l.x1, l.x2);
    const maxX = Math.max(l.x1, l.x2);
    const horiz = Math.abs(l.y1 - l.y2) < 1;
    const vert = Math.abs(l.x1 - l.x2) < 1;
    if (vert && Math.abs(l.x1 - 299.5) < 3 && maxY - minY > 40) return true;
    if (horiz && maxY > 480 && maxY < 820 && maxX - minX > 80) return true;
    if (horiz && maxY > 100 && maxY < 250 && maxX - minX > 80) return true;
    return false;
  })
  .sort((a, b) => Math.max(b.y1, b.y2) - Math.max(a.y1, a.y2) || a.x1 - b.x1);

console.log('interesting lines');
for (const l of interesting) {
  const horiz = Math.abs(l.y1 - l.y2) < 1;
  console.log(
    horiz
      ? `H y=${l.y1} x=${Math.min(l.x1, l.x2)}→${Math.max(l.x1, l.x2)}`
      : `V x=${l.x1} y=${Math.min(l.y1, l.y2)}→${Math.max(l.y1, l.y2)}`,
  );
}

const texts = extract('texts') || '';
const tre = /\["([^"]*)",([\d.]+),([\d.]+),([\d.]+)/g;
const labels = [];
while ((m = tre.exec(texts))) {
  if (/Shipper|Consignee|Notify|Vessel|Port of|Place of|Job No|Freight|ONBOARD|Signed/i.test(m[1])) {
    labels.push({ t: m[1], x: +m[2], y: +m[3] });
  }
}
console.log('labels', labels.slice(0, 30));
