import { readFileSync } from 'fs';
import { getOfficialMeasuredFace } from '../../../src/features/reports/templates/official/officialFaceRegistry.ts';

// Can't import TS easily — duplicate infer logic
function inferOuterFrame(facePage, widthPt, heightPt) {
  const lines = facePage.lines || [];
  const longH = lines
    .filter((l) => Math.abs(l[1] - l[3]) < 0.75 && Math.abs(l[2] - l[0]) > widthPt * 0.55)
    .map((l) => ({ y: (l[1] + l[3]) / 2, x1: Math.min(l[0], l[2]), x2: Math.max(l[0], l[2]) }));
  const longV = lines
    .filter((l) => Math.abs(l[0] - l[2]) < 0.75 && Math.abs(l[3] - l[1]) > heightPt * 0.45)
    .map((l) => ({ x: (l[0] + l[2]) / 2, y1: Math.min(l[1], l[3]), y2: Math.max(l[1], l[3]) }));
  if (longV.length < 2) return null;
  const left = longV.reduce((best, col) => (col.x < best.x ? col : best), longV[0]);
  const right = longV.reduce((best, col) => (col.x > best.x ? col : best), longV[0]);
  if (right.x - left.x < widthPt * 0.4) return null;
  let topY;
  let bottomY;
  if (longH.length >= 2) {
    const top = longH.reduce((best, row) => (row.y > best.y ? row : best), longH[0]);
    const bottom = longH.reduce((best, row) => (row.y < best.y ? row : best), longH[0]);
    topY = top.y;
    bottomY = bottom.y;
  } else {
    topY = Math.max(left.y2, right.y2);
    bottomY = Math.min(left.y1, right.y1);
    if (longH.length === 1) {
      const only = longH[0].y;
      if (Math.abs(only - bottomY) <= 2) bottomY = only;
      if (Math.abs(only - topY) <= 2) topY = only;
    }
  }
  if (topY - bottomY < heightPt * 0.4) return null;
  return { left: left.x, right: right.x, top: topY, bottom: bottomY };
}

const t = readFileSync(
  'src/features/reports/templates/official/measuredFaces.generated.ts',
  'utf8',
);
const needle = '"code":"INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA"';
const i = t.indexOf(needle);
let start = i;
for (let k = i; k >= 0; k -= 1) {
  if (t[k] === '{') {
    start = k;
    break;
  }
}
let depth = 0;
let end = start;
for (let k = start; k < t.length; k += 1) {
  const c = t[k];
  if (c === '{') depth += 1;
  else if (c === '}') {
    depth -= 1;
    if (depth === 0) {
      end = k + 1;
      break;
    }
  }
}
const face = JSON.parse(t.slice(start, end));
console.log(inferOuterFrame(face.pages[0], face.widthPt, face.heightPt));
