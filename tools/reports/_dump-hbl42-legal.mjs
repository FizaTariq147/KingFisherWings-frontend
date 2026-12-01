import fs from 'node:fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

async function dump(path, label) {
  const bytes = new Uint8Array(fs.readFileSync(path));
  const doc = await getDocument({ data: bytes }).promise;
  const page = await doc.getPage(1);
  const c = await page.getTextContent();
  const items = c.items
    .filter((i) => 'str' in i && i.str)
    .map((i) => ({
      str: i.str,
      x: +i.transform[4].toFixed(1),
      y: +i.transform[5].toFixed(1),
      w: +(i.width || 0).toFixed(1),
      size: +Math.hypot(i.transform[0], i.transform[1]).toFixed(1),
    }))
    .filter((t) => t.x >= 295 && t.y >= 55 && t.y <= 180)
    .sort((a, b) => b.y - a.y || a.x - b.x);
  console.log('\n====', label, items.length);
  for (const t of items) {
    console.log(
      `${String(t.y).padStart(6)} ${String(t.x).padStart(6)} s=${t.size} w=${String(t.w).padStart(5)} ${JSON.stringify(t.str)}`,
    );
  }
  const legalRe =
    /Received by the carrier|apparent good order|surrendered duly|In Witness whereof/i;
  const matched = items.filter((t) => legalRe.test(t.str));
  console.log('regex matches', matched.length, matched.map((m) => m.str.slice(0, 40)));
  await doc.destroy();
}

await dump(
  'reports/references/files/fg_hbl_format42_rpm_ref_745.pdf',
  'PIN',
);
try {
  await dump(
    'reports/qa/fresa-multi-format/hbl-format42-745/GENERATED.pdf',
    'GEN',
  );
} catch (e) {
  console.log('GEN missing', e.message);
}
