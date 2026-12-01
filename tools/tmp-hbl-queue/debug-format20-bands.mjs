import fs from 'node:fs';

const face = JSON.parse(
  fs.readFileSync('tools/tmp-hbl-queue/FG_HBL_FORMAT_20.face.json', 'utf8'),
);
const facePage = face.pages[0];
const HBL_PARTY_KEYS = ['shipper', 'consignee', 'notify'];
const anchors = [];
for (const run of facePage.texts) {
  if (
    /^(Shipper|Consignee|Notify)/i.test(String(run[0] || '')) &&
    (run[1] || 0) < face.widthPt * 0.45
  ) {
    anchors.push({ y: run[2] || 0, t: String(run[0]).slice(0, 40) });
  }
}
for (const slot of face.fieldSlots || []) {
  if (HBL_PARTY_KEYS.includes(slot.key)) {
    anchors.push({ y: slot.y, t: `slot:${slot.key}` });
  }
}
console.log('anchors', anchors);
const tops = [...new Set(anchors.map((a) => Math.round(a.y * 10) / 10))].sort(
  (a, b) => b - a,
);
console.log('tops', tops);
const bands = [];
for (let i = 0; i < tops.length; i++) {
  const topY = tops[i] + 2;
  const next = tops[i + 1];
  const bottomY = next != null ? next + 2 : tops[i] - 95;
  bands.push({ topY, bottomY: Math.min(bottomY, tops[i] - 8) });
}
console.log('bands', bands);

const checks = [
  ['Type of Service', 22, 189.5],
  ['Place of Issue of B/L', 162, 189.5],
  ['Number & Sequence of Original B(s)/L', 22, 161.5],
  ['Date of Issue of B/L', 162, 160.5],
  ['0 (ZERO)', 22, 147.5],
  ['Freight Terms', 22, 131.5],
  ['FCL', 22, 175.5],
];
for (const [text, x, y] of checks) {
  const inBand =
    x < face.widthPt * 0.48 &&
    bands.some((b) => y < b.topY && y > b.bottomY);
  console.log(text, 'inBand=', inBand);
}
