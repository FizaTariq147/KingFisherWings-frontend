import { createRequire } from 'node:module';
import fs from 'node:fs';

// measuredFaces.generated.ts is huge — extract FORMAT_54 via string search
const raw = fs.readFileSync(
  'src/features/reports/templates/official/measuredFaces.generated.ts',
  'utf8',
);
const needle = '"code": "HBL_DRAFT_REPORT_FORMAT_54"';
const alt = '"code":"HBL_DRAFT_REPORT_FORMAT_54"';
let start = raw.indexOf(needle);
if (start < 0) start = raw.indexOf(alt);
if (start < 0) {
  console.error('face not found');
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
// Parse carefully — may have trailing issues; write raw and summarize key parts
fs.writeFileSync(
  'reports/qa/fresa-multi-format/hbl-format54-821/_face54-raw.txt',
  obj.slice(0, 50000),
);
console.log('len', obj.length);

// Extract fieldSlots / branding-ish via regex
const hblMatches = [...obj.matchAll(/hblNo|Bill of Lading|fieldSlot|Country of Origin|F\/Agent/gi)];
console.log(
  'keyword hits',
  hblMatches.slice(0, 40).map((m) => ({ i: m.index, t: m[0] })),
);

// Find texts with Bill of Lading No or PLMAA
for (const re of [
  /Bill of Lading No/g,
  /PLMAAJEA/g,
  /For Delivery/g,
  /Signed on behalf/g,
  /JURISDICATION/g,
  /Country of Origin/g,
  /"role":\s*"[^"]+"/g,
]) {
  const hits = [...obj.matchAll(re)];
  console.log(re.source, 'count', hits.length);
}
