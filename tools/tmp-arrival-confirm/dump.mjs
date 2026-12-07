import { readFileSync } from 'fs';

function extract(path, code) {
  const s = readFileSync(path, 'utf8');
  const needle = `"code":"${code}"`;
  const i = s.indexOf(needle);
  if (i < 0) return null;
  let start = i;
  while (start > 0 && s[start] !== '{') start -= 1;
  let d = 0;
  let end = start;
  for (let j = start; j < s.length; j++) {
    if (s[j] === '{') d += 1;
    else if (s[j] === '}') {
      d -= 1;
      if (d === 0) {
        end = j + 1;
        break;
      }
    }
  }
  return JSON.parse(s.slice(start, end));
}

for (const code of ['ARRIVAL_CONFIRMATION_FORMAT_1', 'ARRIVAL_CONFIRMATION']) {
  const slots = extract(
    'src/features/reports/templates/official/brandingSlots.generated.ts',
    code,
  );
  const face = extract(
    'src/features/reports/templates/official/measuredFaces.generated.ts',
    code,
  );
  console.log('\n===', code, '===');
  console.log('slots', slots ? JSON.stringify(slots, null, 2).slice(0, 900) : 'NONE');
  if (face) {
    console.log('face', face.widthPt, face.heightPt, 'ref', face.referenceFile);
    console.log('branding', face.branding);
    const page = face.pages[0];
    const header = page.texts
      .filter((t) => t[2] > 740)
      .sort((a, b) => b[2] - a[2] || a[1] - b[1]);
    console.log('header texts', header.slice(0, 25).map((t) => ({ t: t[0], x: t[1], y: t[2], s: t[3] })));
  } else console.log('face NONE');
}
