import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { readFileSync, readdirSync } from 'fs';

const dir = 'reports/references/files';
const names = readdirSync(dir).filter((n) =>
  /invoice-report-format-[23458]|summary-invoice|standard-tax-invoice|standard-invoice-arabic|simple-invoice/i.test(n),
);
console.log('files', names);

async function dump(file, pred) {
  const doc = await getDocument({ data: new Uint8Array(readFileSync(file)) }).promise;
  const page = await doc.getPage(1);
  const content = await page.getTextContent();
  console.log('\n==', file, 'rotate', page.rotate);
  for (const i of content.items) {
    if (!i.str || !i.str.trim()) continue;
    const s = i.str.trim();
    if (pred(s)) console.log(+i.transform[5].toFixed(1), +i.transform[4].toFixed(1), JSON.stringify(s));
  }
  await doc.destroy();
}

const pins = [
  ['reports/references/files/invoice-report-format-2-tax-invoice-india.pdf', (s) => /Rupee|Only|Container|Terms|Bank|A\/c|Qty|Charges/i.test(s)],
  ['reports/references/files/invoice-report-format-3-summary-invoice.pdf', (s) => /Dirham|Only|Container|Description|Pcs|Weight|Remarks|Terms|ELECTRONIC/i.test(s)],
  ['reports/references/files/invoice-report-format-4-standard-tax-invoice.pdf', (s) => /Vsl|Terms|ELECTRONIC|Charge|Qty|Ocean|Total/i.test(s)],
  ['reports/references/files/invoice-report-format-5-tax-invoice-india.pdf', (s) => /Reference|IGM|INCO|Remarks|Charges|Terms|Bank|Beneficiary|1X20/i.test(s)],
  ['reports/references/files/invoice-report-format-8-standard-invoice-arabic-1.pdf', (s) => /Dirham|Only|Container|Terms|ELECTRONIC|Charge|Master|House|Total in|AED/i.test(s)],
];
for (const [file, pred] of pins) {
  try {
    await dump(file, pred);
  } catch (err) {
    console.log('fail', file, err.message);
  }
}
