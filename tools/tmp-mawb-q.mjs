import fs from 'node:fs';
const [, , file, x0, y0, x1, y1] = process.argv;
const { blobs } = JSON.parse(fs.readFileSync(file, 'utf8'));
console.log(
  blobs
    .filter((b) => b.x0 >= +x0 && b.x1 <= +x1 && b.y0 >= +y0 && b.y1 <= +y1)
    .map((b) => `${b.x0},${b.y0},${b.x1},${b.y1}`)
    .join(' | '),
);
