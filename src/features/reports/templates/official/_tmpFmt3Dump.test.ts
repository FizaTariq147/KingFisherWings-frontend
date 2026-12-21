import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/invoice-format3-user-preview',
);

async function dump(file: string, outName: string) {
  const bytes = new Uint8Array(readFileSync(file));
  const doc = await getDocument({ data: bytes, useSystemFonts: true }).promise;
  const page = await doc.getPage(1);
  const vp = page.getViewport({ scale: 1 });
  const content = await page.getTextContent();
  const items = content.items
    .filter((i): i is { str: string; transform: number[]; width: number; height: number } => 'str' in i)
    .map((i) => ({
      str: String(i.str),
      x: Number(i.transform[4] || 0).toFixed(1),
      y: Number(i.transform[5] || 0).toFixed(1),
      w: Number(i.width || 0).toFixed(1),
    }))
    .filter((i) => Number(i.y) > 390 && Number(i.y) < 560);
  writeFileSync(
    path.join(OUT, outName),
    `page ${vp.width}x${vp.height}\n` +
      items.map((i) => `${i.y}\t${i.x}\t${i.w}\t${i.str}`).join('\n'),
  );
  await doc.destroy();
}

describe('tmp dump format 3', () => {
  it('dumps pin and gen charge band', { timeout: 30_000 }, async () => {
    await dump(
      path.join(OUT, '..', 'invoice-format3-summary', 'invoice-report-format-3-summary-invoice.pdf'),
      'pin-xy.txt',
    );
    await dump(path.join(OUT, 'GENERATED.pdf'), 'gen-xy.txt');
  });
});
