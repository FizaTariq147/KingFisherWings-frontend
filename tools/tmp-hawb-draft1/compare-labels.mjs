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
      const x = +t[4].toFixed(1);
      const y = +t[5].toFixed(1);
      return { str: i.str, x, y, size: +Math.hypot(t[0], t[1]).toFixed(1) };
    });
  await doc.destroy();
  return items;
}

const pin = await texts('reports/references/files/hawb-draft-report-format-1.pdf');
const gen = await texts('tools/tmp-hawb-draft1/system-face-terms.pdf');

const labelRe =
  /Agent|Declared|Airport|Notify|Shipper|Consignee|Carrier|Accounting|Handling|Insurance|Currency|Nature|Signature|Executed|Copies|HAWB|Waybill|WAYBILL|Destination|Departure|Charge|Weight|Rate|Total|Prepaid|Collect|Reference|Optional|SCI|Also Notify|IATA|Account|Requested|Goods|Quantity|Volume|Other|Valuation|Tax|Due Agent|Due Carrier|Currency Conversion|CC Charges|Amount of Insurance|Shipping Information|For Carrier|at destination|Received|conditions|It is agreed|Signature of Shipper|Signature of Issuing|ORIGINAL/i;

const pinLabels = pin.filter((p) => labelRe.test(p.str) && p.size >= 4 && p.size <= 11);

console.log('--- MISSING pin labels (approx) ---');
for (const p of pinLabels.sort((a, b) => b.y - a.y || a.x - b.x)) {
  const hit = gen.find(
    (g) =>
      Math.abs(g.x - p.x) < 8 &&
      Math.abs(g.y - p.y) < 4 &&
      (g.str.includes(p.str.slice(0, 10)) ||
        p.str.includes(g.str.slice(0, 10)) ||
        g.str.replace(/\s+/g, '') === p.str.replace(/\s+/g, '')),
  );
  if (!hit) console.log('MISSING', p.y, p.x, p.size, JSON.stringify(p.str));
}

console.log('\n--- GEN apostrophe / Agent / Declared / Airport ---');
for (const g of gen
  .filter((g) => /Agent|Declared|Airport|Carrier|properly|Issuing|Notify|Consignee|Shipper|'/i.test(g.str))
  .sort((a, b) => b.y - a.y)) {
  console.log(g.y, g.x, g.size, JSON.stringify(g.str));
}

console.log('\n--- GEN near agent band y~628 ---');
for (const g of gen.filter((g) => g.y > 615 && g.y < 640).sort((a, b) => a.x - b.x)) {
  console.log(g.y, g.x, g.size, JSON.stringify(g.str));
}

console.log('\n--- PIN near agent band y~628 ---');
for (const g of pin.filter((g) => g.y > 615 && g.y < 640).sort((a, b) => a.x - b.x)) {
  console.log(g.y, g.x, g.size, JSON.stringify(g.str));
}

console.log('\n--- GEN declared / dest band y~500-540 ---');
for (const g of gen.filter((g) => g.y > 500 && g.y < 545).sort((a, b) => b.y - a.y || a.x - b.x)) {
  console.log(g.y, g.x, g.size, JSON.stringify(g.str));
}

console.log('\n--- PIN declared / dest band y~500-540 ---');
for (const g of pin.filter((g) => g.y > 500 && g.y < 545).sort((a, b) => b.y - a.y || a.x - b.x)) {
  console.log(g.y, g.x, g.size, JSON.stringify(g.str));
}
