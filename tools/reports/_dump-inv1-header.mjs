import fs from 'node:fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const s = fs.readFileSync(
  'src/features/reports/templates/official/brandingSlots.generated.ts',
  'utf8',
);
const needle = '"code":"INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA"';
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

async function dump(path, label) {
  if (!fs.existsSync(path)) {
    console.log(label, 'missing');
    return;
  }
  const doc = await getDocument({ data: new Uint8Array(fs.readFileSync(path)) }).promise;
  const page = await doc.getPage(1);
  const c = await page.getTextContent();
  console.log('\n====', label);
  for (const it of c.items) {
    if (!('str' in it) || !it.str.trim()) continue;
    const y = it.transform[5];
    const x = it.transform[4];
    if (y < 760) continue;
    console.log(
      JSON.stringify(it.str).padEnd(50),
      Math.round(x * 10) / 10,
      Math.round(y * 10) / 10,
    );
  }
  await doc.destroy();
}

await dump(
  'reports/references/files/invoice-report-format-1-tax-invoice-india.pdf',
  'PIN',
);
await dump('tools/tmp-invoice-f1/overlap.pdf', 'GEN');
