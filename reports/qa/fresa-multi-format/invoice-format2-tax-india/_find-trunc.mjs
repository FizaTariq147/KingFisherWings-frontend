import fs from 'node:fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const pin = JSON.parse(
  fs.readFileSync(
    'reports/qa/fresa-multi-format/invoice-format2-tax-india/_pin-texts.json',
    'utf8',
  ),
);

async function loadGen() {
  const buf = fs.readFileSync(
    'reports/qa/fresa-multi-format/invoice-format2-tax-india/GENERATED.pdf',
  );
  const doc = await getDocument({ data: new Uint8Array(buf) }).promise;
  const page = await doc.getPage(1);
  const content = await page.getTextContent();
  const items = content.items
    .filter((i) => i.str && String(i.str).trim())
    .map((i) => ({
      str: String(i.str),
      x: +Number(i.transform[4]).toFixed(1),
      y: +Number(i.transform[5]).toFixed(1),
    }));
  await doc.destroy();
  return items;
}

const gen = await loadGen();
console.log('--- GEN_SHORT vs PIN ---');
for (const p of pin) {
  if (p.str.length < 30) continue;
  const g = gen.find((x) => Math.abs(x.x - p.x) < 0.6 && Math.abs(x.y - p.y) < 0.6);
  if (g && g.str.length + 2 < p.str.length) {
    console.log({
      x: p.x,
      y: p.y,
      pinLen: p.str.length,
      genLen: g.str.length,
      pin: p.str,
      gen: g.str,
    });
  }
}

console.log('--- GEN terms/payment/rupee ---');
for (const g of gen.filter((t) =>
  /Payment|discrepancy|Rupee|Remarks|official|accepted|rece/i.test(t.str),
)) {
  console.log(JSON.stringify(g));
}

console.log('--- PIN terms/payment/rupee ---');
for (const g of pin.filter((t) =>
  /Payment|discrepancy|Rupee|Remarks|official|accepted|rece/i.test(t.str),
)) {
  console.log(JSON.stringify(g));
}

// Face measured truncations for format 2
const faceSrc = fs.readFileSync(
  'src/features/reports/templates/official/measuredFaces.generated.ts',
  'utf8',
);
const start = faceSrc.indexOf('INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA');
const end = faceSrc.indexOf('"code":"INVOICE_REPORT_FORMAT_20', start);
const body = faceSrc.slice(start, end > 0 ? end : start + 90000);
const faceTexts = [...body.matchAll(/\["([^"]{50,})",([0-9.]+),([0-9.]+),/g)].map((m) => ({
  str: m[1],
  x: Number(m[2]),
  y: Number(m[3]),
}));
console.log('--- FACE vs PIN long ---');
for (const t of faceTexts) {
  const pinHit = pin.find(
    (p) =>
      (p.str.startsWith(t.str.slice(0, 35)) || t.str.startsWith(p.str.slice(0, 35))) &&
      Math.abs(p.x - t.x) < 1 &&
      Math.abs(p.y - t.y) < 1,
  );
  if (pinHit && pinHit.str.length > t.str.length + 1) {
    console.log({
      faceLen: t.str.length,
      pinLen: pinHit.str.length,
      face: t.str,
      pin: pinHit.str,
    });
  }
}
