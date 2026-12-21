import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/invoice-format3-user-preview',
);

describe('tmp dump f11 all', () => {
  it('dumps format 11 text', { timeout: 30_000 }, async () => {
    const bytes = new Uint8Array(
      readFileSync(path.join(OUT, 'INVOICE_REPORT_FORMAT_11_STANDARD_INVOICE_LAND.pdf')),
    );
    const doc = await getDocument({ data: bytes, useSystemFonts: true }).promise;
    const page = await doc.getPage(1);
    const content = await page.getTextContent();
    const items = content.items
      .filter((i): i is { str: string; transform: number[] } => 'str' in i)
      .map((i) => `${Number(i.transform[5] || 0).toFixed(1)}\t${Number(i.transform[4] || 0).toFixed(1)}\t${i.str}`);
    writeFileSync(path.join(OUT, 'f11-all.txt'), items.join('\n'));
    await doc.destroy();
  });
});
