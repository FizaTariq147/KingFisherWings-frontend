import { readFileSync, readdirSync } from 'node:fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const codes = [
  'PROFORMA_INVOICE_ALL_CHARGES_REPORT_FORMAT',
  'PROFORMA_INVOICE_REPORT_FORMAT_1_PROFORMA_INVOICE_ALL_CHARGES',
  'PROFORMA_INVOICE_REPORT_FORMAT_2_PROFORMA_INVOICE_ALL_CHARGES',
  'LEFTOVER_PROFORMA_INVOICE_FORMAT_1',
];

const raw = readFileSync(
  'src/features/reports/templates/official/brandingSlots.generated.ts',
  'utf8',
);

function extractSlots(code) {
  const needle = `"code":"${code}"`;
  const i = raw.indexOf(needle);
  if (i < 0) return null;
  const start = raw.lastIndexOf('{', i);
  let depth = 0;
  let end = start;
  for (let p = start; p < raw.length; p++) {
    const c = raw[p];
    if (c === '{') depth++;
    else if (c === '}') {
      depth--;
      if (depth === 0) {
        end = p + 1;
        break;
      }
    }
  }
  return JSON.parse(raw.slice(start, end));
}

for (const code of codes) {
  const slots = extractSlots(code);
  console.log('\n===', code, '===');
  if (!slots) {
    console.log('no slots');
    continue;
  }
  console.log(
    JSON.stringify(
      {
        logo: slots.logo,
        company: slots.company,
        addressLines: (slots.addressLines || []).map((a) => ({
          x: a.x,
          y: a.y,
          w: a.width,
          size: a.size,
        })),
        wipeCount: (slots.companyWipes || []).length,
        wipeMinY: Math.min(...(slots.companyWipes || []).map((w) => w.y), 9999),
      },
      null,
      2,
    ),
  );
}

// Also search face texts for PAPER CUPS
const faceRaw = readFileSync(
  'src/features/reports/templates/official/measuredFaces.generated.ts',
  'utf8',
);
const idx = faceRaw.indexOf('PAPER CUPS');
console.log('\nPAPER CUPS in faces at', idx);
if (idx > 0) {
  const around = faceRaw.slice(Math.max(0, idx - 400), idx + 80);
  const codeMatch = around.match(/"code":"([^"]+)"/g);
  console.log('nearby codes', codeMatch?.slice(-3));
}
