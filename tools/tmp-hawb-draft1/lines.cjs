const { readFileSync } = require('fs');
const { execSync } = require('child_process');
try {
  execSync('pdftoppm -png -r 120 -f 1 -l 1 "D:/KingFisherWings-frontend/reports/references/files/hawb-draft-report-format-1.pdf" "D:/KingFisherWings-frontend/tools/tmp-hawb-draft1/raster/pin"',{stdio:'inherit'});
} catch(e) {}
const t = readFileSync('D:/KingFisherWings-frontend/src/features/reports/templates/official/measuredFaces.generated.ts','utf8');
const i = t.indexOf('"code":"HAWB_DRAFT_REPORT_FORMAT_1"');
const s = t.slice(i, i+500000);
const from = s.indexOf('"lines":[', s.indexOf('"pages":[{'));
const to = s.indexOf('],"texts":', from);
const lines = JSON.parse(s.slice(from+8, to+1));
const H=[], V=[];
for (const l of lines) {
  const [x1,y1,x2,y2] = l;
  if (Math.abs(y1-y2)<0.75) H.push({y:+((y1+y2)/2).toFixed(1), x1:+Math.min(x1,x2).toFixed(1), x2:+Math.max(x1,x2).toFixed(1)});
  else if (Math.abs(x1-x2)<0.75) V.push({x:+((x1+x2)/2).toFixed(1), y1:+Math.min(y1,y2).toFixed(1), y2:+Math.max(y1,y2).toFixed(1)});
}
console.log('Draft-1 lines', lines.length, 'pageH from face');
const faceMeta = s.slice(0, 200);
console.log(faceMeta);
console.log('full-width H:');
H.filter(h=>h.x2-h.x1>500).forEach(h=>console.log(JSON.stringify(h)));
console.log('edge V:');
V.filter(v=>v.x<20||v.x>570).forEach(v=>console.log(JSON.stringify(v)));
