const { readFileSync } = require('fs');
// Find cert + legal + consignee runs in measured face for HAWB_DRAFT
const text = readFileSync('D:/KingFisherWings-frontend/src/features/reports/templates/official/measuredFaces.generated.ts','utf8');
const idx = text.indexOf('"code":"HAWB_DRAFT_REPORT_FORMAT"');
const slice = text.slice(idx, idx+200000);
// find texts array - look for certifies
const m = slice.match(/Shipper certifies[^"]{0,200}/);
console.log('cert in face:', m&&m[0]);
const m2 = slice.match(/SHIPPER.{0,5}ATTENTION/);
console.log('shipper attn:', m2&&m2[0]);
const m3 = slice.match(/ROUND ABOUT[^"]*/);
console.log('round:', m3&&m3[0]);
// Extract a texts entry near certifies
const ci = slice.indexOf('Shipper certifies');
console.log('context', JSON.stringify(slice.slice(ci-5, ci+220)));
const ai = slice.indexOf('SHIPPER');
// find curly apostrophe variants
const apos = slice.match(/SHIPPER.{0,3}S ATTENTION|CARRIER.{0,3}S LIMIT/);
console.log('apos', apos&&apos[0], [...(apos?apos[0]:'')].map(c=>c.charCodeAt(0)));
