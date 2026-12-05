import { readFileSync } from 'fs';

const s = readFileSync(
  'src/features/reports/templates/official/measuredFaces.generated.ts',
  'utf8',
);
const i = s.indexOf('"code":"AIR_QUOTATION_REPORT_FORMAT"');
let start = i;
while (start > 0 && s[start] !== '{') start -= 1;
let d = 0;
let end = start;
for (let j = start; j < s.length; j++) {
  if (s[j] === '{') d += 1;
  else if (s[j] === '}') {
    d -= 1;
    if (d === 0) {
      end = j + 1;
      break;
    }
  }
}
const o = JSON.parse(s.slice(start, end));
const page = o.pages[0];
console.log('page', o.widthPt, o.heightPt);

const nearEdge = page.lines.filter((l) => {
  const xs = [l[0], l[2]];
  const ys = [l[1], l[3]];
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const long = Math.max(maxX - minX, maxY - minY) > 100;
  return (
    long &&
    (minX < 20 || maxX > 570 || minY < 25 || maxY > 820)
  );
});
console.log('near-edge long lines', nearEdge.length);
for (const l of nearEdge.slice(0, 40)) {
  console.log(JSON.stringify(l));
}

const strokeRects = page.rects.filter((r) => r[7] !== 1 && (r[2] > 400 || r[3] > 400));
console.log('large stroke rects', strokeRects);

const fills = page.rects.filter((r) => r[7] === 1 && r[2] > 500);
console.log(
  'wide fills',
  fills.map((r) => ({ x: r[0], y: r[1], w: r[2], h: r[3], rgb: [r[4], r[5], r[6]] })),
);
