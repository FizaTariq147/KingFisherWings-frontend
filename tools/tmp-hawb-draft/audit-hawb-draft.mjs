/**
 * HAWB_DRAFT_REPORT_FORMAT audit: pin vs LIVE entityBound Zoyan PDF text positions.
 * Run: node tools/tmp-hawb-draft/audit-hawb-draft.mjs
 * Gen step uses vitest harness via sibling gen script when blob present.
 */
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const PIN = 'reports/references/files/hawb-draft-report-format.pdf';
const LIVE = process.argv[2] || 'tools/tmp-hawb-draft/live-zoyan.pdf';
const OUT = 'tools/tmp-hawb-draft/audit-dump.json';

mkdirSync('tools/tmp-hawb-draft', { recursive: true });

function round(n) {
  return Math.round(n * 10) / 10;
}

async function dumpPdf(path, label) {
  if (!existsSync(path)) {
    console.log(label, 'MISSING', path);
    return null;
  }
  const doc = await getDocument({ data: new Uint8Array(readFileSync(path)) }).promise;
  const pages = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const viewport = page.getViewport({ scale: 1 });
    const c = await page.getTextContent();
    const items = c.items
      .filter((i) => 'str' in i && String(i.str).trim())
      .map((i) => ({
        t: i.str,
        x: round(i.transform[4]),
        y: round(i.transform[5]),
        w: round(i.width || 0),
        size: round(Math.hypot(i.transform[0], i.transform[1]) || 0),
      }));
    // images
    const ops = await page.getOperatorList();
    const imgs = [];
    // rough: count image ops
    let imageOps = 0;
    for (const op of ops.fnArray) {
      // OPS.paintImageXObject = 85 in pdfjs typically — just count string names via args
      if (op === 85 || op === 84 || op === 88) imageOps++;
    }
    pages.push({
      page: p,
      width: round(viewport.width),
      height: round(viewport.height),
      itemCount: items.length,
      imageOps,
      items,
    });
  }
  await doc.destroy();
  return { label, path, pageCount: pages.length, pages };
}

function region(items, pred) {
  return items.filter(pred);
}

function bandSummary(items, name, pred) {
  const hits = region(items, pred);
  return {
    name,
    count: hits.length,
    sample: hits.slice(0, 40).map((h) => `${JSON.stringify(h.t)} @${h.x},${h.y} s${h.size}`),
  };
}

function analyze(dump) {
  if (!dump) return null;
  const out = { label: dump.label, pageCount: dump.pageCount, regions: [] };
  for (const pg of dump.pages) {
    const items = pg.items;
    const regions = [
      bandSummary(items, 'top_awb_strip', (i) => i.y >= 820),
      bandSummary(
        items,
        'letterhead_logo_zone',
        (i) => i.y >= 760 && i.y < 830 && (i.x < 120 || i.x > 300),
      ),
      bandSummary(
        items,
        'issued_by_carrier',
        (i) =>
          i.y >= 770 &&
          i.y < 800 &&
          (/EMIRATES|Issued|carrier|FRESA|Zoyan|QUICK|AIRLINE/i.test(i.t) ||
            i.x > 300),
      ),
      bandSummary(
        items,
        'shipper_consignee',
        (i) =>
          i.y >= 620 &&
          i.y < 780 &&
          (/Shipper|Consignee|Notify|Hassan|Hafsa|BABU|AL NASER|GLOBAL|GULF|Zoyan|Address|Name/i.test(
            i.t,
          ) ||
            (i.x < 280 && i.y < 760)),
      ),
      bandSummary(
        items,
        'issuing_agent',
        (i) =>
          i.y >= 590 &&
          i.y <= 640 &&
          (/Agent|IATA|Account|Zoyan|FRESA|QUICK|Issuing/i.test(i.t) || i.x < 250),
      ),
      bandSummary(
        items,
        'cargo_nature_pieces',
        (i) =>
          i.y >= 350 &&
          i.y <= 450 &&
          (/Nature|Pieces|CTN|PAPER|K\b|S\b|STC|General|merchandise|NIL|MARKS|100|10|commodity|Weight|Chargeable/i.test(
            i.t,
          ) ||
            true),
      ).sample
        ? {
            ...bandSummary(
              items,
              'cargo_nature_pieces',
              (i) =>
                i.y >= 360 &&
                i.y <= 430 &&
                (/Nature|Pieces|CTN|PAPER|^\s*K\s*$|^\s*S\s*$|STC|General|merchandise|NIL|MARKS|100|10|commodity|Weight|Chargeable|AS PER|N\.V|FREIGHT/i.test(
                  i.t,
                ) ||
                  (i.x < 320 && i.y >= 380 && i.y <= 420)),
            ),
          }
        : null,
      bandSummary(
        items,
        'signature_footer',
        (i) =>
          i.y < 100 &&
          (/Executed|Signature|CHENNAI|Zoyan|FRESA|Powered|SHANMUGAM|Date|Place|Agent|Carrier|TOTAL|0\.00|CONDITIONS|HOUSE|HAWB|DRAFT/i.test(
            i.t,
          ) ||
            i.y < 80),
      ),
      bandSummary(items, 'fresa_leftovers', (i) =>
        /FRESA|Powered by|fresatechnologies|BABU|AL NASER|DEMO INDIA|support@fresa|QUICK TRANSPORT/i.test(
          i.t,
        ),
      ),
    ].filter(Boolean);

    // tighter cargo
    regions.push(
      bandSummary(
        items,
        'cargo_band_tight',
        (i) =>
          i.y >= 370 &&
          i.y <= 430 &&
          (/CTN|PAPER|^\s*[KS]\s*$|STC|NIL|MARKS|AS PER|N\.V|General|merchandise|Pieces|Nature|100|10|FREIGHT|0\.00/i.test(
            i.t,
          ) ||
            (i.x < 200 && i.y >= 390 && i.y <= 420)),
      ),
    );

    out.regions.push({
      page: pg.page,
      width: pg.width,
      height: pg.height,
      itemCount: pg.itemCount,
      imageOps: pg.imageOps,
      bands: regions,
      // full sorted dump for key y bands
      top20: items.filter((i) => i.y >= 800).sort((a, b) => b.y - a.y || a.x - b.x),
      footer40: items.filter((i) => i.y < 100).sort((a, b) => b.y - a.y || a.x - b.x),
      agentBand: items
        .filter((i) => i.y >= 600 && i.y <= 650)
        .sort((a, b) => b.y - a.y || a.x - b.x),
      partyBand: items
        .filter((i) => i.y >= 650 && i.y < 780 && i.x < 300)
        .sort((a, b) => b.y - a.y || a.x - b.x)
        .slice(0, 60),
    });

    if (pg.page === 2) {
      out.regions[out.regions.length - 1].page2_sample = items
        .slice(0, 30)
        .map((h) => `${JSON.stringify(h.t)} @${h.x},${h.y}`);
      out.regions[out.regions.length - 1].page2_all_count = items.length;
    }
  }
  return out;
}

const pin = await dumpPdf(PIN, 'PIN');
const live = await dumpPdf(LIVE, 'LIVE');

const result = {
  pin: analyze(pin),
  live: analyze(live),
};

// branding slots extract
const brandingSrc = readFileSync(
  'src/features/reports/templates/official/brandingSlots.generated.ts',
  'utf8',
);
const m = brandingSrc.match(
  /\{"code":"HAWB_DRAFT_REPORT_FORMAT","logo":\{[^}]+\}[^]*?"footer":[^}]*\}[^}]*\}/,
);
if (m) {
  try {
    // try parse a shorter slice
    const start = brandingSrc.indexOf('"code":"HAWB_DRAFT_REPORT_FORMAT"');
    const slice = brandingSrc.slice(start - 1, start + 2500);
    result.brandingSlice = slice.slice(0, 1800);
  } catch {
    result.brandingSlice = m[0].slice(0, 800);
  }
}

writeFileSync(OUT, JSON.stringify(result, null, 2));
console.log('Wrote', OUT);
console.log('PIN pages', pin?.pageCount, 'LIVE pages', live?.pageCount);

function printBand(label, dump) {
  if (!dump) return;
  console.log('\n========', label, '========');
  for (const pg of dump.regions) {
    console.log(`--- page ${pg.page} ${pg.width}x${pg.height} items=${pg.itemCount} imgs~${pg.imageOps}`);
    console.log('TOP strip:');
    for (const i of pg.top20) console.log(`  ${JSON.stringify(i.t).padEnd(48)} @${i.x},${i.y}`);
    console.log('PARTY (left <300, y650-780):');
    for (const i of pg.partyBand) console.log(`  ${JSON.stringify(i.t).padEnd(48)} @${i.x},${i.y}`);
    console.log('AGENT band y600-650:');
    for (const i of pg.agentBand.slice(0, 40))
      console.log(`  ${JSON.stringify(i.t).padEnd(48)} @${i.x},${i.y}`);
    console.log('FOOTER y<100:');
    for (const i of pg.footer40.slice(0, 50))
      console.log(`  ${JSON.stringify(i.t).padEnd(48)} @${i.x},${i.y}`);
    for (const b of pg.bands) {
      if (b.name === 'fresa_leftovers' || b.name === 'cargo_band_tight' || b.name === 'signature_footer') {
        console.log(`BAND ${b.name} (${b.count}):`);
        for (const s of b.sample.slice(0, 25)) console.log(' ', s);
      }
    }
    if (pg.page2_sample) {
      console.log('PAGE2 sample:');
      for (const s of pg.page2_sample) console.log(' ', s);
    }
  }
}

printBand('PIN', result.pin);
printBand('LIVE', result.live);
if (result.brandingSlice) {
  console.log('\nBRANDING SLOTS slice:\n', result.brandingSlice.slice(0, 1200));
}
