import fs from 'node:fs';

function extractCodeObject(src, code) {
  const marker = `"code":"${code}"`;
  const i = src.indexOf(marker);
  if (i < 0) return null;
  let start = i;
  while (start > 0 && src[start] !== '{') start -= 1;
  let depth = 0;
  let end = start;
  for (; end < src.length; end += 1) {
    const ch = src[end];
    if (ch === '{') depth += 1;
    else if (ch === '}') {
      depth -= 1;
      if (depth === 0) {
        end += 1;
        break;
      }
    }
  }
  return JSON.parse(src.slice(start, end));
}

const face = extractCodeObject(
  fs.readFileSync(
    'd:/KingFisherWings-frontend/src/features/reports/templates/official/measuredFaces.generated.ts',
    'utf8',
  ),
  'HBL_DRAFT_REPORT_FORMAT_6',
);
const p = face.pages[0];

const nearLeft = (p.lines || [])
  .map((l) => ({
    x: +(((l[0] + l[2]) / 2).toFixed(2)),
    y1: +Math.min(l[1], l[3]).toFixed(2),
    y2: +Math.max(l[1], l[3]).toFixed(2),
    dx: +Math.abs(l[0] - l[2]).toFixed(2),
    len: +Math.abs(l[3] - l[1]).toFixed(2),
    th: l[7],
  }))
  .filter((l) => l.dx < 1.2 && l.x >= 15 && l.x <= 25)
  .sort((a, b) => a.y1 - b.y1);

const nearRight = (p.lines || [])
  .map((l) => ({
    x: +(((l[0] + l[2]) / 2).toFixed(2)),
    y1: +Math.min(l[1], l[3]).toFixed(2),
    y2: +Math.max(l[1], l[3]).toFixed(2),
    dx: +Math.abs(l[0] - l[2]).toFixed(2),
    len: +Math.abs(l[3] - l[1]).toFixed(2),
    th: l[7],
  }))
  .filter((l) => l.dx < 1.2 && l.x >= 565 && l.x <= 580)
  .sort((a, b) => a.y1 - b.y1);

const nearBottom = (p.lines || [])
  .map((l) => ({
    y: +(((l[1] + l[3]) / 2).toFixed(2)),
    x1: +Math.min(l[0], l[2]).toFixed(2),
    x2: +Math.max(l[0], l[2]).toFixed(2),
    dy: +Math.abs(l[1] - l[3]).toFixed(2),
    len: +Math.abs(l[2] - l[0]).toFixed(2),
    th: l[7],
  }))
  .filter((l) => l.dy < 1.2 && l.y >= 18 && l.y <= 40)
  .sort((a, b) => a.y - b.y || a.x1 - b.x1);

const strokeRects = (p.rects || [])
  .filter((r) => r[7] !== 1 && r[2] > 400 && r[3] > 500)
  .map((r) => ({
    x: +r[0].toFixed(2),
    y: +r[1].toFixed(2),
    w: +r[2].toFixed(2),
    h: +r[3].toFixed(2),
    kind: r[7],
  }));

const out = { nearLeft, nearRight, nearBottom, strokeRects, totalLines: p.lines.length };
fs.writeFileSync(new URL('./OUTER.json', import.meta.url), JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
