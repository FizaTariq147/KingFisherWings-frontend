import fs from 'node:fs';

function extractObject(file, code) {
  const t = fs.readFileSync(file, 'utf8');
  const key = `"code":"${code}"`;
  const i = t.indexOf(key);
  if (i < 0) throw new Error(`not found: ${code} in ${file}`);
  let start = i;
  while (start > 0 && t[start] !== '{') start -= 1;
  let depth = 0;
  let end = start;
  for (let j = start; j < t.length; j += 1) {
    if (t[j] === '{') depth += 1;
    else if (t[j] === '}') {
      depth -= 1;
      if (depth === 0) {
        end = j + 1;
        break;
      }
    }
  }
  return JSON.parse(t.slice(start, end));
}

const CODE = 'HBL_DRAFT_REPORT_FORMAT_46';
const OUT = 'reports/qa/fresa-multi-format/hbl-format46-781';
fs.mkdirSync(OUT, { recursive: true });

const face = extractObject(
  'src/features/reports/templates/official/measuredFaces.generated.ts',
  CODE,
);
const slots = extractObject(
  'src/features/reports/templates/official/brandingSlots.generated.ts',
  CODE,
);

const page = face.pages[0];
const lines = (page.lines || []).map((l) =>
  Array.isArray(l) ? { x1: l[0], y1: l[1], x2: l[2], y2: l[3], th: l[4] } : l,
);
const hs = lines
  .filter((l) => Math.abs(l.y1 - l.y2) < 0.5)
  .sort((a, b) => b.y1 - a.y1);
const vs = lines
  .filter((l) => Math.abs(l.x1 - l.x2) < 0.5)
  .sort((a, b) => a.x1 - b.x1 || b.y1 - a.y1);

const out = [];
out.push(
  JSON.stringify(
    {
      code: face.code,
      pageCount: face.pageCount,
      widthPt: face.widthPt,
      heightPt: face.heightPt,
      branding: face.branding,
      fieldSlots: face.fieldSlots,
      rectCount: (page.rects || []).length,
      lineCount: lines.length,
      textCount: (page.texts || []).length,
    },
    null,
    2,
  ),
);
out.push('--- H lines ---');
for (const l of hs) {
  out.push(
    `H y=${l.y1.toFixed(1)} x=${Math.min(l.x1, l.x2).toFixed(1)}-${Math.max(l.x1, l.x2).toFixed(1)} th=${l.th ?? ''}`,
  );
}
out.push('--- V lines ---');
for (const l of vs) {
  out.push(
    `V x=${l.x1.toFixed(1)} y=${Math.min(l.y1, l.y2).toFixed(1)}-${Math.max(l.y1, l.y2).toFixed(1)} th=${l.th ?? ''}`,
  );
}
out.push('--- branding slots ---');
out.push(JSON.stringify(slots, null, 2));
out.push('--- key texts (y<=220 or y>=700 or Delivery/Received/DRAFT/B/L) ---');
for (const x of page.texts || []) {
  const s = Array.isArray(x) ? x : [x.str, x.x, x.y, x.size];
  const str = String(s[0] || '');
  const y = Number(s[2]);
  if (
    y <= 220 ||
    y >= 700 ||
    /Delivery|Received|DRAFT|B\/L|Bill of Lading|Agent|Shipper|Consignee|Notify/i.test(str)
  ) {
    out.push(JSON.stringify(s));
  }
}

const text = out.join('\n');
fs.writeFileSync(`${OUT}/_hbl46-face-dump.txt`, text);
console.log(text);
