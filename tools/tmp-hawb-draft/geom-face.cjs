const { readFileSync, writeFileSync, mkdirSync } = require('fs');
const { getDocument } = require('pdfjs-dist/legacy/build/pdf.mjs');

async function geom(path, label) {
  const data = new Uint8Array(readFileSync(path));
  const doc = await getDocument({ data }).promise;
  const page = await doc.getPage(1);
  const ops = await page.getOperatorList();
  // Also use face JSON lines/rects
  console.log(label, 'page', page.view);
  await doc.destroy();
}

// Compare measured face geometry vs what we need
const text = readFileSync('D:/KingFisherWings-frontend/src/features/reports/templates/official/measuredFaces.generated.ts','utf8');
const idx = text.indexOf('"code":"HAWB_DRAFT_REPORT_FORMAT"');
const slice = text.slice(idx, idx + 300000);
const end = slice.indexOf('},{"code":');
const faceJson = slice.slice(0, end > 0 ? end : 200000);
// extract lines and rects counts from first page
const linesM = faceJson.match(/"lines":(\[[\s\S]*?\],"texts")/);
const rectsM = faceJson.match(/"rects":(\[[\s\S]*?\],"lines")/);
function parseArr(s) {
  try { return JSON.parse(s.replace(/,"texts"$/,'').replace(/,"lines"$/,'')); } catch(e) { return null; }
}
let lines=[], rects=[];
if (rectsM) {
  const raw = rectsM[1].replace(/,"lines"$/,'');
  try { rects = JSON.parse(raw); } catch(e) { console.log('rects parse fail', e.message, raw.slice(0,80)); }
}
if (linesM) {
  const raw = linesM[1].replace(/,"texts"$/,'');
  try { lines = JSON.parse(raw); } catch(e) { console.log('lines parse fail', e.message); }
}
console.log('face rects', rects.length, 'lines', lines.length);
console.log('sample rects', rects.slice(0,5));
console.log('sample lines', lines.slice(0,8));
// outer bounds
if (rects.length) {
  const xs = rects.flatMap(r=>[r[0], r[0]+r[2]]);
  const ys = rects.flatMap(r=>[r[1], r[1]+r[3]]);
  console.log('rect x', Math.min(...xs), Math.max(...xs), 'y', Math.min(...ys), Math.max(...ys));
}
if (lines.length) {
  const xs = lines.flatMap(l=>[l[0], l[2]]);
  const ys = lines.flatMap(l=>[l[1], l[3]]);
  console.log('line x', Math.min(...xs), Math.max(...xs), 'y', Math.min(...ys), Math.max(...ys));
}
