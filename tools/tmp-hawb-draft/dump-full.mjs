import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { readFileSync, writeFileSync } from 'node:fs';

async function full(path, label) {
  const doc = await getDocument({ data: new Uint8Array(readFileSync(path)) }).promise;
  const out = { label, pages: [] };
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const vp = page.getViewport({ scale: 1 });
    const c = await page.getTextContent();
    const items = c.items
      .filter((i) => 'str' in i && String(i.str).trim())
      .map((i) => ({
        t: i.str,
        x: Math.round(i.transform[4] * 10) / 10,
        y: Math.round(i.transform[5] * 10) / 10,
        size: Math.round(Math.hypot(i.transform[0], i.transform[1]) * 10) / 10,
      }))
      .sort((a, b) => b.y - a.y || a.x - b.x);
    out.pages.push({
      page: p,
      w: Math.round(vp.width * 10) / 10,
      h: Math.round(vp.height * 10) / 10,
      items,
    });
  }
  await doc.destroy();
  return out;
}

const pin = await full(
  'reports/references/files/hawb-draft-report-format.pdf',
  'PIN',
);
const live = await full('tools/tmp-hawb-draft/live-zoyan.pdf', 'LIVE');
writeFileSync(
  'tools/tmp-hawb-draft/full-text.json',
  JSON.stringify({ pin, live }, null, 2),
);

function focus(dump) {
  console.log('\n####', dump.label, 'pages', dump.pages.length);
  for (const pg of dump.pages) {
    console.log(`page ${pg.page} ${pg.w}x${pg.h} n=${pg.items.length}`);
    if (pg.page === 1) {
      const bands = [
        ['TOP y>=820', (i) => i.y >= 820],
        ['LETTERHEAD y760-820', (i) => i.y >= 760 && i.y < 820],
        ['SHIPPER y780-815 x<280', (i) => i.y >= 780 && i.y < 815 && i.x < 280],
        ['CONSIGNEE y650-720 x<280', (i) => i.y >= 650 && i.y < 720 && i.x < 280],
        ['AGENT y600-640', (i) => i.y >= 600 && i.y <= 640],
        ['CARGO y370-430', (i) => i.y >= 370 && i.y <= 430],
        ['SIGN/FOOTER y<130', (i) => i.y < 130],
        [
          'FRESA/DEMO',
          (i) =>
            /FRESA|Powered|BABU|AL NASER|DEMO|QUICK TRANSPORT|fresatechnologies|Printed By|Printed Date/i.test(
              i.t,
            ),
        ],
      ];
      for (const [name, pred] of bands) {
        const hits = pg.items.filter(pred);
        console.log(`-- ${name} (${hits.length})`);
        for (const i of hits.slice(0, 45)) {
          console.log(`  ${JSON.stringify(i.t).padEnd(56)} @${i.x},${i.y} s${i.size}`);
        }
      }
    } else {
      console.log('-- PAGE2 first 40');
      for (const i of pg.items.slice(0, 40)) {
        console.log(`  ${JSON.stringify(i.t).padEnd(56)} @${i.x},${i.y} s${i.size}`);
      }
      console.log('-- PAGE2 FRESA/footer');
      for (const i of pg.items.filter((x) =>
        /FRESA|Powered|Printed|Page|CONDITIONS|Terms|Customer/i.test(x.t),
      )) {
        console.log(`  ${JSON.stringify(i.t).padEnd(56)} @${i.x},${i.y} s${i.size}`);
      }
    }
  }
}

focus(pin);
focus(live);
