// Render system page to PNG and check label region - use pdfjs + canvas if available
const { readFileSync, writeFileSync, mkdirSync } = require('fs');
const { getDocument } = require('pdfjs-dist/legacy/build/pdf.mjs');
(async()=>{
  // List ALL text near Declared / Airport / Issuing that might be partial glyphs
  const doc = await getDocument({data:new Uint8Array(readFileSync('D:/KingFisherWings-frontend/tools/tmp-hawb-draft/system.pdf'))}).promise;
  const page = await doc.getPage(1);
  const c = await page.getTextContent();
  const items = c.items.filter(i=>i.str).map(i=>({str:i.str,x:+i.transform[4].toFixed(1),y:+i.transform[5].toFixed(1),w:+(i.width||0).toFixed(1),h:+Math.hypot(i.transform[0],i.transform[1]).toFixed(2)}));
  // Check if Declared labels are single runs or broken
  const band = items.filter(i=>i.y>=505 && i.y<=540).sort((a,b)=>a.x-b.x||b.y-a.y);
  console.log('band 505-540');
  for (const it of band) console.log(it.y, it.x, it.w, it.h, JSON.stringify(it.str));
  console.log('--- agent band ---');
  const agent = items.filter(i=>i.y>=610 && i.y<=635).sort((a,b)=>a.x-b.x);
  for (const it of agent) console.log(it.y, it.x, it.w, JSON.stringify(it.str));
  await doc.destroy();
})();
