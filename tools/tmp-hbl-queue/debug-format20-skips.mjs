import fs from 'node:fs';

const face = JSON.parse(
  fs.readFileSync('tools/tmp-hbl-queue/FG_HBL_FORMAT_20.face.json', 'utf8'),
);
const texts = face.pages[0].texts;
const interesting = [
  'BOOKING NO',
  'Destination Agent',
  'Bill of Lading Number',
  'Bill of Lading No',
  'PLMAAJEA',
  'B/EXP',
  'FRESA DEMO',
  'Printed',
  'Shipper',
  'Notify',
];
for (const t of texts) {
  const [str, x, y, size] = t;
  if (interesting.some((k) => String(str).includes(k) || new RegExp(k, 'i').test(String(str)))) {
    console.log(`${y}\t${x}\t${size}\t${str}`);
  }
}
console.log('\n--- all texts y<60 ---');
for (const t of texts.filter((t) => t[2] < 60)) {
  console.log(`${t[2]}\t${t[1]}\t${t[3]}\t${t[0]}`);
}
