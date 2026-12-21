import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/invoice-format3-user-preview',
);

async function dump(file: string, outName: string, yMin: number, yMax: number) {
  const bytes = new Uint8Array(readFileSync(path.join(OUT, file)));
  const doc = await getDocument({ data: bytes, useSystemFonts: true }).promise;
  const page = await doc.getPage(1);
  const content = await page.getTextContent();
  const items = content.items
    .filter((i): i is { str: string; transform: number[]; width?: number } => 'str' in i)
    .map((i) => ({
      y: Number(i.transform[5] || 0),
      x: Number(i.transform[4] || 0),
      str: String(i.str),
    }))
    .filter((i) => i.y > yMin && i.y < yMax && i.str.trim())
    .sort((a, b) => b.y - a.y || a.x - b.x);
  writeFileSync(
    path.join(OUT, outName),
    items.map((i) => `${i.y.toFixed(1)}\t${i.x.toFixed(1)}\t${i.str}`).join('\n'),
  );
  await doc.destroy();
}

describe('tmp fix2 dump', () => {
  it('dumps format 3 and 11 bands', { timeout: 30_000 }, async () => {
    await dump('LIVE-LIKE-INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE.pdf', 'fix2-f3-xy.txt', 400, 540);
    await dump('LIVE-LIKE-INVOICE_REPORT_FORMAT_11_STANDARD_INVOICE_LAND.pdf', 'fix2-f11-xy.txt', 400, 530);
  });
});
