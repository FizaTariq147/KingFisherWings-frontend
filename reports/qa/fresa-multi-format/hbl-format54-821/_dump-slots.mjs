import fs from 'node:fs';

const raw = fs.readFileSync(
  'src/features/reports/templates/official/brandingSlots.generated.ts',
  'utf8',
);
const needle = '"code":"HBL_DRAFT_REPORT_FORMAT_54"';
const start = raw.indexOf(needle);
if (start < 0) {
  console.error('not found');
  process.exit(1);
}
// walk back to object start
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
fs.writeFileSync(
  'reports/qa/fresa-multi-format/hbl-format54-821/_slots54.json',
  obj,
);
