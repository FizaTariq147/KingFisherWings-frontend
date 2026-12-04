import fs from 'node:fs';

function extractObject(source, needle) {
  const i = source.indexOf(needle);
  if (i < 0) throw new Error(`missing ${needle}`);
  const start = source.lastIndexOf('{', i);
  let depth = 0;
  for (let j = start; j < source.length; j++) {
    if (source[j] === '{') depth++;
    else if (source[j] === '}') {
      depth--;
      if (depth === 0) return JSON.parse(source.slice(start, j + 1));
    }
  }
  throw new Error('unbalanced');
}

const faceSrc = fs.readFileSync(
  'src/features/reports/templates/official/measuredFaces.generated.ts',
  'utf8',
);
const face = extractObject(
  faceSrc,
  '"code":"INVOICE_REPORT_FORMAT_9_STANDARD_INVOICE_USA"',
);
console.log('pageCount', face.pageCount, 'w', face.widthPt, 'h', face.heightPt);
console.log('fieldSlots', JSON.stringify(face.fieldSlots, null, 2));
console.log('branding', JSON.stringify(face.branding));
const texts = face.pages[0].texts;
const band = texts
  .filter((t) => t[2] >= 650 && t[2] <= 720)
  .sort((a, b) => b[2] - a[2] || a[1] - b[1]);
console.log('FACE band count', band.length);
for (const t of band) {
  console.log(JSON.stringify(t[0]).padEnd(52), t[1], t[2]);
}

const slotSrc = fs.readFileSync(
  'src/features/reports/templates/official/brandingSlots.generated.ts',
  'utf8',
);
const raw = extractObject(
  slotSrc,
  '"code":"INVOICE_REPORT_FORMAT_9_STANDARD_INVOICE_USA"',
);
console.log('\nRAW SLOTS logo/companyWipes/footer:');
console.log(
  JSON.stringify(
    {
      logo: raw.logo,
      company: raw.company,
      addressLines: raw.addressLines,
      companyWipes: raw.companyWipes,
      headerBand: raw.headerBand,
      footer: raw.footer,
    },
    null,
    2,
  ),
);
