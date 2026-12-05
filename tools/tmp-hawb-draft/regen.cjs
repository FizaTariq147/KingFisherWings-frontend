const { writeFileSync, mkdirSync, readFileSync } = require('fs');
const { getDocument } = require('pdfjs-dist/legacy/build/pdf.mjs');

async function dump(path, label) {
  const data = new Uint8Array(readFileSync(path));
  const doc = await getDocument({ data }).promise;
  console.log('===', label, 'pages', doc.numPages, '===');
  const page = await doc.getPage(1);
  const c = await page.getTextContent();
  const items = c.items.filter(i=>i.str&&i.str.trim()).map(i=>({str:i.str,x:+i.transform[4].toFixed(1),y:+i.transform[5].toFixed(1)}));
  items.sort((a,b)=>b.y-a.y||a.x-b.x);
  for (const it of items.filter(i=>i.y>500||i.y<130||/CTN|PP|EK|ABU|CHENNAI|176|Zoyan|STC|PAPER|K|S|0\.00|DXB|AUH|ABP|properly|SHIPPER/i.test(i.str))) {
    console.log(String(it.y).padStart(6), String(it.x).padStart(6), JSON.stringify(it.str));
  }
  await doc.destroy();
}

(async () => {
  const { generateHawbOfficialPdf } = await import('D:/KingFisherWings-frontend/src/features/reports/templates/hawb/official/generateHawbOfficialPdf.ts');
  mkdirSync('D:/KingFisherWings-frontend/tools/tmp-hawb-draft', { recursive: true });

  const live = await generateHawbOfficialPdf('HAWB_DRAFT_REPORT_FORMAT', {
    entityBound: true,
    companyName: 'Zoyan Logistics',
    companyPhone: '+971541266616',
    carrier: 'EMIRATES',
    mawbNo: '176-99998888',
    hawbNo: 'JBJOBAE112600024',
    shipperLines: ['Hassan Ahmed','house no p33, street 06, Peoples colony no 2, faisalabad, Pakistan','Faisalabad, AE'],
    consigneeLines: ['Hafsa Anwaar','Faisalabad, PK'],
    pieces: '10', grossWeight: '100', measurement: '100',
    commodity: 'General merchandise',
    pol: 'AEAUH', pod: 'AUABP', currencyCode: 'AED',
    declaredCarriage: 'N.V.D.', insurance: 'NIL',
    vesselFlight: 'EK9876 / 20-FEB-26', accounting: 'FREIGHT PREPAID',
    handling: 'CTN 1-10', invoiceDate: '18-FEB-26', executedAt: 'ABU DHABI',
  }, { appendCustomerTerms: true });
  writeFileSync('D:/KingFisherWings-frontend/tools/tmp-hawb-draft/live-zoyan.pdf', Buffer.from(await live.blob.arrayBuffer()));

  const system = await generateHawbOfficialPdf('HAWB_DRAFT_REPORT_FORMAT', {
    companyName: 'Zoyan Logistics', companyAddress: 'Dubai, UAE', companyEmail: 'ops@zoyan.example',
  }, { appendCustomerTerms: false });
  writeFileSync('D:/KingFisherWings-frontend/tools/tmp-hawb-draft/system.pdf', Buffer.from(await system.blob.arrayBuffer()));

  await dump('D:/KingFisherWings-frontend/tools/tmp-hawb-draft/system.pdf', 'SYSTEM');
  await dump('D:/KingFisherWings-frontend/tools/tmp-hawb-draft/live-zoyan.pdf', 'LIVE');
  console.log('live pages from blob meta ok');
})().catch(e => { console.error(e); process.exit(1); });
