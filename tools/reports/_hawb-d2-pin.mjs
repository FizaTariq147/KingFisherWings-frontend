import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { readFileSync } from 'node:fs';

const data = new Uint8Array(
  readFileSync('reports/references/files/hawb-draft-report-format-2.pdf'),
);
const doc = await getDocument({ data }).promise;
const page = await doc.getPage(1);
const c = await page.getTextContent();
console.log('PIN count', c.items.filter((i) => 'str' in i && i.str.trim()).length);
for (const it of c.items) {
  if (!('str' in it) || !it.str.trim()) continue;
  const t = it.str;
  if (
    /Air Waybill|HAWB NO|Non Neg|Issued|FRESA|BABU|AL NASER|GLOBAL|EK9|PP|CHENNAI|DUBAI|0\.00|PAPER|CTN|RAM|MAA|176|FREIGHT|N\.C\.V|N\.V\.D|DXB|Agent|Shipper|Accounting|Master/i.test(
      t,
    )
  ) {
    console.log(
      JSON.stringify(t).padEnd(52),
      Math.round(it.transform[4] * 10) / 10,
      Math.round(it.transform[5] * 10) / 10,
    );
  }
}
await doc.destroy();
