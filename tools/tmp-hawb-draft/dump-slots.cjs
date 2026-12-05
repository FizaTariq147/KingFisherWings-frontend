const { readFileSync, writeFileSync } = require('fs');
const text = readFileSync('D:/KingFisherWings-frontend/src/features/reports/templates/official/measuredFaces.generated.ts','utf8');
const idx = text.indexOf('"code":"HAWB_DRAFT_REPORT_FORMAT"');
if (idx < 0) { console.log('not found'); process.exit(1); }
const slice = text.slice(idx, idx + 80000);
const m = slice.match(/"fieldSlots":(\[[^\]]*\])/);
if (!m) { console.log('no slots'); console.log(slice.slice(0,500)); process.exit(1); }
const slots = JSON.parse(m[1]);
console.log(JSON.stringify(slots, null, 2));
console.log('count', slots.length);
