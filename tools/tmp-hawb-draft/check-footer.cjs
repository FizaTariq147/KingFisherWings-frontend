const { readFileSync } = require('fs');
const { getDocument } = require('pdfjs-dist/legacy/build/pdf.mjs');
(async()=>{
  for (const [label,path] of [['SYS','D:/KingFisherWings-frontend/tools/tmp-hawb-draft/system.pdf'],['LIVE','D:/KingFisherWings-frontend/tools/tmp-hawb-draft/live-zoyan.pdf']]) {
    const doc = await getDocument({data:new Uint8Array(readFileSync(path))}).promise;
    const page = await doc.getPage(1);
    const c = await page.getTextContent();
    const items = c.items.filter(i=>i.str&&i.str.trim()).map(i=>({str:i.str,x:+i.transform[4].toFixed(1),y:+i.transform[5].toFixed(1)}));
    const bottom = items.filter(i=>i.y<50).sort((a,b)=>b.y-a.y||a.x-b.x);
    const to = items.filter(i=>Math.abs(i.y-521.9)<1);
    const place = items.filter(i=>Math.abs(i.y-66.9)<1);
    console.log(label,'bottom', bottom.map(i=>i.str+'@'+i.x));
    console.log(label,'to', to.map(i=>i.str+'@'+i.x));
    console.log(label,'place', place.map(i=>i.str+'@'+i.x));
    await doc.destroy();
  }
})();
