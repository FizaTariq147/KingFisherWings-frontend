import { getDocument, OPS } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { createRequire } from 'module';

// Generate via dynamic import of TS through vitest is heavy — use existing measured PDF
// and also try generate if we can load via path the test uses.
mkdirSync('tools/tmp-hawb-draft2', { recursive: true });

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
      };
    });
  const vp = page.getViewport({ scale: 1 });
  await doc.destroy();
  return { items, w: vp.width, h: vp.height };
}

async function outers(path) {
  const doc = await getDocument({ data: new Uint8Array(readFileSync(path)) }).promise;
  const page = await doc.getPage(1);
  const ops = await page.getOperatorList();
  const stack = [[[1, 0, 0, 1, 0, 0]]];
  const mul = (a, b) => [
    a[0] * b[0] + a[1] * b[2],
    a[0] * b[1] + a[1] * b[3],
    a[2] * b[0] + a[3] * b[2],
    a[2] * b[1] + a[3] * b[3],
    a[4] * b[0] + a[5] * b[2] + b[4],
    a[4] * b[1] + a[5] * b[3] + b[5],
  ];
  const apply = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  let ctm = stack[0][0];
  const verts = [];
  for (let i = 0; i < ops.fnArray.length; i++) {
    const fn = ops.fnArray[i];
    const a = ops.argsArray[i] || [];
    if (fn === OPS.save) stack.push([ctm.slice()]);
    else if (fn === OPS.restore) {
      stack.pop();
      ctm = stack[stack.length - 1][0];
    } else if (fn === OPS.transform) {
      ctm = mul(a, ctm);
      stack[stack.length - 1][0] = ctm;
    } else if (fn === OPS.constructPath) {
      const codes = a[0];
      const coords = a[1];
      let pi = 0;
      let cx = 0;
      let cy = 0;
      for (const code of codes) {
        if (code === 13) {
          const [x, y] = apply(ctm, coords[pi], coords[pi + 1]);
          pi += 2;
          cx = x;
          cy = y;
        } else if (code === 14) {
          const [x, y] = apply(ctm, coords[pi], coords[pi + 1]);
          pi += 2;
          if (Math.abs(x - cx) < 1.5 && Math.abs(y - cy) > 600) {
            verts.push({ x: +((cx + x) / 2).toFixed(2), span: +Math.abs(y - cy).toFixed(1) });
          }
          cx = x;
          cy = y;
        }
      }
    }
  }
  await doc.destroy();
  return verts;
}

const pinPath = 'reports/references/files/hawb-draft-report-format-2.pdf';
const genPath = 'src/features/reports/qa/phase2-hawb-fixtures/measured/HAWB_DRAFT_REPORT_FORMAT_2-measured.pdf';

const pin = await texts(pinPath);
const gen = await texts(genPath);
const pinV = await outers(pinPath);
const genV = await outers(genPath);

const out = [];
out.push(`PIN ${pin.w}x${pin.h} items=${pin.items.length}`);
out.push(`GEN ${gen.w}x${gen.h} items=${gen.items.length}`);
out.push(`PIN outers ${JSON.stringify(pinV)}`);
out.push(`GEN outers ${JSON.stringify(genV)}`);

const labelRe =
  /Shipper|Consignee|Agent|Declared|Airport|Notify|Carrier|Accounting|Handling|Insurance|Currency|Nature|Signature|Executed|HAWB|Waybill|AIR WAYBILL|Destination|Departure|Charge|Weight|ARRANGED|EXTRA COPY|Issuing/i;

out.push('\n=== PIN key labels ===');
for (const p of pin.items.filter((p) => labelRe.test(p.str) && p.size <= 12).sort((a, b) => b.y - a.y || a.x - b.x)) {
  out.push(`${p.y} ${p.x} ${p.size} ${JSON.stringify(p.str)}`);
}

out.push('\n=== MISSING / SHORTER in GEN ===');
for (const p of pin.items.filter((p) => labelRe.test(p.str) && p.size >= 4 && p.size <= 11)) {
  const hit = gen.items.find(
    (g) =>
      Math.abs(g.x - p.x) < 10 &&
      Math.abs(g.y - p.y) < 4 &&
      (g.str.includes(p.str.slice(0, 10)) || p.str.includes(g.str.slice(0, 10))),
  );
  if (!hit) out.push(`MISSING ${p.y} ${p.x} ${JSON.stringify(p.str)}`);
  else if (hit.str.length + 3 < p.str.length && p.str.length > 10)
    out.push(`SHORTER pin=${JSON.stringify(p.str)} gen=${JSON.stringify(hit.str)}`);
}

out.push('\n=== GEN trunc suspects ===');
for (const g of gen.items) {
  if (/AS ARRAN(?!GED)|pro$|Carri$|Destinati|Agent'|Issuin/i.test(g.str)) {
    out.push(`${g.y} ${g.x} ${JSON.stringify(g.str)}`);
  }
}

out.push('\n=== GEN party / title band y>700 ===');
for (const g of gen.items.filter((g) => g.y > 700).sort((a, b) => b.y - a.y || a.x - b.x)) {
  out.push(`${g.y} ${g.x} ${g.size} ${JSON.stringify(g.str)}`);
}
out.push('\n=== PIN party / title band y>700 ===');
for (const g of pin.items.filter((g) => g.y > 700).sort((a, b) => b.y - a.y || a.x - b.x)) {
  out.push(`${g.y} ${g.x} ${g.size} ${JSON.stringify(g.str)}`);
}

writeFileSync('tools/tmp-hawb-draft2/audit.txt', out.join('\n'));
console.log('wrote audit.txt lines', out.length);
