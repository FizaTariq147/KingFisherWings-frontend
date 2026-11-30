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
const hits = (p.texts || [])
  .filter((t) => /^(KGS|CBM|FCL|NIL|PACKAGES|DRAFT|By|Tel|Email)/i.test(String(t[0] || '').trim()))
  .map((t) => ({
    t: String(t[0]),
    x: +t[1].toFixed(1),
    y: +t[2].toFixed(1),
    s: t[3],
    bold: t[4],
  }));
console.log(JSON.stringify(hits, null, 2));
fs.writeFileSync(new URL('./UNITS.json', import.meta.url), JSON.stringify(hits, null, 2));
