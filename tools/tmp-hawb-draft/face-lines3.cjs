const { readFileSync } = require('fs');
const text = readFileSync('D:/KingFisherWings-frontend/src/features/reports/templates/official/measuredFaces.generated.ts','utf8');
const idx = text.indexOf('"code":"HAWB_DRAFT_REPORT_FORMAT"');
const slice = text.slice(idx, idx+500000);
const p0 = slice.indexOf('"pages":[{');
const from = slice.indexOf('"lines":[', p0);
const to = slice.indexOf('],"texts":', from);
const lines = JSON.parse(slice.slice(from+8, to+1));
const H=[], V=[];
for (const l of lines) {
  const [x1,y1,x2,y2,r,g,b,w] = l;
  if (Math.abs(y1-y2)<0.75) H.push({y:+((y1+y2)/2).toFixed(1), x1:+Math.min(x1,x2).toFixed(1), x2:+Math.max(x1,x2).toFixed(1), w});
  else if (Math.abs(x1-x2)<0.75) V.push({x:+((x1+x2)/2).toFixed(1), y1:+Math.min(y1,y2).toFixed(1), y2:+Math.max(y1,y2).toFixed(1), w});
}
console.log('All H sorted:');
H.sort((a,b)=>b.y-a.y||a.x1-b.x1).forEach(h=>console.log(JSON.stringify(h)));
console.log('All V sorted:');
V.sort((a,b)=>a.x-b.x||b.y2-a.y2).forEach(v=>console.log(JSON.stringify(v)));
