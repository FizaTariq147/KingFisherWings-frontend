import { mkdirSync, writeFileSync } from 'fs';
import { createRequire } from 'module';

// Run via vitest would be heavier; use dynamic import of TS through vite-node if available.
const require = createRequire(import.meta.url);

async function main() {
  const { generateHawbOfficialPdf } = await import(
    '../../src/features/reports/templates/hawb/official/generateHawbOfficialPdf.ts'
  );
  const logoUrl =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC';
  const { blob } = await generateHawbOfficialPdf(
    'HAWB_DRAFT_REPORT_FORMAT_1',
    {
      entityBound: true,
      companyName: 'Zoyan Logistics',
      companyAddress: 'Dubai, UAE',
      companyPhone: '+971541266616',
      companyEmail: 'ops@zoyan.example',
      logoUrl,
      hawbNo: 'JBJOBAE112600024',
      jobNumber: 'JOB/AE/11/26/00024',
      mawbNo: '176-99998888',
      shipperLines: [
        'Hassan Ahmed',
        'house no p33, street 06, Peoples colony no 2, faisalabad, Pakistan',
        'Faisalabad, AE',
        '+97134878928',
      ],
      consigneeLines: [
        'Hafsa Anwaar',
        'house no p33, street 06, Peoples colony no 2, faisalabad, Pakistan',
        'Faisalabad, PK',
        '+923487892866',
      ],
      pieces: '10',
      grossWeight: '100',
      chargeableWeight: '100',
      commodity: 'GENERAL MERCHANDISE STC ELECTRONIC COMPONENTS',
      handling: 'CTN 1-10',
      pol: 'AEAUH',
      pod: 'AUABP',
      carrier: 'EMIRATES',
      vesselFlight: 'EK9876 05-DEC-26',
    },
    { appendCustomerTerms: true },
  );
  mkdirSync('tools/tmp-hawb-draft1', { recursive: true });
  writeFileSync('tools/tmp-hawb-draft1/live-zoyan-bound-terms.pdf', Buffer.from(await blob.arrayBuffer()));
  console.log('wrote live-zoyan-bound-terms.pdf', blob.size);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
