import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { MEASURED_OFFICIAL_FACES } from '../../../../src/features/reports/templates/official/measuredFaces.generated.ts';

const CODE = 'INVOICE_REPORT_FORMAT_4_STANDARD_TAX_INVOICE';
const PIN = fileURLToPath(new URL('./invoice-report-format-4-standard-tax-invoice.pdf', import.meta.url));

const bytes = new Uint8Array(readFileSync(PIN));
const doc = await getDocument({ data: bytes }).promise;
const page = await doc.getPage(1);
const content = await page.getTextContent();
const items = content.items
  .filter((i) => i && 'str' in i && i.str)
  .map((i) => ({
    str: String(i.str),
    x: Number(i.transform[4] || 0),
    y: Number(i.transform[5] || 0),
    s: Math.abs(Number(i.transform[3] || i.transform[0] || 8)),
    w: Number(i.width || 0),
  }));
writeFileSync(new URL('./_pin-texts.json', import.meta.url), JSON.stringify(items, null, 2));

const face = MEASURED_OFFICIAL_FACES.find((f) => f.code === CODE);
const texts = (face?.pages?.[0]?.texts || []).map((t) =>
  Array.isArray(t) ? { str: t[0], x: t[1], y: t[2], s: t[3] } : t,
);
const lines = face?.pages?.[0]?.lines || [];
const longH = lines
  .filter((l) => Math.abs(l[1] - l[3]) < 0.75 && Math.abs(l[2] - l[0]) > 300)
  .map((l) => ({ x1: l[0], y: l[1], x2: l[2], th: l[7] }));
const longV = lines
  .filter((l) => Math.abs(l[0] - l[2]) < 0.75 && Math.abs(l[3] - l[1]) > 400)
  .map((l) => ({ x: l[0], y1: l[1], y2: l[3], th: l[7] }));

console.log(
  JSON.stringify(
    {
      page: { w: page.view[2], h: page.view[3], rotate: page.rotate },
      face: {
        w: face?.widthPt,
        h: face?.heightPt,
        branding: face?.branding,
        textCount: texts.length,
      },
      longH: longH.sort((a, b) => b.y - a.y).slice(0, 12),
      longV,
      letterhead: items.filter((i) => i.y > 760).sort((a, b) => b.y - a.y || a.x - b.x),
      bank: items.filter((i) => /BANK|SWIFT|ACCOUNT|WIRE|473A|FRESA|Terms|Telex|Payment/i.test(i.str)),
      longTexts: items
        .filter((i) => i.str.length >= 90)
        .map((i) => ({ len: i.str.length, y: i.y, str: i.str.slice(0, 140) })),
      faceLong: texts
        .filter((t) => String(t.str || '').length >= 90)
        .map((t) => ({ len: String(t.str).length, y: t.y, str: String(t.str).slice(0, 140) })),
    },
    null,
    2,
  ),
);
await doc.destroy();
