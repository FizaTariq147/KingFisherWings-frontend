const { readFileSync } = require('fs');
const { getDocument } = require('pdfjs-dist/legacy/build/pdf.mjs');
(async()=>{
  const pin = await getDocument({data:new Uint8Array(readFileSync('D:/KingFisherWings-frontend/reports/references/files/hawb-draft-report-format-1.pdf'))}).promise;
  console.log('PIN pages', pin.numPages);
  const p1 = await pin.getPage(1);
  console.log('PIN p1 view', p1.view);
  await pin.destroy();
})();
const text = readFileSync('D:/KingFisherWings-frontend/src/features/reports/templates/official/measuredFaces.generated.ts','utf8');
const idx = text.indexOf('"code":"HAWB_DRAFT_REPORT_FORMAT_1"');
const slice = text.slice(idx, idx+500);
console.log(slice);
const m = slice.match(/"pageCount":(\d+)/);
console.log('pageCount', m&&m[1]);
