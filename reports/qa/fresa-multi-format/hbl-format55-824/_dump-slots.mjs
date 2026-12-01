import fs from 'node:fs';

const raw = fs.readFileSync(
  'src/features/reports/templates/official/brandingSlots.generated.ts',
  'utf8',
);
const needle = '"code":"HBL_DRAFT_REPORT_FORMAT_55"';
const start = raw.indexOf(needle);
if (start < 0) {
  console.error('slots not found');
  process.exit(1);
}
let i = start;
while (i > 0 && raw[i] !== '{') i--;
let depth = 0;
let end = i;
for (; end < raw.length; end++) {
  const c = raw[end];
  if (c === '{') depth++;
  else if (c === '}') {
    depth--;
    if (depth === 0) {
      end++;
      break;
    }
  }
}
const obj = raw.slice(i, end);
console.log(obj);
fs.writeFileSync('reports/qa/fresa-multi-format/hbl-format55-824/_slots55.json', obj);

const faceRaw = fs.readFileSync(
  'src/features/reports/templates/official/measuredFaces.generated.ts',
  'utf8',
);
const faceNeedle = '"code": "HBL_DRAFT_REPORT_FORMAT_55"';
let fsStart = faceRaw.indexOf(faceNeedle);
if (fsStart < 0) fsStart = faceRaw.indexOf('"code":"HBL_DRAFT_REPORT_FORMAT_55"');
if (fsStart < 0) {
  console.error('face not found');
  process.exit(1);
}
let fi = fsStart;
while (fi > 0 && faceRaw[fi] !== '{') fi--;
depth = 0;
end = fi;
for (; end < faceRaw.length; end++) {
  const c = faceRaw[end];
  if (c === '{') depth++;
  else if (c === '}') {
    depth--;
    if (depth === 0) {
      end++;
      break;
    }
  }
}
const faceObj = faceRaw.slice(fi, end);
fs.writeFileSync(
  'reports/qa/fresa-multi-format/hbl-format55-824/_face55-raw.txt',
  faceObj.slice(0, 80000),
);
console.log('face len', faceObj.length);
const branding = faceObj.match(/"branding":\{[^}]+\}/);
const fieldSlots = faceObj.match(/"fieldSlots":\[[^\]]+\]/);
console.log('branding', branding?.[0]);
console.log('fieldSlots', fieldSlots?.[0]);
