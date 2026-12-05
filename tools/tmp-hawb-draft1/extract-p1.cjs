const { readFileSync, writeFileSync } = require('fs');
const { PDFDocument } = require('pdf-lib');

async function extract(src, dest, pageIndex = 0) {
  const srcDoc = await PDFDocument.load(readFileSync(src));
  const out = await PDFDocument.create();
  const [page] = await out.copyPages(srcDoc, [pageIndex]);
  out.addPage(page);
  writeFileSync(dest, await out.save());
  console.log('wrote', dest, 'from page', pageIndex + 1, 'of', srcDoc.getPageCount());
}

(async () => {
  await extract(
    'D:/KingFisherWings-frontend/tools/tmp-hawb-draft1/live-zoyan-bound-terms.pdf',
    'D:/KingFisherWings-frontend/tools/tmp-hawb-draft1/live-bound-p1-only.pdf',
    0,
  );
  await extract(
    'D:/KingFisherWings-frontend/tools/tmp-hawb-draft1/catalogue-unbound-terms.pdf',
    'D:/KingFisherWings-frontend/tools/tmp-hawb-draft1/unbound-p1-only.pdf',
    0,
  );
  // last page = T&C
  const live = await PDFDocument.load(
    readFileSync('D:/KingFisherWings-frontend/tools/tmp-hawb-draft1/live-zoyan-bound-terms.pdf'),
  );
  await extract(
    'D:/KingFisherWings-frontend/tools/tmp-hawb-draft1/live-zoyan-bound-terms.pdf',
    'D:/KingFisherWings-frontend/tools/tmp-hawb-draft1/live-bound-tc-only.pdf',
    live.getPageCount() - 1,
  );
})();
