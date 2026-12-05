const { readFileSync } = require('fs');
const { getDocument } = require('pdfjs-dist/legacy/build/pdf.mjs');
const fontkit = require('@pdf-lib/fontkit');
const { PDFDocument } = require('pdf-lib');

async function measure() {
  // Load Arimo and measure label widths at pin sizes
  const arimo = readFileSync('D:/KingFisherWings-frontend/public/reports-fonts/Arimo-Regular.ttf');
  // Use pdf-lib embed to measure
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const font = await doc.embedFont(arimo);
  const labels = [
    { t: "Issuing Carrier's Agent Name and city", s: 8, x: 13, cellRight: 290 },
    { t: "Issuing Carrier' Agent Name and city", s: 8, x: 13, cellRight: 290 },
    { t: "Declared Value for Carriage", s: 5, x: 436.5, cellRight: 518 },
    { t: "Declared Value for Customs", s: 5, x: 518.3, cellRight: 590 },
    { t: "Airport of Destination", s: 8, x: 51.7, cellRight: 200 },
    { t: "Airport of Departure(Addr.of first Carrier) and requested Routing", s: 6, x: 12, cellRight: 290 },
  ];
  for (const L of labels) {
    const w = font.widthOfTextAtSize(L.t, L.s);
    const avail = L.cellRight - L.x;
    console.log(JSON.stringify(L.t), 'size', L.s, 'w', w.toFixed(1), 'avail', avail, 'overflow', (w-avail).toFixed(1));
  }
}
measure();
