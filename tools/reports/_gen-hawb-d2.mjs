/**
 * Generate HAWB Draft-2 catalogue PDF and dump landmark texts.
 * Run: npx tsx tools/reports/_gen-hawb-d2.mjs
 * (or via vitest helper)
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

// Dynamic import of app module through vitest is preferred; this script
// expects a pre-built PDF at tools/tmp-hawb-draft2/system.pdf from the test.
const PATH = 'tools/tmp-hawb-draft2/system.pdf';
const PIN = 'reports/references/files/hawb-draft-report-format-2.pdf';

async function dump(path, label) {
  const doc = await getDocument({ data: new Uint8Array(readFileSync(path)) }).promise;
  const page = await doc.getPage(1);
  const c = await page.getTextContent();
  const items = c.items
    .filter((i) => 'str' in i && i.str.trim())
    .map((i) => ({
      t: i.str,
      x: Math.round(i.transform[4] * 10) / 10,
      y: Math.round(i.transform[5] * 10) / 10,
    }));
  console.log('\n====', label, items.length);
  const re =
    /Air Waybill|HAWB NO|MAA|176|EK9|PP|CHENNAI|DUBAI|0\.00|PAPER|CTN|Zoyan|GLOBAL|FRESA|BABU|FREIGHT|N\.C\.V|N\.V\.D|DXB|MASTER|Issued|Accounting|DIMS|Agent|RAM|18-FEB|20-FEB/i;
  for (const it of items.filter((i) => re.test(i.t))) {
    console.log(JSON.stringify(it.t).padEnd(52), '@', it.x, it.y);
  }
  // Count images on page
  const ops = await page.getOperatorList();
  const imgOps = ops.fnArray.filter((fn) => fn === 85 || fn === 82); // paintImageXObject variants vary
  console.log('ops', ops.fnArray.length);
  await doc.destroy();
}

await dump(PIN, 'PIN');
try {
  await dump(PATH, 'GEN');
} catch (e) {
  console.log('GEN missing — run Draft-2 catalogue test first');
}
