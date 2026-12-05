import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';

async function texts(path) {
  const doc = await getDocument({ data: new Uint8Array(readFileSync(path)) }).promise;
  const page = await doc.getPage(1);
  const tc = await page.getTextContent();
  const items = tc.items
    .filter((i) => 'str' in i && i.str.trim())
    .map((i) => {
      const t = i.transform;
      return {
        str: i.str,
        x: +t[4].toFixed(1),
        y: +t[5].toFixed(1),
        size: +Math.hypot(t[0], t[1]).toFixed(1),
        w: +(i.width || 0).toFixed(1),
      };
    });
  await doc.destroy();
  return items;
}

const pinPath = 'reports/references/files/hawb-draft-report-format-1.pdf';
const genPath = existsSync('tools/tmp-hawb-draft1/system-face-terms.pdf')
  ? 'tools/tmp-hawb-draft1/system-face-terms.pdf'
  : 'tools/tmp-hawb-draft1/regen-logo.pdf';

const pin = await texts(pinPath);
const gen = await texts(genPath);

const out = [];
out.push(`GEN=${genPath}`);

// Find truncated-looking gen strings vs pin neighbors
const suspectRe =
  /Agent|Declared|Airport|Carrier|properly|Issuing|Notify|Consignee|Shipper|Signature|certifies|HOUSE|Issued|Accounting|Handling|Insurance|Currency|Nature|Copies|Destination|Departure|Charge|Weight|ARRANGED|ARRANG|pro$|Age$|Dest$|Carri$/i;

out.push('\n=== GEN suspects (size<=9) ===');
for (const g of gen.filter((g) => suspectRe.test(g.str) || g.str.length < 12).sort((a, b) => b.y - a.y)) {
  if (g.size > 11) continue;
  if (g.str.length < 3) continue;
  out.push(`${g.y} ${g.x} ${g.size} ${JSON.stringify(g.str)}`);
}

out.push('\n=== PIN labels missing or shorter in GEN ===');
const pinLabels = pin.filter(
  (p) =>
    p.size >= 4 &&
    p.size <= 11 &&
    /Name and|Declared|Airport|Notify|Agent|Carrier|Signature|certifies|Issued by|HOUSE|Accounting|Handling|Insurance|Currency|Copies|Destination|Departure|ARRANGED|Prepaid|Collect|By first|Requested|Nature|Goods|Quantity|Other Charges|FOR THE CARRIER|ORIGINAL|Shipper certifies/i.test(
      p.str,
    ),
);
for (const p of pinLabels.sort((a, b) => b.y - a.y || a.x - b.x)) {
  const near = gen.filter((g) => Math.abs(g.x - p.x) < 12 && Math.abs(g.y - p.y) < 4);
  const hit = near.find(
    (g) =>
      g.str.includes(p.str.slice(0, Math.min(12, p.str.length))) ||
      p.str.includes(g.str.slice(0, Math.min(12, g.str.length))),
  );
  if (!hit) {
    out.push(`MISSING ${p.y} ${p.x} ${p.size} ${JSON.stringify(p.str)}`);
  } else if (hit.str.length + 2 < p.str.length && p.str.length > 8) {
    out.push(
      `SHORTER ${p.y} ${p.x} pin=${JSON.stringify(p.str)} gen=${JSON.stringify(hit.str)}`,
    );
  }
}

out.push('\n=== GEN company / logo band y>730 ===');
for (const g of gen.filter((g) => g.y > 730).sort((a, b) => b.y - a.y || a.x - b.x)) {
  out.push(`${g.y} ${g.x} ${g.size} ${JSON.stringify(g.str)}`);
}
out.push('\n=== PIN company / logo band y>730 ===');
for (const g of pin.filter((g) => g.y > 730).sort((a, b) => b.y - a.y || a.x - b.x)) {
  out.push(`${g.y} ${g.x} ${g.size} ${JSON.stringify(g.str)}`);
}

// Truncation candidates: ends mid-word oddly
out.push('\n=== GEN possible mid-word cuts ===');
for (const g of gen) {
  if (/\b(pro|properl|Carri|Destinati|Issuin|Agent'|Declar|Airpor|ARRANG|ARRANGED)$/i.test(g.str.trim())) {
    out.push(`${g.y} ${g.x} ${JSON.stringify(g.str)}`);
  }
  if (/[a-z]{3}$/.test(g.str) && g.str.length > 20 && !/[.!,;:)]$/.test(g.str) && g.size <= 6) {
    // long micro line without terminal punctuation — may be clipped
    const pinNear = pin.find(
      (p) => Math.abs(p.x - g.x) < 6 && Math.abs(p.y - g.y) < 2 && p.str.startsWith(g.str.slice(0, 20)),
    );
    if (pinNear && pinNear.str.length > g.str.length + 3) {
      out.push(
        `CLIP ${g.y} ${g.x} genLen=${g.str.length} pinLen=${pinNear.str.length} gen=${JSON.stringify(g.str.slice(-40))} pinTail=${JSON.stringify(pinNear.str.slice(-40))}`,
      );
    }
  }
}

mkdirSync('tools/tmp-hawb-draft1', { recursive: true });
writeFileSync('tools/tmp-hawb-draft1/audit-trunc.txt', out.join('\n'));
console.log('wrote audit-trunc.txt', out.length);
