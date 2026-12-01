import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
// Load via vitest-transpiled path is hard; instead parse generated TS as JSON-ish via dynamic import of built face is not available.
// Use a tiny inline: read brandingSlots.generated and measuredFaces.generated with regex extract.

const root = path.resolve('src/features/reports/templates/official');
const facesSrc = fs.readFileSync(path.join(root, 'measuredFaces.generated.ts'), 'utf8');
const slotsSrc = fs.readFileSync(path.join(root, 'brandingSlots.generated.ts'), 'utf8');

function extractObject(src, code) {
  const marker = `"code":"${code}"`;
  const i = src.indexOf(marker);
  if (i < 0) return null;
  // walk back to nearest {
  let start = i;
  while (start > 0 && src[start] !== '{') start -= 1;
  let depth = 0;
  for (let j = start; j < src.length; j++) {
    if (src[j] === '{') depth++;
    else if (src[j] === '}') {
      depth--;
      if (depth === 0) {
        const raw = src.slice(start, j + 1);
        try {
          return JSON.parse(raw);
        } catch {
          return raw.slice(0, 2000);
        }
      }
    }
  }
  return null;
}

const code = 'HBL_DRAFT_REPORT_FORMAT_60';
const face = extractObject(facesSrc, code);
const slots = extractObject(slotsSrc, code);
fs.writeFileSync(
  'reports/qa/fresa-multi-format/hbl-format60-881/_face60.json',
  typeof face === 'string' ? face : JSON.stringify(face, null, 2),
);
fs.writeFileSync(
  'reports/qa/fresa-multi-format/hbl-format60-881/_slots60.json',
  typeof slots === 'string' ? slots : JSON.stringify(slots, null, 2),
);
console.log('face keys', face && typeof face === 'object' ? Object.keys(face) : typeof face);
console.log('pageCount', face?.pageCount, 'w', face?.widthPt, 'h', face?.heightPt);
console.log('fieldSlots', face?.fieldSlots);
console.log('logo', slots?.logo);
console.log('company', slots?.company);
console.log('addressLines', slots?.addressLines?.slice?.(0, 6));
console.log('issuerCompany', slots?.issuerCompany);
console.log('signatureBy', slots?.signatureBy);
console.log('footer', slots?.footer);
if (face?.pages?.[0]?.texts) {
  const texts = face.pages[0].texts.filter((t) =>
    /DRAFT|Reference|Bill of Lading|Delivery|Shipper|Consignee|Notify|Received|By |FRESA|PLMAA|Place of Issue|Date of Issue/i.test(
      String(t[0] || ''),
    ),
  );
  console.log('key texts', texts.slice(0, 40));
  console.log('line count', face.pages[0].lines?.length);
}
