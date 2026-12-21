import { readFileSync } from 'fs';

const codes = [
  'INVOICE_REPORT_FORMAT_11_STANDARD_INVOICE_LAND',
  'INVOICE_REPORT_FORMAT_12_STANDARD_INVOICE_PREPRINTED',
  'INVOICE_REPORT_FORMAT_13_STANDARD_INVOICE_USA',
  'INVOICE_REPORT_FORMAT_14_INVOICE',
  'INVOICE_REPORT_FORMAT_15_INVOICE_FCY',
  'INVOICE_REPORT_FORMAT_16_STANDARD_TAX_INVOICE_PREPRINTED',
  'INVOICE_REPORT_FORMAT_17_INVOICE_JASPER',
  'INVOICE_REPORT_FORMAT_18_LAND_FREIGHT_TRANSPORTATION_INVOICE',
  'INVOICE_REPORT_FORMAT_19_DEBIT_NOTE_VIETNAM',
];

const s = readFileSync(
  'src/features/reports/templates/official/measuredFaces.generated.ts',
  'utf8',
);

function extractObject(src, startIdx) {
  // startIdx points at the `{` of the face object (or nearby). Find nearest `{` before code.
  let i = startIdx;
  while (i > 0 && src[i] !== '{') i -= 1;
  let depth = 0;
  for (let j = i; j < src.length; j++) {
    const c = src[j];
    if (c === '{') depth += 1;
    else if (c === '}') {
      depth -= 1;
      if (depth === 0) return src.slice(i, j + 1);
    }
  }
  return null;
}

for (const code of codes) {
  const marker = `"code":"${code}"`;
  const idx = s.indexOf(marker);
  if (idx < 0) {
    console.log(code, 'MISSING FACE');
    continue;
  }
  const objStr = extractObject(s, idx);
  if (!objStr) {
    console.log(code, 'NO OBJECT');
    continue;
  }
  let face;
  try {
    face = JSON.parse(objStr);
  } catch (e) {
    // generated file may have unquoted keys? It's JSON inside TS array — should be valid JSON objects.
    console.log(code, 'PARSE', e.message, 'len', objStr.length);
    continue;
  }
  const page = face.pages?.[0];
  const texts = page?.texts || [];
  const chargeHeaders = texts
    .filter((t) =>
      /Charges|PARTICULARS|Particulars|Description of Charges|Charge Description|Charge Name|^Description$/i.test(
        String(t[0] || '').trim(),
      ),
    )
    .slice(0, 10)
    .map((t) => `${JSON.stringify(t[0])}@${Number(t[1]).toFixed(1)},${Number(t[2]).toFixed(1)}`);
  const demo = texts
    .filter((t) =>
      /FREIGHT|THC|HANDLING|DOCUMENT|DELIVER|OCEAN|AIR\s*FREIGHT|CHARGES|FEE|TRANSPORT/i.test(
        String(t[0] || ''),
      ),
    )
    .slice(0, 8)
    .map((t) => String(t[0]).slice(0, 48));
  console.log('\n' + code);
  console.log(
    '  size',
    face.widthPt,
    'x',
    face.heightPt,
    'rot',
    face.rotateDeg || 0,
    'texts',
    texts.length,
    'lines',
    (page?.lines || []).length,
  );
  console.log('  chargeHeaders', chargeHeaders.join(' | ') || '(none)');
  console.log('  demo', demo.join(' | ') || '(none)');
}
