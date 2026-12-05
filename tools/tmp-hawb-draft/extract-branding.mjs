import { readFileSync, writeFileSync } from 'node:fs';

const branding = readFileSync(
  'src/features/reports/templates/official/brandingSlots.generated.ts',
  'utf8',
);
const face = readFileSync(
  'src/features/reports/templates/official/measuredFaces.generated.ts',
  'utf8',
);

function extractObject(src, code) {
  const needle = `"code":"${code}"`;
  const start = src.indexOf(needle);
  if (start < 0) return null;
  // walk back to {
  let i = start;
  while (i > 0 && src[i] !== '{') i--;
  let depth = 0;
  for (let j = i; j < src.length; j++) {
    if (src[j] === '{') depth++;
    else if (src[j] === '}') {
      depth--;
      if (depth === 0) {
        const raw = src.slice(i, j + 1);
        try {
          return JSON.parse(raw);
        } catch (e) {
          return { parseError: String(e), raw: raw.slice(0, 2000) };
        }
      }
    }
  }
  return null;
}

const slots = extractObject(branding, 'HAWB_DRAFT_REPORT_FORMAT');
const measured = extractObject(face, 'HAWB_DRAFT_REPORT_FORMAT');

const summary = {
  branding: slots,
  measured: measured
    ? {
        code: measured.code,
        widthPt: measured.widthPt,
        heightPt: measured.heightPt,
        pageCount: measured.pageCount,
        branding: measured.branding,
        fieldSlots: measured.fieldSlots,
        textSample: (measured.pages?.[0]?.texts || [])
          .filter((t) => {
            const s = String(t[0] || '');
            return /176|MAA|Shipper|Consignee|Agent|EMIRATES|CHENNAI|PAPER|CTN|FRESA|Executed|HOUSE|Issued|PP|EK9876|BABU|AL NASER|0\.00|Signature|Powered/i.test(
              s,
            );
          })
          .map((t) => ({ t: t[0], x: t[1], y: t[2], size: t[3] })),
        images: measured.pages?.[0]?.images || measured.pages?.[0]?.imgs || null,
        imageKeys: measured.pages?.[0] ? Object.keys(measured.pages[0]) : [],
      }
    : null,
};

writeFileSync(
  'tools/tmp-hawb-draft/branding-face.json',
  JSON.stringify(summary, null, 2),
);
console.log(JSON.stringify(summary, null, 2).slice(0, 8000));
