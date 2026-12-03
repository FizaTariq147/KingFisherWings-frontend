const fs = require('fs');

function extractObject(file, code) {
  const s = fs.readFileSync(file, 'utf8');
  const needle = `"code":"${code}"`;
  const idx = s.indexOf(needle);
  if (idx < 0) return null;
  let depth = 0;
  let start = -1;
  for (let i = idx; i >= 0; i--) {
    if (s[i] === '}') depth++;
    else if (s[i] === '{') {
      depth--;
      if (depth === -1) {
        start = i;
        break;
      }
    }
  }
  depth = 0;
  let end = -1;
  for (let i = start; i < s.length; i++) {
    if (s[i] === '{') depth++;
    else if (s[i] === '}') {
      depth--;
      if (depth === 0) {
        end = i + 1;
        break;
      }
    }
  }
  return JSON.parse(s.slice(start, end));
}

const base = 'd:/KingFisherWings-frontend/src/features/reports/templates/official/';
const codes = [
  'HBL_DRAFT_REPORT_FORMAT_134',
  'HBL_DRAFT_REPORT_FORMAT_130',
  'HBL_DRAFT_REPORT_FORMAT_132',
  'HBL_DRAFT_REPORT_FORMAT_129',
  'HBL_DRAFT_REPORT_FORMAT_128',
  'HBL_DRAFT_REPORT_FORMAT_89',
];

for (const code of codes) {
  const measured = extractObject(base + 'measuredFaces.generated.ts', code);
  const branding = extractObject(base + 'brandingSlots.generated.ts', code);
  console.log(
    JSON.stringify(
      {
        code,
        measured: measured
          ? {
              referenceFile: measured.referenceFile,
              pageCount: measured.pageCount,
              widthPt: measured.widthPt,
              heightPt: measured.heightPt,
              branding: measured.branding,
              fieldSlots: measured.fieldSlots,
            }
          : null,
        brandingSlots: branding,
      },
      null,
      2,
    ),
  );
}