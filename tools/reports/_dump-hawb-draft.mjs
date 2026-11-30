import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';

// Generate via vitest-compiled path is heavy; compare pin to latest system if present.
const PIN = 'reports/references/files/hawb-draft-report-format.pdf';
const GEN =
  process.argv[2] ||
  'tools/tmp-hawb-draft/system.pdf';

async function dump(path, label) {
  if (!existsSync(path)) {
    console.log(label, 'missing', path);
    return [];
  }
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
    /HOUSE AIR|Issued|Accounting|PP|CHGS|CHENNAI|DUBAI|EK9876|EMIRATES|0\.00|^S$|PAPER|CTN|TOTAL|Zoyan|GLOBAL|BABU|GULF|AL NASER|RAM|18-FEB|19-FEB|20-FEB|N\.V\.D|AS PER|NIL|INR|DXB|MAA|176|FREIGHT|executed|Weight Charge|IATA/i;
  for (const it of items.filter((i) => re.test(i.t))) {
    console.log(JSON.stringify(it.t).padEnd(52), '@', it.x, it.y);
  }
  await doc.destroy();
  return items;
}

await dump(PIN, 'PIN');
await dump(GEN, 'GEN');
