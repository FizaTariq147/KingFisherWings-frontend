import { readFileSync, writeFileSync } from 'fs';

const s = readFileSync(
  'src/features/reports/templates/official/measuredFaces.generated.ts',
  'utf8',
);
const needle = '"code":"HAWB_DRAFT_REPORT_FORMAT_1"';
const idx = s.indexOf(needle);
if (idx < 0) {
  console.error('not found');
  process.exit(1);
}
// walk back to object start
let start = idx;
while (start > 0 && s[start] !== '{') start -= 1;
// naive brace match
let depth = 0;
let end = start;
for (let i = start; i < s.length; i += 1) {
  const ch = s[i];
  if (ch === '{') depth += 1;
  else if (ch === '}') {
    depth -= 1;
    if (depth === 0) {
      end = i + 1;
      break;
    }
  }
}
const objText = s.slice(start, end);
// Extract key fragments without full JSON parse (may have trailing types)
const pick = (key) => {
  const re = new RegExp(`"${key}"\\s*:\\s*`);
  const m = re.exec(objText);
  if (!m) return null;
  const i = m.index + m[0].length;
  if (objText[i] === 'n' && objText.slice(i, i + 4) === 'null') return 'null';
  if (objText[i] === '{') {
    let d = 0;
    for (let j = i; j < objText.length; j += 1) {
      if (objText[j] === '{') d += 1;
      else if (objText[j] === '}') {
        d -= 1;
        if (d === 0) return objText.slice(i, j + 1);
      }
    }
  }
  if (objText[i] === '[') {
    let d = 0;
    for (let j = i; j < objText.length; j += 1) {
      if (objText[j] === '[') d += 1;
      else if (objText[j] === ']') {
        d -= 1;
        if (d === 0) return objText.slice(i, j + 1);
      }
    }
  }
  return objText.slice(i, i + 80);
};

const out = {
  branding: pick('branding'),
  brandingSlots: pick('brandingSlots'),
  fieldSlotsHead: (pick('fieldSlots') || '').slice(0, 2000),
};
writeFileSync('tools/tmp-hawb-draft1/face-meta.json', JSON.stringify(out, null, 2));
console.log('brandingSlots', out.brandingSlots?.slice?.(0, 400) || out.brandingSlots);
console.log('branding', out.branding);
