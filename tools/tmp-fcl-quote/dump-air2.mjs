import { readFileSync } from 'fs';

const face = readFileSync(
  'src/features/reports/templates/official/measuredFaces.generated.ts',
  'utf8',
);
const needle = '"code":"AIR_QUOTATION_REPORT_FORMAT"';
const fi = face.indexOf(needle);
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
const obj = JSON.parse(face.slice(start, end));
const page = obj.pages[0];
console.log('rects count', page.rects.length, 'lines', page.lines.length);
// any low-y rects
const low = page.rects.filter((r) => r[1] < 80).sort((a, b) => a[1] - b[1]);
console.log('low rects', low.slice(0, 40));
const blueish = page.rects.filter((r) => r[2] > 100 && r[5] > 100 && r[4] < 80 && r[6] > 100);
console.log('blueish', blueish.slice(0, 15));
const orange = page.rects.filter((r) => r[4] > 200 && r[5] > 100 && r[5] < 200 && r[6] < 80);
console.log('orange', orange);
const red = page.rects.filter((r) => r[4] > 180 && r[5] < 80 && r[6] < 80 && r[2] > 50);
console.log('red', red.slice(0, 10));
// title-ish
console.log(
  'title texts',
  page.texts.filter((t) => t[2] > 740 && t[2] < 770).map((t) => ({ t: t[0], x: t[1], y: t[2], s: t[3] })),
);
console.log('To', page.texts.filter((t) => /^To/i.test(t[0])));
console.log('Dear', page.texts.filter((t) => /Dear/i.test(t[0])));
console.log('While', page.texts.filter((t) => /While/i.test(t[0])).map((t) => t[0]));
console.log('Thanks', page.texts.filter((t) => /Thanks|Sales/i.test(t[0])));
console.log('FRESA company fragment x', page.texts.filter((t) => t[2] > 800 && t[1] > 300));
