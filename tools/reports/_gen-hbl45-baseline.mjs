import fs from 'node:fs';
import path from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateCatalogLayoutPdf } from '../../src/features/reports/utils/generateCatalogLayoutPdf.ts';

async function main() {
  const OUT = 'reports/qa/fresa-multi-format/hbl-format45-776';
  fs.mkdirSync(OUT, { recursive: true });

  const LIVE = {
    entityBound: true,
    companyName: 'Zayan Logistics',
    companyAddress: 'QuickParcel hub, Dubai, UAE',
    companyPhone: '+971541266616',
    companyEmail: 'ops@zayan.example',
    logoUrl: '',
    shipperLines: ['Live Shipper LLC', 'Chennai, India'],
    consigneeLines: ['Live Consignee LLC', 'Jebel Ali, UAE'],
    notifyLines: ['Live Notify LLC', 'Jebel Ali, UAE'],
    hblNo: 'HBL-F45-776-001',
    jobNumber: 'JOB-AE-11-45-00045',
    referenceNo: 'BK/45/0776',
    pol: 'CHENNAI',
    pod: 'JEBEL ALI',
    vesselFlight: 'CMA CGM / 9887',
    pieces: '125',
    grossWeight: '18000',
    commodity: 'VALVE MATERIALS',
    marks: 'NIL MARKS',
    printedBy: 'ops@zayan.example',
  };

  const generated = await generateCatalogLayoutPdf(
    'HBL_DRAFT_REPORT_FORMAT_45',
    LIVE,
    { purpose: 'generate' },
  );
  console.log('blob size', generated?.blob?.size);
  const bytes = new Uint8Array(await generated.blob.arrayBuffer());
  fs.writeFileSync(path.join(OUT, 'GENERATED-baseline.pdf'), bytes);

  const doc = await getDocument({ data: bytes }).promise;
  console.log('pages', doc.numPages);
  const page = await doc.getPage(1);
  const viewport = page.getViewport({ scale: 1 });
  console.log('page size', viewport.width, viewport.height);
  const content = await page.getTextContent();
  const items = content.items
    .filter((i) => 'str' in i && i.str)
    .map((i) => {
      const tr = i.transform;
      return {
        str: i.str,
        x: +tr[4].toFixed(1),
        y: +tr[5].toFixed(1),
        size: +Math.hypot(tr[0], tr[1]).toFixed(1),
        w: +(i.width || 0).toFixed(1),
      };
    })
    .sort((a, b) => b.y - a.y || a.x - b.x);

  const text = items.map((t) => t.str).join(' ');
  console.log('--- highlights ---');
  for (const re of [
    /DRAFT/,
    /NON NEGOTIABLE/,
    /B\/L No/,
    /HBL-F45/,
    /For Delivery of Goods/,
    /Zayan/,
    /Live Shipper/,
    /Live Consignee/,
    /Live Notify/,
    /4G LOGISTICS/,
    /FRESA/,
    /AL NASER/,
    /Printed By/,
    /Printed Date/,
    /Page\s+\d/,
    /RECEIVED by the Carrier/,
    /AS CARRIER/,
    /Shipper\/Exporter/,
    /Consignee/,
    /Notify Party/,
    /CMA CGM/,
  ]) {
    console.log(String(re), re.test(text));
  }

  console.log('--- top band texts y>=780 ---');
  for (const t of items.filter((t) => t.y >= 780)) {
    console.log(`${t.y} ${t.x} s=${t.size} ${JSON.stringify(t.str)}`);
  }

  console.log('--- mid-right y 560-740 x>=300 ---');
  for (const t of items.filter((t) => t.y >= 560 && t.y < 740 && t.x >= 300)) {
    console.log(
      `${t.y} ${t.x} s=${t.size} end=${(t.x + t.w).toFixed(1)} ${JSON.stringify(t.str)}`,
    );
  }

  console.log('--- bottom y<=100 ---');
  for (const t of items.filter((t) => t.y <= 100)) {
    console.log(`${t.y} ${t.x} s=${t.size} ${JSON.stringify(t.str)}`);
  }

  const ops = await page.getOperatorList();
  const { OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const paths = [];
  for (let i = 0; i < ops.fnArray.length; i++) {
    if (ops.fnArray[i] !== OPS.constructPath) continue;
    const args = ops.argsArray[i];
    if (Array.isArray(args?.[1]) && args[1].length >= 4) paths.push(args[1]);
  }
  const has = (a, b, c) =>
    paths.some((coords) => coords.includes(a) && coords.includes(b) && coords.includes(c));
  console.log('path count', paths.length);
  console.log('has H817.5', has(817.5, 20, 575));
  console.log('has H735.5', has(735.5, 20, 300));
  console.log('has H652.5', has(652.5, 20, 575));
  console.log('has H564.5', has(564.5, 20, 575));
  console.log('has H93.5', has(93.5, 20, 575));
  console.log('has V299.5', has(299.5, 462, 817));
  console.log('has V400', has(400, 795.8, 817) || has(400, 796, 817));

  const dump = items
    .map((t) => `${t.y.toFixed(1).padStart(6)} ${t.x.toFixed(1).padStart(6)} ${JSON.stringify(t.str)}`)
    .join('\n');
  fs.writeFileSync(path.join(OUT, '_hbl45-generated-baseline-dump.txt'), dump);
  await doc.destroy();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
