import fs from 'node:fs';
import path from 'node:path';

const OUT = path.resolve('reports/qa/fresa-multi-format/hbl-format135-1291');
const PIN = path.resolve('reports/references/files/fg_hbl_format135_rpm_ref_1291.pdf');
const CODE = 'HBL_DRAFT_REPORT_FORMAT_135';

function extractBraceObject(src, code) {
  const needle = `"code":"${code}"`;
  const i = src.indexOf(needle);
  if (i < 0) throw new Error(`code not found: ${code}`);
  const start = src.lastIndexOf('{', i);
  let depth = 0;
  for (let j = start; j < src.length; j += 1) {
    if (src[j] === '{') depth += 1;
    else if (src[j] === '}') {
      depth -= 1;
      if (depth === 0) return JSON.parse(src.slice(start, j + 1));
    }
  }
  throw new Error('unbalanced');
}

const faceSrc = fs.readFileSync('src/features/reports/templates/official/measuredFaces.generated.ts', 'utf8');
const slotsSrc = fs.readFileSync('src/features/reports/templates/official/brandingSlots.generated.ts', 'utf8');
const face = extractBraceObject(faceSrc.replace(/^[^[]+/, '').replace(/;?\s*$/, ''), CODE);
const slots = extractBraceObject(slotsSrc.replace(/^[^[]+/, '').replace(/;?\s*$/, ''), CODE);
fs.writeFileSync(path.join(OUT, '_face135.json'), JSON.stringify(face, null, 2));
fs.writeFileSync(path.join(OUT, '_slots135.json'), JSON.stringify(slots, null, 2));

const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
const data = new Uint8Array(fs.readFileSync(PIN));
const doc = await pdfjs.getDocument({ data }).promise;
const page = await doc.getPage(1);
const ops = await page.getOperatorList();
const content = await page.getTextContent();
const texts = content.items.map((it) => {
  const t = it.transform || [1, 0, 0, 1, 0, 0];
  return {
    str: it.str,
    x: +t[4].toFixed(1),
    y: +t[5].toFixed(1),
    w: +(it.width || 0).toFixed(1),
    size: Math.abs(t[3] || t[0] || 0),
  };
});
const { OPS } = pdfjs;
const imgs = [];
let cm = null;
for (let i = 0; i < ops.fnArray.length; i += 1) {
  const fn = ops.fnArray[i];
  const args = ops.argsArray[i];
  if (fn === OPS.transform) cm = args;
  if (fn === OPS.paintImageXObject || fn === OPS.paintInlineImageXObject) {
    imgs.push({
      name: args?.[0],
      x: cm ? +cm[4].toFixed(2) : null,
      y: cm ? +cm[5].toFixed(2) : null,
      w: cm ? +Math.abs(cm[0]).toFixed(2) : null,
      h: cm ? +Math.abs(cm[3]).toFixed(2) : null,
    });
  }
}
fs.writeFileSync(
  path.join(OUT, '_pin-geom-p1.json'),
  JSON.stringify({ imgs, lines: face.pages?.[0]?.lines || [], textsCount: texts.length }, null, 2),
);
fs.writeFileSync(path.join(OUT, '_pin-texts-p1.json'), JSON.stringify(texts, null, 2));
console.log('imgs', imgs, 'lines', (face.pages?.[0]?.lines || []).length);
for (const r of texts) {
  const s = String(r.str || '').trim();
  if (s) console.log(String(r.y).padStart(6), String(r.x).padStart(6), JSON.stringify(s).slice(0, 90));
}
await doc.destroy();
