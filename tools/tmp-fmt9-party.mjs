import fs from 'node:fs';

function extractObject(source, needle) {
  const i = source.indexOf(needle);
  if (i < 0) throw new Error(`missing ${needle}`);
  const start = source.lastIndexOf('{', i);
  let depth = 0;
  for (let j = start; j < source.length; j++) {
    if (source[j] === '{') depth++;
    else if (source[j] === '}') {
      depth--;
      if (depth === 0) return JSON.parse(source.slice(start, j + 1));
    }
  }
  throw new Error('unbalanced');
}

const face = extractObject(
  fs.readFileSync(
    'src/features/reports/templates/official/measuredFaces.generated.ts',
    'utf8',
  ),
  '"code":"INVOICE_REPORT_FORMAT_9_STANDARD_INVOICE_USA"',
);
const texts = face.pages[0].texts;
const band = texts
  .filter((t) => t[2] >= 490 && t[2] <= 580)
  .sort((a, b) => b[2] - a[2] || a[1] - b[1]);
console.log('PARTY FACE TEXTS');
for (const t of band) {
  console.log(JSON.stringify(t[0]).padEnd(52), t[1], t[2]);
}

// Simulate sample selection for 22.Shipper/Bill To
const labelWord = String.raw`\d+\.?\s*Shipper/Bill\s*To`;
const labelRe = new RegExp(`^${labelWord}`, 'i');
const label = texts.find((run) => labelRe.test(String(run[0] || '')));
console.log('\nLABEL', label);
const lx = label[1];
const ly = label[2];
const labelText = String(label[0]);
const belowPad = 52;
function near(tx, ty) {
  if (tx > lx + 8 && tx < lx + 170 && Math.abs(ty - ly) <= 3) return 'sameRow';
  if (tx > lx + 8 && tx < lx + 170 && ty < ly - 2 && ty > ly - belowPad)
    return 'below';
  return false;
}
const samples = texts
  .filter((run) => {
    const raw = String(run[0] || '').trim();
    if (!raw || labelRe.test(raw) || /^[:.\-–—]$/.test(raw)) return false;
    return near(run[1] || 0, run[2] || 0);
  })
  .sort(
    (a, b) =>
      (b[2] || 0) - (a[2] || 0) ||
      String(b[0] || '').trim().length - String(a[0] || '').trim().length ||
      (a[1] || 0) - (b[1] || 0),
  );
console.log('\nSAMPLES');
for (const s of samples) {
  console.log(JSON.stringify(s[0]), s[1], s[2], near(s[1], s[2]));
}
console.log('PICKED', samples[0]);

// Payable
const payRe = /^\d+\.?\s*Payable\s*to/i;
const payLabel = texts.find((run) => payRe.test(String(run[0] || '')));
console.log('\nPAY LABEL', payLabel);
const plx = payLabel[1];
const ply = payLabel[2];
const paySamples = texts
  .filter((run) => {
    const raw = String(run[0] || '').trim();
    if (!raw || payRe.test(raw) || /^[:.\-–—]$/.test(raw)) return false;
    const tx = run[1] || 0;
    const ty = run[2] || 0;
    if (tx > plx + 8 && tx < plx + 170 && Math.abs(ty - ply) <= 3) return true;
    if (tx > plx + 8 && tx < plx + 170 && ty < ply - 2 && ty > ply - 10)
      return true;
    return false;
  })
  .sort((a, b) => (b[2] || 0) - (a[2] || 0));
console.log('PAY SAMPLES');
for (const s of paySamples) console.log(JSON.stringify(s[0]), s[1], s[2]);
