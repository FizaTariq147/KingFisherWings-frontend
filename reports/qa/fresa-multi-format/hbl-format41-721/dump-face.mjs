import fs from 'fs';

const outDir = 'reports/qa/fresa-multi-format/hbl-format41-721';
fs.mkdirSync(outDir, { recursive: true });

const faces = fs.readFileSync(
  'src/features/reports/templates/official/measuredFaces.generated.ts',
  'utf8',
);
const brand = fs.readFileSync(
  'src/features/reports/templates/official/brandingSlots.generated.ts',
  'utf8',
);

function extractObj(src, code) {
  const marker = `"code":"${code}"`;
  const i = src.indexOf(marker);
  if (i < 0) return null;
  let start = i;
  while (start > 0 && src[start] !== '{') start--;
  let depth = 0;
  let end = start;
  for (; end < src.length; end++) {
    const c = src[end];
    if (c === '{') depth++;
    else if (c === '}') {
      depth--;
      if (depth === 0) {
        end++;
        break;
      }
    }
  }
  return JSON.parse(src.slice(start, end));
}

const code = 'HBL_DRAFT_REPORT_FORMAT_41';
const face = extractObj(faces, code);
const slots = extractObj(brand, code);

fs.writeFileSync(
  `${outDir}/FACE.json`,
  JSON.stringify(
    {
      code: face.code,
      pageCount: face.pageCount,
      widthPt: face.widthPt,
      heightPt: face.heightPt,
      branding: face.branding,
      fieldSlots: face.fieldSlots,
      page0: {
        lines: face.pages[0].lines?.length,
        rects: face.pages[0].rects?.length,
        texts: face.pages[0].texts?.length,
      },
    },
    null,
    2,
  ),
);
fs.writeFileSync(`${outDir}/BRANDING_RAW.json`, JSON.stringify(slots, null, 2));

console.log(
  'face',
  face.widthPt,
  face.heightPt,
  face.pageCount,
  'fields',
  face.fieldSlots?.length,
  'texts',
  face.pages[0].texts?.length,
  'lines',
  face.pages[0].lines?.length,
);
console.log('branding logo', slots.logo);
console.log('company', slots.company);
console.log('addressLines count', slots.addressLines?.length);
console.log(JSON.stringify(slots.addressLines?.slice(0, 6), null, 2));
console.log('companyWipes', slots.companyWipes?.length);
console.log('signatureBy', slots.signatureBy);
console.log('footer', slots.footer);
console.log('issuerCompany', slots.issuerCompany);

const texts = (face.pages[0].texts || [])
  .map((t) => ({
    t: t[0],
    x: +Number(t[1]).toFixed(1),
    y: +Number(t[2]).toFixed(1),
    s: +Number(t[3]).toFixed(1),
    bold: !!t[4],
  }))
  .sort((a, b) => b.y - a.y || a.x - b.x);
fs.writeFileSync(`${outDir}/FACE_TEXTS.json`, JSON.stringify(texts, null, 2));

const interesting =
  /DRAFT|Shipper|Consignee|Notify|Delivery|Bill of|B\/L|Agent|Received|For and|FRESA|Place of|Vessel|Freight|OCEAN|Prepaid|Collect|As agents|Issued|combined|on behalf|AUTHORISED|Total amount|Gross|Measur/i;
console.log(
  texts
    .filter((t) => interesting.test(t.t))
    .map((t) => `${t.y} ${t.x} s${t.s} | ${t.t}`)
    .join('\n'),
);

const lines = face.pages[0].lines || [];
const hs = [];
const vs = [];
for (const L of lines) {
  const [x1, y1, x2, y2] = L;
  if (Math.abs(y1 - y2) < 0.8) hs.push(+((y1 + y2) / 2).toFixed(1));
  if (Math.abs(x1 - x2) < 0.8) vs.push(+((x1 + x2) / 2).toFixed(1));
}
const uniq = (a) => [...new Set(a.map((n) => +n.toFixed(1)))].sort((x, y) => x - y);
console.log('FACE H', uniq(hs).reverse().join(', '));
console.log('FACE V', uniq(vs).join(', '));
fs.writeFileSync(`${outDir}/FACE_LINES.json`, JSON.stringify(lines, null, 2));
