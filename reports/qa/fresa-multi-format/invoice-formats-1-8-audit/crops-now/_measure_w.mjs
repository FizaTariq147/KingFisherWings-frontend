import { PDFDocument, StandardFonts } from 'pdf-lib';

const doc = await PDFDocument.create();
const font = await doc.embedFont(StandardFonts.Helvetica);
const line = 'house no p33, street 06, Peoples colony no 2, faisalabad, Pakistan';
console.log('fmt7 line', font.widthOfTextAtSize(line, 7.2), 'max 214');
console.log('Paki width from start of line', font.widthOfTextAtSize(line.slice(0, line.indexOf('Paki') + 4), 7.2));
const bank = 'Recipient - Khalifa City A, Abu Dhabi, Dubai, AE';
for (const w of [120, 130, 140, 150, 160, 170]) {
  console.log('bank', w, font.widthOfTextAtSize(bank, 7.2), font.widthOfTextAtSize('Recipient - Khalifa City A, Abu Dhabi, Dubai', 7.2));
}
