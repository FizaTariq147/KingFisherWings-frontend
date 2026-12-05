const { readFileSync, writeFileSync, mkdirSync } = require('fs');
const { execSync } = require('child_process');
const { getDocument } = require('pdfjs-dist/legacy/build/pdf.mjs');

async function extractLines(path) {
  const doc = await getDocument({ data: new Uint8Array(readFileSync(path)) }).promise;
  const page = await doc.getPage(1);
  const ops = await page.getOperatorList();
  const { OPS } = require('pdfjs-dist/legacy/build/pdf.mjs');
  // Walk path ops for moveTo/lineTo/stroke/rectangle
  const lines = [];
  let cx=0, cy=0, subx=0, suby=0;
  const fnMap = ops.fnArray;
  const args = ops.argsArray;
  for (let i=0;i<fnMap.length;i++) {
    const fn = fnMap[i];
    const a = args[i] || [];
    if (fn === OPS.moveTo) { cx=a[0]; cy=a[1]; subx=cx; suby=cy; }
    else if (fn === OPS.lineTo) {
      lines.push([+cx.toFixed(1), +cy.toFixed(1), +a[0].toFixed(1), +a[1].toFixed(1)]);
      cx=a[0]; cy=a[1];
    }
    else if (fn === OPS.rectangle) {
      const [x,y,w,h] = a;
      lines.push(['R', +x.toFixed(1), +y.toFixed(1), +w.toFixed(1), +h.toFixed(1)]);
    }
    else if (fn === OPS.closePath) {
      lines.push([+cx.toFixed(1), +cy.toFixed(1), +subx.toFixed(1), +suby.toFixed(1)]);
    }
  }
  await doc.destroy();
  return lines;
}

function key(l) {
  if (l[0]==='R') return l.join(',');
  // normalize horiz/vert
  const [x1,y1,x2,y2]=l;
  if (Math.abs(y1-y2)<0.6) return `H:${Math.min(x1,x2)}-${Math.max(x1,x2)}@${((y1+y2)/2).toFixed(1)}`;
  if (Math.abs(x1-x2)<0.6) return `V:${Math.min(y1,y2)}-${Math.max(y1,y2)}@${((x1+x2)/2).toFixed(1)}`;
  return `D:${l.join(',')}`;
}

(async()=>{
  const pin = await extractLines('D:/KingFisherWings-frontend/reports/references/files/hawb-draft-report-format.pdf');
  const sys = await extractLines('D:/KingFisherWings-frontend/tools/tmp-hawb-draft/system.pdf');
  const pinKeys = new Map();
  for (const l of pin) { const k=key(l); pinKeys.set(k,(pinKeys.get(k)||0)+1); }
  const sysKeys = new Map();
  for (const l of sys) { const k=key(l); sysKeys.set(k,(sysKeys.get(k)||0)+1); }
  const missing = [...pinKeys.keys()].filter(k=>!sysKeys.has(k));
  const extra = [...sysKeys.keys()].filter(k=>!pinKeys.has(k));
  console.log('pin segments', pin.length, 'sys', sys.length);
  console.log('missing from sys', missing.length);
  console.log(missing.slice(0,40).join('\n'));
  console.log('--- extra in sys', extra.length);
  console.log(extra.slice(0,30).join('\n'));
  // Focus outer box and major section horizontals
  const majorPin = [...pinKeys.keys()].filter(k=>/^H:10-|H:.*@8|^V:.*@10$|^V:.*@585|^H:.*@825|^H:.*@33|^H:.*@722|^H:.*@637|^H:.*@541/.test(k));
  console.log('--- major pin');
  console.log(majorPin.sort().join('\n'));
  console.log('--- major sys');
  console.log([...sysKeys.keys()].filter(k=>/^H:10-|V:.*@10$|V:.*@585|H:.*@825|H:.*@33|H:.*@722|H:.*@637|H:.*@541/.test(k)).sort().join('\n'));
})();
