import fs from 'node:fs';

const s = fs.readFileSync(
  'src/features/reports/templates/official/measuredFaces.generated.ts',
  'utf8',
);

function extractFace(code) {
  const marker = `"code":"${code}"`;
  const i = s.indexOf(marker);
  if (i < 0) throw new Error('missing ' + code);
  const start = s.lastIndexOf('{', i);
  let depth = 0;
  let end = start;
  for (let p = start; p < s.length; p++) {
    const ch = s[p];
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) {
        end = p + 1;
        break;
      }
    }
  }
  return JSON.parse(s.slice(start, end));
}

for (const code of [
  'INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA',
  'INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA',
  'INVOICE_REPORT_FORMAT_4_STANDARD_TAX_INVOICE',
]) {
  const obj = extractFace(code);
  console.log('\n===', code, '===');
  console.log(
    JSON.stringify(
      {
        rotateDeg: obj.rotateDeg ?? 0,
        w: obj.widthPt,
        h: obj.heightPt,
        ref: obj.referenceFile,
        fieldSlots: obj.fieldSlots,
      },
      null,
      2,
    ),
  );
}

const f1 = extractFace('INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA');
const bands = [
  { name: 'billTo/invoice', y: 741.1 },
  { name: 'shipper/due', y: 685.7 },
  { name: 'consignee/job', y: 675.5 },
  { name: 'etd', y: 624.6 },
  { name: 'narration/eta', y: 614.5 },
];
for (const band of bands) {
  const runs = f1.pages[0].texts.filter((t) => Math.abs((t[2] || 0) - band.y) <= 1.5);
  console.log('\n--', band.name, '--');
  for (const t of runs.sort((a, b) => a[1] - b[1])) {
    console.log(JSON.stringify(t));
  }
}
