import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);

async function pdfText(path) {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const data = new Uint8Array(fs.readFileSync(path));
  const doc = await pdfjs.getDocument({ data }).promise;
  const page = await doc.getPage(1);
  const tc = await page.getTextContent();
  const lines = tc.items.map((it) => ({
    str: it.str,
    x: Math.round(it.transform[4] * 10) / 10,
    y: Math.round(it.transform[5] * 10) / 10,
  }));
  await doc.destroy();
  return lines;
}

const pin = await pdfText('reports/references/files/fg_hbl_format20_rpm_ref_613.pdf');
const gen = await pdfText('tools/tmp-hbl-queue/FG_HBL_FORMAT_20.pdf');

const pinStr = pin.map((p) => p.str).join(' | ');
const genStr = gen.map((p) => p.str).join(' | ');

const checks = [
  'FRESA DEMO',
  'Zoyan',
  'B/EXP/19/0254',
  'Printed By',
  'Printed Date',
  'Powered by',
  'fresatechnologies',
  'fresademo',
  'BOOKING NO',
  'Destination Agent',
  'PLMAAJEA00081',
  'Place of Issue',
];
console.log('=== presence ===');
for (const c of checks) {
  const re = new RegExp(c, 'i');
  console.log(
    `${c.padEnd(20)} pin=${re.test(pinStr) ? 'Y' : 'n'} gen=${re.test(genStr) ? 'Y' : 'n'}`,
  );
}

console.log('\n=== gen items near footer y<40 ===');
for (const it of gen.filter((g) => g.y < 40)) {
  console.log(`  ${it.y} ${it.x} ${it.str}`);
}
console.log('\n=== pin items near footer y<40 ===');
for (const it of pin.filter((g) => g.y < 40)) {
  console.log(`  ${it.y} ${it.x} ${it.str}`);
}

console.log('\n=== gen Destination Agent band y 560-620 ===');
for (const it of gen.filter((g) => g.y >= 560 && g.y <= 620 && g.x >= 290)) {
  console.log(`  ${it.y} ${it.x} ${it.str}`);
}
console.log('\n=== pin Destination Agent band y 560-620 ===');
for (const it of pin.filter((g) => g.y >= 560 && g.y <= 620 && g.x >= 290)) {
  console.log(`  ${it.y} ${it.x} ${it.str}`);
}

console.log('\n=== gen booking band y 730-770 x>=290 ===');
for (const it of gen.filter((g) => g.y >= 730 && g.y <= 770 && g.x >= 290)) {
  console.log(`  ${it.y} ${it.x} ${it.str}`);
}
