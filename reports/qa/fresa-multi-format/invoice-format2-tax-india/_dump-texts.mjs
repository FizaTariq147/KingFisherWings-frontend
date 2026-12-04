import fs from 'node:fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

async function dump(p, out) {
  const buf = fs.readFileSync(p);
  const doc = await getDocument({ data: new Uint8Array(buf) }).promise;
  const page = await doc.getPage(1);
  const content = await page.getTextContent();
  const items = content.items
    .filter((i) => i.str && String(i.str).trim())
    .map((i) => ({
      str: String(i.str),
      x: +Number(i.transform[4]).toFixed(1),
      y: +Number(i.transform[5]).toFixed(1),
      s: +Math.abs(Number(i.transform[0] || i.transform[3] || 0)).toFixed(1),
    }));
  fs.writeFileSync(out, JSON.stringify(items, null, 2));
  const text = items.map((i) => i.str).join(' | ');
  console.log('FILE', p);
  console.log('rotate', page.rotate, 'n', items.length);
  for (const c of [
    'TAX INVOICE',
    'Zoyan',
    'FRESA DEMO',
    'YOUR COMPANY',
    'Beneficiary',
    'Powered By',
    'Created By',
    'Printed By',
    'Amount / Qty',
    'Ex.Rate',
    'FCY Amount',
    'SGST %',
    'Volume',
    'HDFC',
    'AL NASER',
    'WEB :',
    'www.',
  ]) {
    console.log(text.includes(c) ? 'Y' : 'N', c);
  }
  console.log('--- hits ---');
  for (const i of items.filter((t) =>
    /Zoyan|FRESA DEMO|YOUR COMPANY|Beneficiary|Powered|Created By|WEB|www\.|Volume|Amount \/ Qty|Ex\.Rate|Shipper|Consignee/i.test(
      t.str,
    ),
  )) {
    console.log(JSON.stringify(i));
  }
  await doc.destroy();
}

await dump(
  'tools/tmp-f2-out/format2.pdf',
  'reports/qa/fresa-multi-format/invoice-format2-tax-india/_gen-texts.json',
);
await dump(
  'reports/qa/fresa-multi-format/invoice-format2-tax-india/invoice-report-format-2-tax-invoice-india.pdf',
  'reports/qa/fresa-multi-format/invoice-format2-tax-india/_pin-texts.json',
);
