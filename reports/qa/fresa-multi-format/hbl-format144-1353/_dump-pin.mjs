import fs from 'node:fs';
import path from 'node:path';

const OUT = path.resolve('reports/qa/fresa-multi-format/hbl-format144-1353');
const PIN = path.resolve('reports/qa/fresa-multi-format/hbl-format144-1353/fg_hbl_format144_rpm_ref_1353.pdf');
const CODE = 'HBL_DRAFT_REPORT_FORMAT_144';

function extractBraceObject(src, code) {
  const needle = `"code":"${code}"`;
  const i = src.indexOf(needle);
  if (i < 0) return null;
  const start = src.lastIndexOf('{', i);
  let depth = 0;
  for (let j = start; j < src.length; j += 1) {
    if (src[j] === '{') depth += 1;
    else if (src[j] === '}') {
      depth -= 1;
      if (depth === 0) return JSON.parse(src.slice(start, j + 1));
    }
  }
  throw new Error('unbalanced');
}

const faceSrc = fs.readFileSync('src/features/reports/templates/official/measuredFaces.generated.ts', 'utf8');
const slotsSrc = fs.readFileSync('src/features/reports/templates/official/brandingSlots.generated.ts', 'utf8');
const face = extractBraceObject(faceSrc.replace(/^[^[]+/, '').replace(/;?\s*$/, ''), CODE);
const slots = extractBraceObject(slotsSrc.replace(/^[^[]+/, '').replace(/;?\s*$/, ''), CODE);
if (face) fs.writeFileSync(path.join(OUT, '_face144.json'), JSON.stringify(face, null, 2));
if (slots) fs.writeFileSync(path.join(OUT, '_slots144.json'), JSON.stringify(slots, null, 2));

const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
const data = new Uint8Array(fs.readFileSync(PIN));
const doc = await pdfjs.getDocument({ data }).promise;
const page1 = await doc.getPage(1);
const vp = page1.getViewport({ scale: 1 });
const pageMeta = {
  numPages: doc.numPages,
  widthPt: +vp.width.toFixed(2),
  heightPt: +vp.height.toFixed(2),
  facePageCount: face?.pageCount ?? null,
  faceSize: face ? [face.widthPt, face.heightPt] : null,
  hasMeasuredFace: !!face,
};
fs.writeFileSync(path.join(OUT, '_page-meta.json'), JSON.stringify(pageMeta, null, 2));
console.log('meta', pageMeta);

function linesFromSpecOrFace(p) {
  if (face?.pages?.[p - 1]?.lines) {
    return face.pages[p - 1].lines.map((l) => [l[0], l[1], l[2], l[3]]);
  }
  return null;
}

function linesFromOps(ops, OPS) {
  const out = [];
  let pathOps = [];
  let cm = [1, 0, 0, 1, 0, 0];
  let lineWidth = 0.5;
  const stack = [];
  const pushLine = (x1, y1, x2, y2) => {
    if (Math.abs(x1 - x2) < 0.05 && Math.abs(y1 - y2) < 0.05) return;
    out.push([+x1.toFixed(1), +y1.toFixed(1), +x2.toFixed(1), +y2.toFixed(1)]);
  };
  for (let i = 0; i < ops.fnArray.length; i += 1) {
    const fn = ops.fnArray[i];
    const args = ops.argsArray[i];
    switch (fn) {
      case OPS.save:
        stack.push({ cm: [...cm], lineWidth, pathOps: [...pathOps] });
        break;
      case OPS.restore:
        if (stack.length) {
          const s = stack.pop();
          cm = s.cm;
          lineWidth = s.lineWidth;
          pathOps = s.pathOps;
        }
        break;
      case OPS.transform:
        cm = args;
        break;
      case OPS.setLineWidth:
        lineWidth = args?.[0] ?? lineWidth;
        break;
      case OPS.moveTo:
        pathOps = [{ op: 'm', x: args[0], y: args[1] }];
        break;
      case OPS.lineTo:
        if (pathOps.length) pathOps.push({ op: 'l', x: args[0], y: args[1] });
        break;
      case OPS.rectangle:
        pathOps = [
          { op: 'm', x: args[0], y: args[1] },
          { op: 'l', x: args[0] + args[2], y: args[1] },
          { op: 'l', x: args[0] + args[2], y: args[1] + args[3] },
          { op: 'l', x: args[0], y: args[1] + args[3] },
          { op: 'l', x: args[0], y: args[1] },
        ];
        break;
      case OPS.closePath:
        break;
      case OPS.stroke:
        for (let k = 1; k < pathOps.length; k += 1) {
          const a = pathOps[k - 1];
          const b = pathOps[k];
          pushLine(a.x, a.y, b.x, b.y);
        }
        pathOps = [];
        break;
      case OPS.strokePath:
        for (let k = 1; k < pathOps.length; k += 1) {
          const a = pathOps[k - 1];
          const b = pathOps[k];
          pushLine(a.x, a.y, b.x, b.y);
        }
        pathOps = [];
        break;
      default:
        break;
    }
  }
  return out;
}

for (let p = 1; p <= Math.min(doc.numPages, 2); p += 1) {
  const page = await doc.getPage(p);
  const ops = await page.getOperatorList();
  const content = await page.getTextContent();
  const texts = content.items.map((it) => {
    const t = it.transform || [1, 0, 0, 1, 0, 0];
    return {
      str: it.str,
      x: +t[4].toFixed(1),
      y: +t[5].toFixed(1),
      w: +(it.width || 0).toFixed(1),
      size: +Math.abs(t[3] || t[0] || 0).toFixed(2),
    };
  });
  const { OPS } = pdfjs;
  const imgs = [];
  let cm = null;
  let formBackground = false;
  for (let i = 0; i < ops.fnArray.length; i += 1) {
    const fn = ops.fnArray[i];
    const args = ops.argsArray[i];
    if (fn === OPS.transform) cm = args;
    if (fn === OPS.paintFormXObjectBegin || fn === OPS.paintFormXObject) formBackground = true;
    if (fn === OPS.paintImageXObject || fn === OPS.paintInlineImageXObject) {
      imgs.push({
        name: args?.[0],
        x: cm ? +cm[4].toFixed(2) : null,
        y: cm ? +cm[5].toFixed(2) : null,
        w: cm ? +Math.abs(cm[0]).toFixed(2) : null,
        h: cm ? +Math.abs(cm[3]).toFixed(2) : null,
      });
    }
  }
  const lines = linesFromSpecOrFace(p) || linesFromOps(ops, OPS);
  fs.writeFileSync(
    path.join(OUT, `_pin-geom-p${p}.json`),
    JSON.stringify(
      {
        imgs,
        form_background: formBackground,
        linesCount: lines.length,
        lines,
        textsCount: texts.length,
        fieldSlots: face?.fieldSlots ?? null,
      },
      null,
      2,
    ),
  );
  fs.writeFileSync(path.join(OUT, `_pin-texts-p${p}.json`), JSON.stringify(texts, null, 2));
  console.log(`--- page ${p} imgs`, JSON.stringify(imgs), 'form_bg', formBackground, 'lines', lines.length, 'texts', texts.length);
}

if (slots) console.log('--- slots ---', JSON.stringify(slots, null, 2));
await doc.destroy();