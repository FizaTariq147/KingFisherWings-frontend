import fs from 'node:fs';

const face = JSON.parse(
  fs.readFileSync(
    'tools/tmp-hbl-queue/HBL_DRAFT_REPORT_FORMAT_25.face.json',
    'utf8',
  ),
);
const texts = face.pages[0].texts || [];
console.log('=== ALL TEXTS x>=290 y 520-760 ===');
for (const t of texts
  .filter((t) => t[1] >= 290 && t[2] >= 520 && t[2] <= 760)
  .sort((a, b) => b[2] - a[2] || a[1] - b[1])) {
  console.log(
    `${Number(t[1]).toFixed(1)},${Number(t[2]).toFixed(1)} s=${t[3]} "${t[0]}"`,
  );
}

console.log('\n=== DRAFT watermark ===');
for (const t of texts.filter((t) => /DRAFT/i.test(String(t[0])))) {
  console.log(JSON.stringify(t));
}

// Check missing outer Vs by inferring from H endpoints
const lines = face.pages[0].lines || [];
const xs = new Set();
for (const L of lines) {
  xs.add(L[0]);
  xs.add(L[2]);
}
console.log('\nunique x endpoints', [...xs].sort((a, b) => a - b));
