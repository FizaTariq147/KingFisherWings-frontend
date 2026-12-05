const { readFileSync } = require('fs');
const text = readFileSync('D:/KingFisherWings-frontend/src/features/reports/templates/official/measuredFaces.generated.ts','utf8');
const idx = text.indexOf('"code":"HAWB_DRAFT_REPORT_FORMAT"');
const slice = text.slice(idx, idx+500000);
// find pages[0].lines with a more careful extract - match from "lines":[ until ],"texts"
const p0 = slice.indexOf('"pages":[{');
const from = slice.indexOf('"lines":[', p0);
const to = slice.indexOf('],"texts":', from);
const raw = slice.slice(from+8, to+1); // includes [
console.log('raw len', raw.length);
const lines = JSON.parse(raw);
console.log('lines', lines.length);
const H=[], V=[];
for (const l of lines) {
  const [x1,y1,x2,y2] = l;
  if (Math.abs(y1-y2)<0.75) H.push({y:+((y1+y2)/2).toFixed(1), x1:+Math.min(x1,x2).toFixed(1), x2:+Math.max(x1,x2).toFixed(1), w:l[7]});
  else if (Math.abs(x1-x2)<0.75) V.push({x:+((x1+x2)/2).toFixed(1), y1:+Math.min(y1,y2).toFixed(1), y2:+Math.max(y1,y2).toFixed(1), w:l[7]});
}
H.sort((a,b)=>b.y-a.y || a.x1-b.x1);
V.sort((a,b)=>a.x-b.x || a.y1-b.y1);
console.log('H', H.length, 'V', V.length);
console.log('Full width H (>500):');
H.filter(h=>h.x2-h.x1>500).forEach(h=>console.log(JSON.stringify(h)));
console.log('Edge V:');
V.filter(v=>v.x<=12 || v.x>=580).forEach(v=>console.log(JSON.stringify(v)));
console.log('Major section V (span>40):');
V.filter(v=>v.y2-v.y1>40).slice(0,40).forEach(v=>console.log(JSON.stringify(v)));
// Check if outer continuous box exists
function coverage(segs, a, b, keyMin, keyMax) {
  // merge intervals on keyMin-keyMax for segs near edge
}
