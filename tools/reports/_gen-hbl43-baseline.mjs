import fs from 'node:fs';
import path from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateCatalogLayoutPdf } from '../../src/features/reports/utils/generateCatalogLayoutPdf.ts';

async function main() {
  const OUT = 'reports/qa/fresa-multi-format/hbl-format43-754';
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
    hblNo: 'HBL-F43-754-001',
    jobNumber: 'JOB-AE-11-43-00043',
    referenceNo: 'BK/43/0754',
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
    'HBL_DRAFT_REPORT_FORMAT_43',
    LIVE,
    { purpose: 'generate' },
  );
  console.log('blob size', generated?.blob?.size);
  const bytes = new Uint8Array(await generated.blob.arrayBuffer());
  fs.writeFileSync(path.join(OUT, 'GENERATED-baseline.pdf'), bytes);

  const doc = await getDocument({ data: bytes }).promise;
  console.log('pages', doc.numPages);
  const page = await doc.getPage(1);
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
    /BILL OF LADING/,
    /Bill\/Lading Number/,
    /HBL-F43/,
    /Delivery Agent/,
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
    /Received by the Carrier/,
    /surrendered duly/,
    /LAW AND JURISDICTION/,
    /Singapore/,
    /AS CARRIER/,
    /Shipper Load/,
  ]) {
    console.log(String(re), re.test(text));
  }

  console.log('--- top band texts y>=740 ---');
  for (const t of items.filter((t) => t.y >= 740)) {
    console.log(`${t.y} ${t.x} s=${t.size} ${JSON.stringify(t.str)}`);
  }

  console.log('--- mid-right y 560-740 x>=300 ---');
  for (const t of items.filter((t) => t.y >= 560 && t.y < 740 && t.x >= 300)) {
    console.log(`${t.y} ${t.x} s=${t.size} end=${(t.x + t.w).toFixed(1)} ${JSON.stringify(t.str)}`);
  }

  console.log('--- bottom y<=200 ---');
  for (const t of items.filter((t) => t.y <= 200)) {
    console.log(`${t.y} ${t.x} s=${t.size} ${JSON.stringify(t.str)}`);
  }

  // Check legal overflow past V ~575 or into left
  const legal = items.filter((t) => t.x >= 300 && t.y >= 575 && t.y <= 680);
  console.log('--- legal end max ---');
  let maxEnd = 0;
  for (const t of legal) {
    const end = t.x + t.w;
    if (end > maxEnd) maxEnd = end;
  }
  console.log('legal max end', maxEnd.toFixed(1), 'count', legal.length);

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
  console.log('has H821', has(821, 20, 300) || has(821, 451.8, 574.3) || has(820.5, 20, 300));
  console.log('has H569.5', has(569.5, 20, 575));
  console.log('has H184.5', has(184.5, 20, 575));
  console.log('has V300.5', has(300.5, 570, 820));
  console.log('has V383.5', has(383.5, 42, 184));
  await doc.destroy();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
