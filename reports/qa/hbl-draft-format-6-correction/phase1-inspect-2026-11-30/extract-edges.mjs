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

const faceSrc = fs.readFileSync(
  'd:/KingFisherWings-frontend/src/features/reports/templates/official/measuredFaces.generated.ts',
  'utf8',
);
const face = extractCodeObject(faceSrc, 'HBL_DRAFT_REPORT_FORMAT_6');
const p = face.pages[0];
const brandSrc = fs.readFileSync(
  'd:/KingFisherWings-frontend/src/features/reports/templates/official/brandingSlots.generated.ts',
  'utf8',
);
const slots = extractCodeObject(brandSrc, 'HBL_DRAFT_REPORT_FORMAT_6');

const linesYlt40 = (p.lines || [])
  .map((l, idx) => ({
    idx,
    x1: +l[0].toFixed(2),
    y1: +l[1].toFixed(2),
    x2: +l[2].toFixed(2),
    y2: +l[3].toFixed(2),
    th: l[7],
    len: +Math.hypot(l[2] - l[0], l[3] - l[1]).toFixed(2),
  }))
  .filter((l) => Math.min(l.y1, l.y2) < 40 || Math.max(l.y1, l.y2) > 780)
  .sort((a, b) => Math.min(a.y1, a.y2) - Math.min(b.y1, b.y2));

const leftish = (p.lines || [])
  .map((l) => ({
    x: +(((l[0] + l[2]) / 2).toFixed(2)),
    y1: +Math.min(l[1], l[3]).toFixed(2),
    y2: +Math.max(l[1], l[3]).toFixed(2),
    th: l[7],
    dx: +Math.abs(l[0] - l[2]).toFixed(2),
    len: +Math.abs(l[3] - l[1]).toFixed(2),
  }))
  .filter((l) => l.dx < 1 && l.x < 30)
  .sort((a, b) => a.y1 - b.y1);

const rightish = (p.lines || [])
  .map((l) => ({
    x: +(((l[0] + l[2]) / 2).toFixed(2)),
    y1: +Math.min(l[1], l[3]).toFixed(2),
    y2: +Math.max(l[1], l[3]).toFixed(2),
    th: l[7],
    dx: +Math.abs(l[0] - l[2]).toFixed(2),
    len: +Math.abs(l[3] - l[1]).toFixed(2),
  }))
  .filter((l) => l.dx < 1 && l.x > 560)
  .sort((a, b) => a.y1 - b.y1);

const bottomishH = (p.lines || [])
  .map((l) => ({
    y: +(((l[1] + l[3]) / 2).toFixed(2)),
    x1: +Math.min(l[0], l[2]).toFixed(2),
    x2: +Math.max(l[0], l[2]).toFixed(2),
    th: l[7],
    dy: +Math.abs(l[1] - l[3]).toFixed(2),
    len: +Math.abs(l[2] - l[0]).toFixed(2),
  }))
  .filter((l) => l.dy < 1 && l.y < 45)
  .sort((a, b) => a.y - b.y || a.x1 - b.x1);

const rectsNearEdge = (p.rects || [])
  .map((r) => ({
    x: +r[0].toFixed(2),
    y: +r[1].toFixed(2),
    w: +r[2].toFixed(2),
    h: +r[3].toFixed(2),
    kind: r[7],
  }))
  .filter((r) => r.y < 40 || r.y + r.h > 780 || r.x < 25 || r.x + r.w > 570)
  .slice(0, 40);

const out = {
  linesNearTopBottom: linesYlt40,
  leftVerticals: leftish,
  rightVerticals: rightish,
  bottomHorizontals: bottomishH,
  rectsNearEdge,
  brandingFooter: slots?.footer || null,
  lineCount: (p.lines || []).length,
  rectCount: (p.rects || []).length,
  textCount: (p.texts || []).length,
};

fs.writeFileSync(new URL('./EDGES.json', import.meta.url), JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
