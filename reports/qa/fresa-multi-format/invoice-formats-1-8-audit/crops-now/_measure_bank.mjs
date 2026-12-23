import { PDFDocument, StandardFonts } from 'pdf-lib';

const doc = await PDFDocument.create();
const font = await doc.embedFont(StandardFonts.Helvetica);
const phrases = [
  'Recipient - Khalifa City A, Abu Dhabi, Dubai, AE',
  'Recipient - Khalifa City A, Abu Dhabi, Dubai',
  'QuickParcel hub - Dubai Airport Free Zone, Recipient - Khalifa City A',
  'house no p33, street 06, Peoples colony no 2, faisalabad, Pakistan',
];
for (const text of phrases) {
  for (const size of [7, 7.1, 7.2, 7.9]) {
    console.log(size, font.widthOfTextAtSize(text, size).toFixed(2), text);
  }
}
