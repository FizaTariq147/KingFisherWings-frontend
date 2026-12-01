function overlapsBrandingChromeBox(x, y, size, box, pad = 3) {
  if (!box) return false;
  const bw = Math.max(box.width || 40, 24);
  const bh = Math.max(box.height || box.size || size || 8, size || 8);
  return x >= box.x - pad && x <= box.x + bw + pad && y >= box.y - pad && y <= box.y + bh + pad;
}

function shouldSkip(x, y, size, text, face, slots) {
  if (!slots?.company && !slots?.logo) return false;
  const companyInTopRight =
    Boolean(slots.company) &&
    slots.company.y > face.heightPt * 0.78 &&
    slots.company.x > face.widthPt * 0.42;
  if (
    /^(tax\s*invoice|invoice|quotation|bill of lading|multimodal|shipper|consignee|notify|client|bill\s*to)$/i.test(
      text,
    )
  ) {
    return false;
  }
  const boxes = [
    slots.logo,
    slots.company,
    ...(slots.addressLines || []),
    ...(slots.companyWipes || []),
  ];
  if (boxes.some((b) => overlapsBrandingChromeBox(x, y, size, b))) {
    return 'overlap';
  }
  if (
    !false &&
    companyInTopRight &&
    y > face.heightPt * 0.78 &&
    x > face.widthPt * 0.42
  ) {
    return 'topRight';
  }
  if (
    /^(HBL_|FG_HBL_)/i.test(face.code) &&
    !/^FG_HBL_FORMAT_1$/i.test(face.code) &&
    x > face.widthPt * 0.48 &&
    y > face.heightPt * 0.68 &&
    y < face.heightPt * 0.92
  ) {
    const keep =
      /^(F\/Agent|Bill of Lading|B\/L No|Delivery Agent|MTD\s*\/|Job\s*No|Booking\s*No)/i.test(
        text,
      );
    return keep ? false : 'oceanHbl';
  }
  return false;
}

import fs from 'node:fs';
const face = JSON.parse(
  fs.readFileSync('tools/tmp-hbl-queue/FG_HBL_FORMAT_20.face.json', 'utf8'),
);
const slots = JSON.parse(
  fs.readFileSync('tools/tmp-hbl-queue/FG_HBL_FORMAT_20.slots.json', 'utf8'),
);

const checks = [
  ['BOOKING NO.', 302, 757.9, 9],
  ['Bill of Lading No.', 436, 757.8, 9],
  ['B/EXP/19/0254', 302, 742.3, 8],
  ['PLMAAJEA00081', 436, 742.3, 8],
  ['Destination Agent', 303, 611.5, 8],
  ['FRESA DEMO DUBAI UAE LLC', 302, 599.5, 8],
  ['DUBAI UAE', 302, 588.7, 8],
  ['Bill of Lading Number', 23, 23.3, 10],
];
for (const [text, x, y, size] of checks) {
  console.log(text, '=>', shouldSkip(x, y, size, text, face, slots));
}
