import fs from 'node:fs';
import * as mupdf from 'mupdf';

const doc = mupdf.Document.openDocument(
  fs.readFileSync('reports/references/files/mawb-draft-report-format.pdf'),
  'application/pdf',
);
const page = doc.loadPage(0);
const dev = new mupdf.Device({
  fillImage(image, ctm, alpha) {
    console.log('image', image.getWidth(), image.getHeight(), Array.from(ctm));
    const pix = image.toPixmap();
    fs.mkdirSync('tools/tmp-mawb', { recursive: true });
    fs.writeFileSync('tools/tmp-mawb/form.png', pix.asPNG());
    console.log('components', pix.getNumberOfComponents(), pix.getWidth(), pix.getHeight());
  },
});
page.run(dev, mupdf.Matrix.identity);
