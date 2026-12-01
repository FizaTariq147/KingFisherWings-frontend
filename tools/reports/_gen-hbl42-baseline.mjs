import fs from 'node:fs';
import path from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { generateCatalogLayoutPdf } from '../../src/features/reports/utils/generateCatalogLayoutPdf.ts';

async function main() {
  const OUT = 'reports/qa/fresa-multi-format/hbl-format42-745';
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
    hblNo: 'HBL-F42-745-001',
    jobNumber: 'JOB-AE-11-42-00042',
    referenceNo: 'BK/42/0745',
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
    'HBL_DRAFT_REPORT_FORMAT_42',
    LIVE,
    { purpose: 'generate' },
  );
  console.log('blob size', generated?.blob?.size);
  const bytes = new Uint8Array(await generated.blob.arrayBuffer());
  fs.writeFileSync(path.join(OUT, 'GENERATED-baseline.pdf'), bytes);

  const doc = await getDocument({ data: bytes }).promise;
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
      };
    })
    .sort((a, b) => b.y - a.y || a.x - b.x);

  const text = items.map((t) => t.str).join(' ');
  console.log('--- highlights ---');
  for (const re of [
    /DRAFT/,
    /BILL OF LADING FOR/,
    /OCEAN TRANSPORT/,
    /MULTIMODAL/,
    /Bill of Lading No/,
    /HBL-F42/,
    /Delivery Agent/,
    /Country of Origin/,
    /Zayan/,
    /Live Shipper/,
    /4G LOGISTICS/,
    /FRESA/,
    /Printed By/,
    /Received by the carrier/,
    /surrendered duly/,
    /Pre carriage/,
  ]) {
    console.log(String(re), re.test(text));
  }

  console.log('--- top band texts y>=650 ---');
  for (const t of items.filter((t) => t.y >= 650)) {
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
  console.log('has H770.5', has(770.5, 20, 575));
  console.log('has H662.5', has(662.5, 20, 575));
  console.log('has V298.5 mid', has(298.5, 496, 770));
  await doc.destroy();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
