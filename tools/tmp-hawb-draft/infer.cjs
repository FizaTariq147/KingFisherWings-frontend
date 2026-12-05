// Quick check: does inferOuterFrame give HAWB a frame that strokeOuterFrame would close wrongly?
const { readFileSync } = require('fs');
// Simulate from lines
const text = readFileSync('D:/KingFisherWings-frontend/src/features/reports/templates/official/measuredFaces.generated.ts','utf8');
const idx = text.indexOf('"code":"HAWB_DRAFT_REPORT_FORMAT"');
const slice = text.slice(idx, idx+500000);
const from = slice.indexOf('"lines":[', slice.indexOf('"pages":[{'));
const to = slice.indexOf('],"texts":', from);
const lines = JSON.parse(slice.slice(from+8, to+1));
// Infer like the code: longest left/right verticals
let left=null, right=null;
for (const l of lines) {
  const [x1,y1,x2,y2]=l;
  if (Math.abs(x1-x2)>0.75) continue;
  const x=(x1+x2)/2, y1n=Math.min(y1,y2), y2n=Math.max(y1,y2), span=y2n-y1n;
  if (!left || (x<left.x && span>100) || (Math.abs(x-left.x)<2 && span>left.span)) left={x,y1:y1n,y2:y2n,span};
  if (!right || (x>right.x && span>100) || (Math.abs(x-right.x)<2 && span>right.span)) right={x,y1:y1n,y2:y2n,span};
}
console.log('inferred L/R', left, right);
