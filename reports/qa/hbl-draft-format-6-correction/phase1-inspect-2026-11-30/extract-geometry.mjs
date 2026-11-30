import fs from 'node:fs';

function extractCodeObject(src, code) {
  const marker = `"code":"${code}"`;
  const i = src.indexOf(marker);
  if (i < 0) return null;
  let start = i;
  while (start > 0 && src[start] !== '{') start -= 1;
  let depth = 0;
  let end = start;
  for (; end < src.length; end += 1) {
    const ch = src[end];
    if (ch === '{') depth += 1;
    else if (ch === '}') {
      depth -= 1;
      if (depth === 0) {
        end += 1;
        break;
      }
    }
  }
  return JSON.parse(src.slice(start, end));
}

const faceSrc = fs.readFileSync(
  'd:/KingFisherWings-frontend/src/features/reports/templates/official/measuredFaces.generated.ts',
  'utf8',
);
const brandSrc = fs.readFileSync(
  'd:/KingFisherWings-frontend/src/features/reports/templates/official/brandingSlots.generated.ts',
  'utf8',
);

const face = extractCodeObject(faceSrc, 'HBL_DRAFT_REPORT_FORMAT_6');
const slots = extractCodeObject(brandSrc, 'HBL_DRAFT_REPORT_FORMAT_6');
if (!face) {
  console.error('face missing');
  process.exit(1);
}
const p = face.pages[0];
const w = face.widthPt;
const h = face.heightPt;

const longH = (p.lines || [])
  .filter((l) => Math.abs(l[1] - l[3]) < 0.75 && Math.abs(l[2] - l[0]) > w * 0.55)
  .map((l) => ({
    y: +((l[1] + l[3]) / 2).toFixed(2),
    x1: +Math.min(l[0], l[2]).toFixed(2),
    x2: +Math.max(l[0], l[2]).toFixed(2),
    th: l[7],
  }))
  .sort((a, b) => b.y - a.y);

const longV = (p.lines || [])
  .filter((l) => Math.abs(l[0] - l[2]) < 0.75 && Math.abs(l[3] - l[1]) > h * 0.45)
  .map((l) => ({
    x: +((l[0] + l[2]) / 2).toFixed(2),
    y1: +Math.min(l[1], l[3]).toFixed(2),
    y2: +Math.max(l[1], l[3]).toFixed(2),
    th: l[7],
  }))
  .sort((a, b) => a.x - b.x);

// Relaxed verticals for short outer sides
const edgeV = (p.lines || [])
  .filter((l) => Math.abs(l[0] - l[2]) < 0.75 && Math.abs(l[3] - l[1]) > h * 0.2)
  .map((l) => ({
    x: +((l[0] + l[2]) / 2).toFixed(2),
    y1: +Math.min(l[1], l[3]).toFixed(2),
    y2: +Math.max(l[1], l[3]).toFixed(2),
    th: l[7],
    len: +Math.abs(l[3] - l[1]).toFixed(2),
  }))
  .sort((a, b) => a.x - b.x);

const top = longH[0] || null;
const bottom = longH[longH.length - 1] || null;
const left = longV[0] || edgeV[0] || null;
const right = longV[longV.length - 1] || edgeV[edgeV.length - 1] || null;

const out = {
  size: { w: face.widthPt, h: face.heightPt, pages: face.pages.length },
  longHCount: longH.length,
  longVCount: longV.length,
  edgeVCount: edgeV.length,
  frame: {
    left: left?.x ?? null,
    right: right?.x ?? null,
    top: top?.y ?? null,
    bottom: bottom?.y ?? null,
    bottomTh: bottom?.th ?? null,
    topTh: top?.th ?? null,
  },
  nearBottomH: longH.filter((l) => l.y < 80),
  top2: longH.slice(0, 2),
  bottom5: longH.slice(-5),
  longV,
  edgeVSample: [...edgeV.slice(0, 4), ...edgeV.slice(-4)],
  footerTexts: (p.texts || [])
    .filter((t) => t[2] < 55)
    .map((t) => ({
      t: String(t[0]).slice(0, 48),
      x: +t[1].toFixed(1),
      y: +t[2].toFixed(1),
      s: t[3],
    })),
  cargoTexts: (p.texts || [])
    .filter((t) => t[2] > 400 && t[2] < 520)
    .map((t) => ({
      t: String(t[0]).slice(0, 56),
      x: +t[1].toFixed(1),
      y: +t[2].toFixed(1),
      s: t[3],
    })),
  branding: slots
    ? {
        footer: slots.footer,
        logo: slots.logo,
        issuerCompany: slots.issuerCompany,
        issuerAddressLines: slots.issuerAddressLines,
        preparedByValue: slots.preparedByValue,
        signatureBy: slots.signatureBy,
        headerBand: slots.headerBand,
      }
    : null,
};

fs.writeFileSync(
  new URL('./GEOMETRY.json', import.meta.url),
  JSON.stringify(out, null, 2),
);
console.log(JSON.stringify(out, null, 2));
