import { readFileSync } from 'node:fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const bytes = new Uint8Array(readFileSync('tools/tmp-f29-overflow/out.pdf'));
const doc = await getDocument({ data: bytes }).promise;
const page = await doc.getPage(1);
const c = await page.getTextContent();
const items = c.items
  .filter((i) => 'str' in i && String(i.str).trim())
  .map((i) => ({
    str: i.str,
    x: +i.transform[4].toFixed(1),
    y: +i.transform[5].toFixed(1),
  }));

const interesting = items.filter((i) =>
  /CHENNAI|TERMIN|UNITED|ARA|OVERFLOW|BK-|Job|BOOKING|MSC|GASKET|PRECISION|COMPLEX|DEPOT|VOYAGE|PIPELINE/i.test(
    i.str,
  ),
);

console.log('=== interesting tokens ===');
for (const i of interesting) console.log(`${i.y.toFixed(1).padStart(6)} ${i.x.toFixed(1).padStart(6)}  ${JSON.stringify(i.str)}`);

const midWordEnds = items.filter((i) => {
  const s = i.str.trim();
  // Ends with incomplete word: last token is a strict prefix of a known word
  const last = s.split(/\s+/).pop() || '';
  const known = [
    'COMPLEX',
    'TERMINAL',
    'ARAB',
    'EMIRATES',
    'CONTAINER',
    'INTERNATIONAL',
    'MEGAMAX',
    'VOYAGE',
    'REFERENCE',
    'OVERFLOW',
    'BOOKING',
    'GASKETS',
    'COMPONENTS',
    'ASSEMBLY',
  ];
  const u = last.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  return known.some((w) => w.startsWith(u) && u.length >= 1 && u !== w && u.length < w.length);
});

console.log('\n=== mid-word endings ===');
for (const i of midWordEnds) console.log(`${i.y.toFixed(1).padStart(6)} ${i.x.toFixed(1).padStart(6)}  ${JSON.stringify(i.str)}`);

await doc.destroy();
