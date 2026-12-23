import fs from 'node:fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

async function dump(code, pred) {
  const data = new Uint8Array(
    fs.readFileSync(
      `reports/qa/fresa-multi-format/invoice-formats-1-8-audit/LIVE-${code}.pdf`,
    ),
  );
  const doc = await getDocument({ data }).promise;
  const page = await doc.getPage(1);
  const content = await page.getTextContent();
  console.log('---', code);
  for (const item of content.items) {
    const s = String(item.str || '').trim();
    if (!s) continue;
    const x = item.transform[4];
    const y = item.transform[5];
    if (pred(s, x, y)) console.log(JSON.stringify(s), x.toFixed(1), y.toFixed(1));
  }
}

await dump('INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA', (s, x, y) =>
  /12,000|Printed|User|Tax|Amount/.test(s) && (y < 400 || y < 50),
);
await dump('INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA', (s, x, y) =>
  /12,000|Tax|Amount/.test(s),
);
await dump('INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA', (s, x, y) =>
  /12,000|Printed|User|Tax/.test(s) && (y < 420 || y < 40),
);
await dump('INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE', (s, x, y) =>
  /12,000|Sub Total|Tax/.test(s) && y < 500,
);
await dump('INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC', (s, x, y) =>
  /Weight|ETD|200|24-NOV|0\.66/.test(s),
);
