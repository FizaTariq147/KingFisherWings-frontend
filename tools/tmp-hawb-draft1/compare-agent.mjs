import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { readFileSync } from 'fs';

async function texts(path) {
  const doc = await getDocument({ data: new Uint8Array(readFileSync(path)) }).promise;
  const page = await doc.getPage(1);
  const tc = await page.getTextContent();
  const items = tc.items
    .filter((i) => 'str' in i && i.str.trim())
    .map((i) => {
      const t = i.transform;
      return {
        str: i.str,
        x: +t[4].toFixed(1),
        y: +t[5].toFixed(1),
        size: +Math.hypot(t[0], t[1]).toFixed(1),
      };
    });
  await doc.destroy();
  return items;
}

const pin = await texts('reports/references/files/hawb-draft-report-format-1.pdf');
const gen = await texts('tools/tmp-hawb-draft1/system-face-terms.pdf');

for (const [name, items] of [
  ['PIN', pin],
  ['GEN', gen],
]) {
  console.log(`\n=== ${name} y 600-700 ===`);
  for (const g of items.filter((g) => g.y >= 600 && g.y <= 700).sort((a, b) => b.y - a.y || a.x - b.x)) {
    console.log(g.y, g.x, g.size, JSON.stringify(g.str));
  }
  console.log(`\n=== ${name} Issuing/Agent/IATA ===`);
  for (const g of items.filter((g) => /Issuing|Agent|IATA|Account No|AGENT/i.test(g.str))) {
    console.log(g.y, g.x, g.size, JSON.stringify(g.str));
  }
  console.log(`\n=== ${name} Airport of Dest ===`);
  for (const g of items.filter((g) => /Airport of Dest|Destination/i.test(g.str))) {
    console.log(g.y, g.x, g.size, JSON.stringify(g.str));
  }
}
