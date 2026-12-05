const { readFileSync } = require('fs');
const src = readFileSync('D:/KingFisherWings-frontend/src/features/reports/templates/official/generateOfficialMeasuredPdf.ts','utf8');
const start = src.indexOf('if (index === 0) {\n      const isHblFace');
let i = start;
let depth = 0;
let logoIf = -1;
for (; i < src.length && i < start + 80000; i++) {
  if (src.slice(i,i+18)==='if (slots?.logo ||') { logoIf = i; }
  if (src[i]==='{') depth++;
  if (src[i]==='}') {
    depth--;
    if (depth===0) { console.log('index===0 block ends at', i, 'line', src.slice(0,i).split(/\n/).length); break; }
  }
}
// Find strokeOuterFrame relative
const so = src.indexOf('strokeOuterFrame(page, frame, 0.55);', start);
console.log('strokeOuterFrame at', so, 'line', src.slice(0,so).split(/\n/).length);
console.log('logoIf at line', src.slice(0,logoIf).split(/\n/).length);
// Is stroke inside logo if? Check depth at strokeOuterFrame from logoIf
let d=0;
for (let j=logoIf; j<so; j++) {
  if (src[j]==='{') d++;
  if (src[j]==='}') d--;
}
console.log('depth from logoIf to strokeOuterFrame', d);
