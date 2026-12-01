import fs from 'node:fs';

function extractObject(text, code) {
  const marker = `"code":"${code}"`;
  const i = text.indexOf(marker);
  if (i < 0) throw new Error(`not found: ${code}`);
  let start = i;
  while (start > 0 && text[start] !== '{') start--;
  let depth = 0;
  let end = start;
  for (let j = start; j < text.length; j++) {
    if (text[j] === '{') depth++;
    else if (text[j] === '}') {
      depth--;
      if (depth === 0) {
        end = j + 1;
        break;
      }
    }
  }
  return JSON.parse(text.slice(start, end));
}

const faceText = fs.readFileSync(
  'src/features/reports/templates/official/measuredFaces.generated.ts',
  'utf8',
);
const slotsText = fs.readFileSync(
  'src/features/reports/templates/official/brandingSlots.generated.ts',
  'utf8',
);

const face = extractObject(faceText, 'FG_HBL_FORMAT_20');
const slots = extractObject(slotsText, 'FG_HBL_FORMAT_20');
fs.writeFileSync(
  'tools/tmp-hbl-queue/FG_HBL_FORMAT_20.face.json',
  JSON.stringify(face, null, 2),
);
fs.writeFileSync(
  'tools/tmp-hbl-queue/FG_HBL_FORMAT_20.slots.json',
  JSON.stringify(slots, null, 2),
);

const p = face.pages[0];
console.log('w', face.widthPt, 'h', face.heightPt);
console.log('page keys', Object.keys(p));
console.log(
  'lines',
  (p.lines || []).length,
  'rects',
  (p.rects || []).length,
  'texts',
  (p.texts || p.spans || []).length,
  'images',
  (p.images || []).length,
);
console.log('branding', JSON.stringify(face.branding));
console.log('fieldSlots count', (face.fieldSlots || []).length);
console.log('sample fieldSlots', JSON.stringify((face.fieldSlots || []).slice(0, 15)));
if (p.lines?.[0]) console.log('line0', JSON.stringify(p.lines[0]));
if (p.rects?.[0]) console.log('rect0', JSON.stringify(p.rects[0]));
console.log('slots logo', JSON.stringify(slots.logo));
console.log('slots company', JSON.stringify(slots.company));
console.log('companyWipes', (slots.companyWipes || []).length);
console.log('footer', JSON.stringify(slots.footer));
