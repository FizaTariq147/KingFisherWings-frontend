import fs from 'node:fs';

const face = JSON.parse(
  fs.readFileSync(
    'tools/tmp-hbl-queue/HBL_DRAFT_REPORT_FORMAT_25.face.json',
    'utf8',
  ),
);
const lines = face.pages[0].lines || [];
const horiz = [];
const vert = [];
for (const L of lines) {
  const [x1, y1, x2, y2, r, g, b, th] = L;
  const entry = { x1, y1, x2, y2, th, r, g, b };
  if (Math.abs(y1 - y2) < 0.2) horiz.push(entry);
  else if (Math.abs(x1 - x2) < 0.2) vert.push(entry);
  else console.log('diag', entry);
}
horiz.sort((a, b) => b.y1 - a.y1 || a.x1 - b.x1);
vert.sort((a, b) => a.x1 - b.x1 || b.y1 - a.y1);
console.log('=== HORIZ ===');
for (const h of horiz) {
  console.log(
    `H y=${h.y1.toFixed(1)} x=${h.x1.toFixed(1)}->${h.x2.toFixed(1)} th=${h.th} len=${(h.x2 - h.x1).toFixed(1)}`,
  );
}
console.log('=== VERT ===');
for (const v of vert) {
  console.log(
    `V x=${v.x1.toFixed(1)} y=${v.y1.toFixed(1)}->${v.y2.toFixed(1)} th=${v.th} len=${Math.abs(v.y2 - v.y1).toFixed(1)}`,
  );
}

const texts = face.pages[0].texts || face.pages[0].spans || [];
console.log('\ntext0', JSON.stringify(texts[0]));
console.log('text1', JSON.stringify(texts[1]));

function textStr(t) {
  if (typeof t === 'string') return t;
  if (Array.isArray(t)) return String(t[4] ?? t[0] ?? '');
  return String(t?.text ?? '');
}
function textXY(t) {
  if (Array.isArray(t)) return { x: t[0], y: t[1], size: t[2] };
  return { x: t.x, y: t.y, size: t.size };
}

const interesting = texts.filter((t) =>
  /BOOKING|BILL OF LADING|PLACE AND DATE|FREIGHT PAYABLE|ORIGINAL|DELIVERY AGENT|SHIPPER|EXPORT|FORWARDING|DRAFT|Issued|King|FRESA|TOTAL No|PREPAID|COLLECT|PARTICULARS/i.test(
    textStr(t),
  ),
);
console.log('\n=== KEY TEXTS ===');
for (const t of interesting) {
  const xy = textXY(t);
  console.log(
    `${xy.x?.toFixed?.(1) ?? xy.x},${xy.y?.toFixed?.(1) ?? xy.y} s=${xy.size} "${textStr(t)}"`,
  );
}
