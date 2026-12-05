const { readFileSync } = require('fs');
const t = readFileSync('D:/KingFisherWings-frontend/src/features/reports/templates/official/measuredFaces.generated.ts','utf8');
const i = t.indexOf('"code":"HAWB_DRAFT_REPORT_FORMAT_1"');
const s = t.slice(i, i+500000);
const from = s.indexOf('"lines":[', s.indexOf('"pages":[{'));
const to = s.indexOf('],"texts":', from);
const lines = JSON.parse(s.slice(from+8, to+1));
const V=[];
for (const l of lines) {
  const [x1,y1,x2,y2]=l;
  if (Math.abs(x1-x2)<0.75) V.push({x:+((x1+x2)/2).toFixed(1), y1:+Math.min(y1,y2).toFixed(1), y2:+Math.max(y1,y2).toFixed(1), span:+(Math.abs(y2-y1).toFixed(1))});
}
V.sort((a,b)=>a.x-b.x);
console.log('leftmost Vs:');
V.slice(0,8).forEach(v=>console.log(JSON.stringify(v)));
console.log('rightmost Vs:');
V.slice(-5).forEach(v=>console.log(JSON.stringify(v)));
