const { readFileSync } = require('fs');
const { getDocument } = require('pdfjs-dist/legacy/build/pdf.mjs');
async function dump(path, label) {
  const data = new Uint8Array(readFileSync(path));
  const doc = await getDocument({ data }).promise;
  const page = await doc.getPage(1);
  const c = await page.getTextContent();
  const items = c.items.filter(i=>i.str&&i.str.trim()).map(i=>({str:i.str,x:+i.transform[4].toFixed(1),y:+i.transform[5].toFixed(1),w:+(i.width||0).toFixed(1)}));
  items.sort((a,b)=>b.y-a.y||a.x-b.x);
  console.log('===', label, '===');
  // truncated-looking lines
  for (const it of items) {
    if (/…$|\.\.\.$|pro$|ROUN$|SIGNAL|ABOUT|properly|SHIPPER S|CARRIER S|NEAR A2B|MAKTHOOM|certifies|STC|PAPER|NEELANKARAI|AL NABHA/i.test(it.str) || (it.str.length>40 && it.y>650) || (it.y>150 && it.y<170 && it.x>200)) {
      console.log(String(it.y).padStart(6), String(it.x).padStart(6), JSON.stringify(it.str));
    }
  }
  await doc.destroy();
}
(async()=>{
  await dump('D:/KingFisherWings-frontend/reports/references/files/hawb-draft-report-format.pdf','PIN');
  await dump('D:/KingFisherWings-frontend/tools/tmp-hawb-draft/system.pdf','SYSTEM');
})();
