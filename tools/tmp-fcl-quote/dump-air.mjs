import { readFileSync } from 'fs';

function extractFace(code) {
  const face = readFileSync(
    'src/features/reports/templates/official/measuredFaces.generated.ts',
    'utf8',
  );
  const needle = `"code":"${code}"`;
  const fi = face.indexOf(needle);
  if (fi < 0) throw new Error('no face ' + code);
  let start = fi;
  while (start > 0 && face[start] !== '{') start -= 1;
  let d = 0;
  let end = start;
  for (let j = start; j < face.length; j++) {
    if (face[j] === '{') d += 1;
    else if (face[j] === '}') {
      d -= 1;
      if (d === 0) {
        end = j + 1;
        break;
      }
    }
  }
  return JSON.parse(face.slice(start, end));
}

function extractSlots(code) {
  const slots = readFileSync(
    'src/features/reports/templates/official/brandingSlots.generated.ts',
    'utf8',
  );
  const i = slots.indexOf(`"code":"${code}"`);
  if (i < 0) return null;
  let start = i;
  while (start > 0 && slots[start] !== '{') start -= 1;
  let d = 0;
  let end = start;
  for (let j = start; j < slots.length; j++) {
    if (slots[j] === '{') d += 1;
    else if (slots[j] === '}') {
      d -= 1;
      if (d === 0) {
        end = j + 1;
        break;
      }
    }
  }
  return JSON.parse(slots.slice(start, end));
}

const code = 'AIR_QUOTATION_REPORT_FORMAT';
const obj = extractFace(code);
const page = obj.pages[0];
console.log('page', obj.widthPt, obj.heightPt);
console.log('slots', JSON.stringify(extractSlots(code), null, 2));
console.log('\nfooter fills');
for (const r of page.rects.filter((r) => r[1] < 55 && r[2] > 40 && r[3] > 8)) {
  console.log(r);
}
console.log('\nheader/footer texts');
for (const t of page.texts
  .filter((t) => t[2] > 740 || t[2] < 55 || /QUOTATION|User|Powered|WEB|AIR/i.test(t[0]))
  .sort((a, b) => b[2] - a[2] || a[1] - b[1])) {
  console.log(JSON.stringify({ text: t[0], x: t[1], y: t[2], size: t[3] }));
}
console.log('\ntitle band');
for (const r of page.rects.filter((r) => r[1] > 720 && r[1] < 780 && r[3] > 20 && r[2] > 200)) {
  console.log(r);
}
