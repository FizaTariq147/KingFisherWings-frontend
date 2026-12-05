const { readFileSync } = require('fs');
const { getDocument } = require('pdfjs-dist/legacy/build/pdf.mjs');
async function dump(path, label) {
  const data = new Uint8Array(readFileSync(path));
  const doc = await getDocument({ data }).promise;
  const page = await doc.getPage(1);
  const c = await page.getTextContent();
  const items = c.items.filter(i=>i.str&&i.str.trim()).map(i=>({
    str:i.str,
    x:+i.transform[4].toFixed(1),
    y:+i.transform[5].toFixed(1),
    s:+Math.hypot(i.transform[0],i.transform[1]).toFixed(2)
  }));
  items.sort((a,b)=>b.y-a.y||a.x-b.x);
  console.log('===', label, '===');
  const re = /Issuing|Declared|Airport of Dest|Agent Name|Carriage|Customs|Destination|Carrier'/i;
  for (const it of items.filter(i=>re.test(i.str) || (i.y>500 && i.y<640 && i.s<=8))) {
    console.log(String(it.y).padStart(6), String(it.x).padStart(6), String(it.s).padStart(5), JSON.stringify(it.str));
  }
  await doc.destroy();
}
(async()=>{
  await dump('D:/KingFisherWings-frontend/reports/references/files/hawb-draft-report-format.pdf','PIN');
  await dump('D:/KingFisherWings-frontend/tools/tmp-hawb-draft/system.pdf','SYSTEM');
})();
