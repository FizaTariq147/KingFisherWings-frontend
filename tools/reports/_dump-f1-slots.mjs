import fs from 'node:fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const s = fs.readFileSync(
  'src/features/reports/templates/official/brandingSlots.generated.ts',
  'utf8',
);
const needle = '"code":"FG_HBL_FORMAT_1"';
const i = s.indexOf(needle);
const start = s.lastIndexOf('{', i);
let depth = 0;
for (let j = start; j < s.length; j++) {
  if (s[j] === '{') depth++;
  if (s[j] === '}') {
    depth--;
    if (depth === 0) {
      console.log('SLOTS', s.slice(start, j + 1));
      break;
    }
  }
}

async function dump(label, path) {
  if (!fs.existsSync(path)) {
    console.log(label, 'missing');
    return;
  }
  const data = new Uint8Array(fs.readFileSync(path));
  const doc = await getDocument({ data }).promise;
  const page = await doc.getPage(1);
  const c = await page.getTextContent();
  console.log('\n====', label);
  const re =
    /HOUSE AIR|Issued by|Zoyan|King Fisher|CHENNAI FREIGHT|SHANMUGAM|Company|Issuing Carrier|MBL|Non Negotiable|4G LOGISTICS|FREIGHT PREPAID/i;
  for (const it of c.items) {
    if (!('str' in it) || !re.test(it.str)) continue;
    const x = Math.round(it.transform[4] * 10) / 10;
    const y = Math.round(it.transform[5] * 10) / 10;
    console.log(JSON.stringify(it.str).padEnd(50), '@', x, y);
  }
  await doc.destroy();
}

await dump('PIN', 'reports/qa/fresa-multi-format/_refs/fg_hbl_format1_rpm_ref_388.pdf');
await dump('GEN', 'tools/tmp-hbl-f1/system.pdf');
