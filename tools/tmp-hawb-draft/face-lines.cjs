const { readFileSync, writeFileSync } = require('fs');
const { execSync } = require('child_process');
// Extract lines from pin using mutool/pdftotext or python pypdf
try {
  const out = execSync('mutool show "D:/KingFisherWings-frontend/reports/references/files/hawb-draft-report-format.pdf" grep 2>&1', {encoding:'utf8'}).slice(0,200);
  console.log(out);
} catch(e) { console.log('mutool', e.message.slice(0,100)); }

// Parse face lines fully and check outer box completeness
const text = readFileSync('D:/KingFisherWings-frontend/src/features/reports/templates/official/measuredFaces.generated.ts','utf8');
const idx = text.indexOf('"code":"HAWB_DRAFT_REPORT_FORMAT"');
const slice = text.slice(idx, idx+400000);
const pagesIdx = slice.indexOf('"pages":[');
const pagesSlice = slice.slice(pagesIdx);
const linesMatch = pagesSlice.match(/"lines":(\[[\s\S]*?\])/);
const lines = JSON.parse(linesMatch[1]);
console.log('lines', lines.length);

// Classify
const H=[], V=[], D=[];
for (const l of lines) {
  const [x1,y1,x2,y2,r,g,b,w] = l;
  if (Math.abs(y1-y2)<0.75) H.push({y:+((y1+y2)/2).toFixed(1), x1:Math.min(x1,x2), x2:Math.max(x1,x2), w});
  else if (Math.abs(x1-x2)<0.75) V.push({x:+((x1+x2)/2).toFixed(1), y1:Math.min(y1,y2), y2:Math.max(y1,y2), w});
  else D.push(l);
}
H.sort((a,b)=>b.y-a.y);
V.sort((a,b)=>a.x-b.x);
console.log('H count', H.length, 'V', V.length, 'D', D.length);
console.log('Outer-ish H (x span>500):');
H.filter(h=>h.x2-h.x1>500).forEach(h=>console.log(h));
console.log('Full-height V (span>600):');
V.filter(v=>v.y2-v.y1>600).forEach(v=>console.log(v));
console.log('Left/right edge V near 10/585:');
V.filter(v=>v.x<15||v.x>575).forEach(v=>console.log(v));
console.log('Top/bottom H near 825/33:');
H.filter(h=>h.y>820||h.y<40).forEach(h=>console.log(h));

// Check gaps in outer box - need left 10, right 585, top ~825, bottom ~33
const left = V.filter(v=>Math.abs(v.x-10)<2);
const right = V.filter(v=>Math.abs(v.x-585)<2);
console.log('left segs', left.length, left);
console.log('right segs', right.length, right);
