const { readFileSync } = require('fs');
const { getDocument } = require('pdfjs-dist/legacy/build/pdf.mjs');

async function dump(path, label, pageNo=1) {
  const data = new Uint8Array(readFileSync(path));
  const doc = await getDocument({ data }).promise;
  console.log('===', label, 'pages', doc.numPages, 'page', pageNo, '===');
  const page = await doc.getPage(pageNo);
  const c = await page.getTextContent();
  const items = c.items.filter(i=>i.str&&i.str.trim()).map(i=>({str:i.str,x:+i.transform[4].toFixed(1),y:+i.transform[5].toFixed(1)}));
  items.sort((a,b)=>b.y-a.y||a.x-b.x);
  const interesting = items.filter(i=>i.y>500||i.y<130||/CTN|PP|EK|ABU|CHENNAI|176|Zoyan|STC|PAPER|DXB|AUH|ABP|NOTICE|CONDITIONS|FRESA/i.test(i.str));
  for (const it of interesting.slice(0,80)) {
    console.log(String(it.y).padStart(6), String(it.x).padStart(6), JSON.stringify(it.str));
  }
  await doc.destroy();
}

(async()=>{
  await dump('D:/KingFisherWings-frontend/reports/references/files/hawb-draft-report-format.pdf','PIN');
  await dump('D:/KingFisherWings-frontend/tools/tmp-hawb-draft/system.pdf','SYSTEM');
  await dump('D:/KingFisherWings-frontend/tools/tmp-hawb-draft/live-zoyan.pdf','LIVE');
  await dump('D:/KingFisherWings-frontend/tools/tmp-hawb-draft/live-zoyan.pdf','LIVE-T&C',2);
})().catch(e=>{console.error(e);process.exit(1);});
