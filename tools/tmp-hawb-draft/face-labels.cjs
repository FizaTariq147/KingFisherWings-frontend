const { readFileSync } = require('fs');
const text = readFileSync('D:/KingFisherWings-frontend/src/features/reports/templates/official/measuredFaces.generated.ts','utf8');
const idx = text.indexOf('"code":"HAWB_DRAFT_REPORT_FORMAT"');
const slice = text.slice(idx, idx+250000);
for (const needle of [
  'Issuing Carrier',
  'Declared Value for Carriage',
  'Declared Value for Customs',
  'Airport of Destination',
  'Agent Name',
]) {
  const i = slice.indexOf(needle);
  if (i < 0) { console.log('MISSING', needle); continue; }
  console.log('---', needle);
  console.log(JSON.stringify(slice.slice(i-2, i+needle.length+80)));
}
