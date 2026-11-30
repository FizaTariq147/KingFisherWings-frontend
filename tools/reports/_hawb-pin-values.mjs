import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { readFileSync } from 'node:fs';

const data = new Uint8Array(
  readFileSync('reports/references/files/hawb-draft-report-format.pdf'),
);
const doc = await getDocument({ data }).promise;
const page = await doc.getPage(1);
const c = await page.getTextContent();
for (const it of c.items) {
  if (!('str' in it) || !it.str.trim()) continue;
  const t = it.str;
  if (
    /^(PP|DXB|EK9876|0\.00|S|K|INR|N\.V\.D\.?|AS PER INV|NIL|RAM|CTN|100|1,?250)/i.test(
      t.trim(),
    ) ||
    /DUBAI|CHENNAI|EK9876|PAPER|FREIGHT|MAA|176|SHANMUGAM|Executed/i.test(t)
  ) {
    console.log(
      JSON.stringify(t).padEnd(48),
      Math.round(it.transform[4] * 10) / 10,
      Math.round(it.transform[5] * 10) / 10,
    );
  }
}
await doc.destroy();
