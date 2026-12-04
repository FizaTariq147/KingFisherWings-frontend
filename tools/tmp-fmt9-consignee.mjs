import fs from 'node:fs';

function extractObject(source, needle) {
  const i = source.indexOf(needle);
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

const face = extractObject(
  fs.readFileSync(
    'src/features/reports/templates/official/measuredFaces.generated.ts',
    'utf8',
  ),
  '"code":"INVOICE_REPORT_FORMAT_9_STANDARD_INVOICE_USA"',
);
const texts = face.pages[0].texts;
const fre = texts.filter((t) => /FRESA|DEMO DUBAI|COMPANY LIMITED/i.test(String(t[0])));
console.log('FRESA runs in face:', fre.length);
for (const t of fre) console.log(JSON.stringify(t[0]), t[1], t[2]);

const thank = texts.filter((t) => /THANK YOU|computer generated/i.test(String(t[0])));
console.log('\nFOOTER BODY in face:');
for (const t of thank) console.log(JSON.stringify(t[0]), t[1], t[2]);

const telex = texts.filter((t) => /Telex Released/i.test(String(t[0])));
console.log('\nTELEX in face:');
for (const t of telex) console.log(JSON.stringify(t[0]), 'len', String(t[0]).length, t[1], t[2]);

console.log('\nheight*0.78=', face.heightPt * 0.78, 'width*0.42=', face.widthPt * 0.42);
