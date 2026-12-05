const { readFileSync } = require('fs');
const { getDocument } = require('pdfjs-dist/legacy/build/pdf.mjs');
(async()=>{
  // Compare pin vs system glyph-by-glyph for the suspect labels - character widths
  for (const [label,path] of [['PIN','D:/KingFisherWings-frontend/reports/references/files/hawb-draft-report-format.pdf'],['SYS','D:/KingFisherWings-frontend/tools/tmp-hawb-draft/system.pdf']]) {
    const doc = await getDocument({data:new Uint8Array(readFileSync(path))}).promise;
    const page = await doc.getPage(1);
    const c = await page.getTextContent();
    const items = c.items.filter(i=>i.str&&i.str.trim());
    const targets = ['Issuing Carrier','Declared Value for Carriage','Declared Value for Customs','Airport of Destination'];
    console.log('==',label,'==');
    for (const t of targets) {
      const hits = items.filter(i=>i.str.includes(t) || i.str===t || (t.startsWith(i.str)&&i.str.length>8));
      // also find items that are substrings / near
      const near = items.filter(i=>{
        const y=i.transform[5], x=i.transform[4];
        if (t.includes('Issuing') && Math.abs(y-628.5)<2 && x<100) return true;
        if (t.includes('Carriage') && Math.abs(y-534.5)<2 && x>400 && x<500) return true;
        if (t.includes('Customs') && Math.abs(y-534.5)<2 && x>500) return true;
        if (t.includes('Airport of Dest') && Math.abs(y-511.5)<2 && x<100) return true;
        return false;
      }).map(i=>({str:i.str,x:+i.transform[4].toFixed(1),y:+i.transform[5].toFixed(1),w:+(i.width||0).toFixed(1)}));
      console.log(t, near);
    }
    await doc.destroy();
  }
})();
