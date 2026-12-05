import { readFileSync } from 'fs';

const face = readFileSync(
  'src/features/reports/templates/official/measuredFaces.generated.ts',
  'utf8',
);
const needle = '"code":"AIR_QUOTATION_REPORT_FORMAT"';
const fi = face.indexOf(needle);
let start = fi;
while (start > 0 && face[start] !== '{') start -= 1;
let d = 0;
let end = start;
for (let j = start; j < face.length; j++) {
  if (face[j] === '{') d += 1;
  else if (face[j] === '}') {
    d -= 1;
    if (d === 0) {
      end = j + 1;
      break;
    }
  }
}
const obj = JSON.parse(face.slice(start, end));
const page = obj.pages[0];
console.log(
  'title band candidates',
  page.rects.filter((r) => r[1] > 730 && r[1] < 780 && r[2] > 200),
);
// static-ish labels (not split numbers)
const keepers = [];
for (const t of page.texts) {
  const text = String(t[0] || '').trim();
  if (!text || text.length < 3) continue;
  if (/^\d|QMAA|4G|FRESA|DEMO|CHENNAI|DUBAI|PAPER|USD|INR|GST|PREPAID|DAILY|PACKAGES|KGS|Rupee|fresa|ram@|www\.|Asia\/|Feb|18-|31-|73\.|250|Kolkata|Technolog|TABLE|Air Quotation -/i.test(text))
    continue;
  if (/^(AIR|QUO|TA|TION|WEB|PVT|INDIA|amil|Nadu|Chennai|Powered|User|Thanks|Sales|Dear|While)$/i.test(text))
    continue;
  keepers.push({ text, x: t[1], y: t[2], size: t[3] });
}
console.log('keeper candidates', keepers.length);
for (const k of keepers.slice(0, 80)) console.log(JSON.stringify(k));
