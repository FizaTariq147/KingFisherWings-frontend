import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const OUT = path.resolve(
  process.cwd(),
  'reports/qa/fresa-multi-format/invoice-format3-user-preview',
);

describe('tmp live dump', () => {
  it('dumps live browser charge/cargo xy', { timeout: 30_000 }, async () => {
    const bytes = new Uint8Array(readFileSync(path.join(OUT, 'LIVE-browser.pdf')));
    const doc = await getDocument({ data: bytes, useSystemFonts: true }).promise;
    const page = await doc.getPage(1);
    const content = await page.getTextContent();
    const items = content.items
      .filter((i): i is { str: string; transform: number[]; width?: number } => 'str' in i)
      .map((i) => ({
        y: Number(i.transform[5] || 0),
        x: Number(i.transform[4] || 0),
        w: Number(i.width || 0),
        str: String(i.str),
      }))
      .filter((i) => i.y > 390 && i.y < 700 && i.str.trim())
      .sort((a, b) => b.y - a.y || a.x - b.x);
    writeFileSync(
      path.join(OUT, 'LIVE-xy.txt'),
      items.map((i) => `${i.y.toFixed(1)}\t${i.x.toFixed(1)}\t${i.w.toFixed(1)}\t${i.str}`).join('\n'),
    );
    await doc.destroy();
  });
});
