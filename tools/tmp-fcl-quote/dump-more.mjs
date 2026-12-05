import { readFileSync } from 'fs';

const s = readFileSync(
  'src/features/reports/templates/official/measuredFaces.generated.ts',
  'utf8',
);
const needle = '"code":"FCL_QUOTATION_REPORT_FORMAT"';
const idx = s.indexOf(needle);
let start = idx;
while (start > 0 && s[start] !== '{') start -= 1;
let d = 0;
let end = start;
for (let i = start; i < s.length; i++) {
  if (s[i] === '{') d += 1;
  else if (s[i] === '}') {
    d -= 1;
    if (d === 0) {
      end = i + 1;
      break;
    }
  }
}
const obj = JSON.parse(s.slice(start, end));
const page = obj.pages[0];
console.log('page', obj.widthPt, obj.heightPt, 'texts', page.texts.length, 'images', page.images?.length);
console.log('\nall texts y>=730:');
for (const t of page.texts.filter((t) => t[2] >= 730).sort((a, b) => b[2] - a[2] || a[1] - b[1])) {
  console.log(JSON.stringify({ text: t[0], x: t[1], y: t[2], size: t[3], bold: t[4] }));
}
console.log('\nletter body texts:');
for (const t of page.texts.filter((t) => /thank|proposal|Dear|While|below/i.test(t[0]))) {
  console.log(JSON.stringify({ text: t[0], x: t[1], y: t[2], size: t[3] }));
}
console.log('\nfooter texts y<50:');
for (const t of page.texts.filter((t) => t[2] < 50).sort((a, b) => b[2] - a[2] || a[1] - b[1])) {
  console.log(JSON.stringify({ text: t[0], x: t[1], y: t[2], size: t[3] }));
}
console.log('\nimages:');
for (const im of page.images || []) console.log(im);
// cyan title band rects
console.log('\nrects near title y 740-770:');
for (const r of page.rects.filter((r) => r[1] > 740 && r[1] < 770 && r[3] > 8)) {
  console.log(r);
}
console.log('\nfooter rects:');
for (const r of page.rects.filter((r) => r[1] < 55 && r[3] > 8 && r[2] > 40)) {
  console.log(r);
}
