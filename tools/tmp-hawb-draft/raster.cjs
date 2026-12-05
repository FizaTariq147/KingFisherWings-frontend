const { readFileSync, writeFileSync, mkdirSync } = require('fs');
const path = require('path');
// Try to rasterize with pdfjs + node canvas / skia
(async()=>{
  let createCanvas;
  try { createCanvas = require('canvas').createCanvas; } catch(e) {
    console.log('no canvas', e.message);
    // fallback: use pdftoppm if available
    const {execSync}=require('child_process');
    try {
      mkdirSync('D:/KingFisherWings-frontend/tools/tmp-hawb-draft/raster',{recursive:true});
      execSync('pdftoppm -png -r 150 -f 1 -l 1 "D:/KingFisherWings-frontend/tools/tmp-hawb-draft/system.pdf" "D:/KingFisherWings-frontend/tools/tmp-hawb-draft/raster/system"',{stdio:'inherit'});
      execSync('pdftoppm -png -r 150 -f 1 -l 1 "D:/KingFisherWings-frontend/reports/references/files/hawb-draft-report-format.pdf" "D:/KingFisherWings-frontend/tools/tmp-hawb-draft/raster/pin"',{stdio:'inherit'});
      console.log('rasterized');
    } catch(e2) { console.log('pdftoppm fail', e2.message); }
    return;
  }
})();
