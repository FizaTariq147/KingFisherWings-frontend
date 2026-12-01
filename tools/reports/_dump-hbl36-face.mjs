import fs from 'node:fs';

const t = fs.readFileSync(
  'src/features/reports/templates/official/measuredFaces.generated.ts',
  'utf8',
);
const key = '"code":"HBL_DRAFT_REPORT_FORMAT_36"';
const i = t.indexOf(key);
if (i < 0) {
  console.error('not found');
  process.exit(1);
}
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
const obj = JSON.parse(t.slice(start, end));
const page = obj.pages[0];
const lines = (page.lines || []).map((l) =>
  Array.isArray(l)
    ? { x1: l[0], y1: l[1], x2: l[2], y2: l[3], th: l[4] }
    : l,
);
const hs = lines
  .filter((l) => Math.abs(l.y1 - l.y2) < 0.5)
  .sort((a, b) => b.y1 - a.y1);
const vs = lines
  .filter((l) => Math.abs(l.x1 - l.x2) < 0.5)
  .sort((a, b) => a.x1 - b.x1 || b.y1 - a.y1);

console.log(
  JSON.stringify(
    {
      code: obj.code,
      pageCount: obj.pageCount,
      widthPt: obj.widthPt,
      heightPt: obj.heightPt,
      branding: obj.branding,
      fieldSlots: obj.fieldSlots,
      rectCount: (page.rects || []).length,
      lineCount: lines.length,
      textCount: (page.texts || []).length,
    },
    null,
    2,
  ),
);
console.log('--- H lines ---');
for (const l of hs) {
  console.log(
    `H y=${l.y1.toFixed(1)} x=${Math.min(l.x1, l.x2).toFixed(1)}-${Math.max(l.x1, l.x2).toFixed(1)} th=${l.th ?? ''}`,
  );
}
console.log('--- V lines ---');
for (const l of vs) {
  console.log(
    `V x=${l.x1.toFixed(1)} y=${Math.min(l.y1, l.y2).toFixed(1)}-${Math.max(l.y1, l.y2).toFixed(1)} th=${l.th ?? ''}`,
  );
}

const texts = page.texts || [];
const interesting = texts.filter((x) => {
  const s = Array.isArray(x) ? x[0] : x.str || '';
  return /Consignor|Consignee|Notify|B\/L|FRESA|Phone|Registered|Place of|Port of|MARKS|GROSS|MEASURE|Freight|Delivery|On board|Authorized|Printed|Weight and|Modes|Vessel|NET|Number of|Payable|INDIA PVT|MUMBAI|Shipper|NO\. OF|DESCRIPTION/i.test(
    s,
  );
});
console.log('--- texts ---');
for (const x of interesting) {
  console.log(JSON.stringify(x));
}
