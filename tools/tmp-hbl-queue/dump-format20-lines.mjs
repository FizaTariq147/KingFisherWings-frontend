import fs from 'node:fs';

const face = JSON.parse(
  fs.readFileSync('tools/tmp-hbl-queue/FG_HBL_FORMAT_20.face.json', 'utf8'),
);
const lines = face.pages[0].lines;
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
    `H y=${h.y1} x=${h.x1}->${h.x2} th=${h.th} len=${(h.x2 - h.x1).toFixed(1)}`,
  );
}
console.log('=== VERT ===');
for (const v of vert) {
  console.log(
    `V x=${v.x1} y=${v.y1}->${v.y2} th=${v.th} len=${Math.abs(v.y2 - v.y1).toFixed(1)}`,
  );
}

const slots = JSON.parse(
  fs.readFileSync('tools/tmp-hbl-queue/FG_HBL_FORMAT_20.slots.json', 'utf8'),
);
console.log('\n=== SLOTS FULL ===');
console.log(JSON.stringify(slots, null, 2));

// Label texts near issue/date/signature
const texts = face.pages[0].texts;
const interesting = texts.filter((t) =>
  /place of issue|date of issue|signed|booking|bill of lading|destination agent|shipper|freight|type of service|printed/i.test(
    t[4] || t.text || '',
  ),
);
console.log('\n=== KEY TEXTS ===');
for (const t of texts) {
  // format unknown — dump sample
}
console.log('text0', JSON.stringify(texts[0]));
console.log('text1', JSON.stringify(texts[1]));
const labels = texts.filter((t) => {
  const s = typeof t === 'string' ? t : Array.isArray(t) ? t[4] || t[0] : t.text;
  return /Place of Issue|Date of Issue|Signed|BOOKING|Bill of Lading|Destination Agent|Type of Service|Freight Terms|Shipped on Board|Printed/i.test(
    String(s),
  );
});
console.log('labels', JSON.stringify(labels, null, 2));
