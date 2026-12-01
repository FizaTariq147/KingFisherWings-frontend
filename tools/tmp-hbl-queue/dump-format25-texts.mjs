import fs from 'node:fs';

const face = JSON.parse(
  fs.readFileSync(
    'tools/tmp-hbl-queue/HBL_DRAFT_REPORT_FORMAT_25.face.json',
    'utf8',
  ),
);
const texts = face.pages[0].texts || [];
// format: [text, x, y, size, flag]
const interesting = texts.filter((t) =>
  /BOOKING|BILL OF LADING|PLACE AND DATE|FREIGHT PAYABLE|ORIGINAL|DELIVERY AGENT|EXPORT|FORWARDING|DRAFT|FRESA|TOTAL|PREPAID|COLLECT|PARTICULARS|SHIPPER|Issued|POINT|ORIGIN|ALSO NOTIFY|TYPE OF MOVEMENT|MERCHANTS|IN WITNESS|Received|DATE|SHIPPED/i.test(
    String(t[0] || ''),
  ),
);
console.log('=== KEY TEXTS ===');
for (const t of interesting) {
  console.log(
    `${Number(t[1]).toFixed(1)},${Number(t[2]).toFixed(1)} s=${t[3]} "${t[0]}"`,
  );
}

console.log('\n=== ALL TEXTS y>700 ===');
for (const t of texts.filter((t) => t[2] > 700).sort((a, b) => b[2] - a[2] || a[1] - b[1])) {
  console.log(
    `${Number(t[1]).toFixed(1)},${Number(t[2]).toFixed(1)} s=${t[3]} "${t[0]}"`,
  );
}

console.log('\n=== ALL TEXTS y 480-600 ===');
for (const t of texts
  .filter((t) => t[2] >= 480 && t[2] <= 600)
  .sort((a, b) => b[2] - a[2] || a[1] - b[1])) {
  console.log(
    `${Number(t[1]).toFixed(1)},${Number(t[2]).toFixed(1)} s=${t[3]} "${t[0]}"`,
  );
}

console.log('\n=== ALL TEXTS y < 120 ===');
for (const t of texts
  .filter((t) => t[2] < 120)
  .sort((a, b) => b[2] - a[2] || a[1] - b[1])) {
  console.log(
    `${Number(t[1]).toFixed(1)},${Number(t[2]).toFixed(1)} s=${t[3]} "${t[0]}"`,
  );
}

const slots = JSON.parse(
  fs.readFileSync(
    'tools/tmp-hbl-queue/HBL_DRAFT_REPORT_FORMAT_25.slots.json',
    'utf8',
  ),
);
console.log('\n=== SLOTS FULL ===');
console.log(JSON.stringify(slots, null, 2));
