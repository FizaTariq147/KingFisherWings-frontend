import { readFileSync } from 'fs';

const s = readFileSync(
  'src/features/reports/templates/official/measuredFaces.generated.ts',
  'utf8',
);
const needle = '"code":"FCL_QUOTATION_REPORT_FORMAT"';
const idx = s.indexOf(needle);
let start = idx;
while (start > 0 && s[start] !== '{') start -= 1;
let d = 0;
let end = start;
for (let i = start; i < s.length; i++) {
  if (s[i] === '{') d += 1;
  else if (s[i] === '}') {
    d -= 1;
    if (d === 0) {
      end = i + 1;
      break;
    }
  }
}
const obj = JSON.parse(s.slice(start, end));
const page = obj.pages[0];
const demoish =
  /4G|AL NASER|QMAAS|CHENNAI|JEBEL|FREIGHT|TERMINAL|SEAL|BILL OF|TRANSPOR|Rupee|GST|USD|INR|PREPAID|WEEKLY|20"|DV|CONTAINER|fresa|ram@|demo\.|http/i;
for (const t of page.texts) {
  const text = String(t[0] || '').trim();
  if (!text || /[<>]/.test(text) || demoish.test(text)) continue;
  console.log(JSON.stringify({ text, x: t[1], y: t[2], size: t[3] }));
}
