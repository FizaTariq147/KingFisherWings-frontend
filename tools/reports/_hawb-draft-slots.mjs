import fs from 'node:fs';

const s = fs.readFileSync(
  'src/features/reports/templates/official/measuredFaces.generated.ts',
  'utf8',
);
const needle = '"code":"HAWB_DRAFT_REPORT_FORMAT"';
const i = s.indexOf(needle);
const start = s.indexOf('"fieldSlots":', i);
const end = s.indexOf('],"pages"', start);
const raw = s.slice(start, end + 1);
const slots = JSON.parse('{' + raw.replace(/^"fieldSlots":/, '"fieldSlots":') + '}');
for (const f of slots.fieldSlots) {
  console.log(String(f.key).padEnd(22), f.x, f.y, f.size);
}
