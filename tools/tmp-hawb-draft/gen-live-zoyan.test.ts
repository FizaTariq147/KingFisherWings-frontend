import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { describe, it } from 'vitest';
import { generateHawbOfficialPdf } from '../../src/features/reports/templates/hawb/official/generateHawbOfficialPdf';

describe('audit gen LIVE Zoyan HAWB Draft', () => {
  it(
    'writes tools/tmp-hawb-draft/live-zoyan.pdf with T&C',
    { timeout: 60000 },
    async () => {
      mkdirSync('tools/tmp-hawb-draft', { recursive: true });
      const logoPath = 'public/kingfisher-logo.png';
      const logoUrl = existsSync(logoPath)
        ? `data:image/png;base64,${readFileSync(logoPath).toString('base64')}`
        : undefined;

      const { blob } = await generateHawbOfficialPdf(
        'HAWB_DRAFT_REPORT_FORMAT',
        {
          entityBound: true,
          companyName: 'Zoyan Logistics',
          companyAddress: 'Dubai, UAE',
          companyPhone: '+971541266616',
          companyEmail: 'ops@zoyan.example',
          logoUrl,
          carrier: 'EMIRATES',
          mawbNo: '176-99998888',
          hawbNo: 'JBJOBAE112600024',
          shipperLines: [
            'Hassan Ahmed',
            'house no p33, street 06, Peoples colony no 2, faisalabad, Pakistan',
            'Faisalabad, AE',
            '+97134878928',
          ],
          consigneeLines: ['Hafsa Anwaar', 'Faisalabad, PK'],
          pieces: '10',
          grossWeight: '100',
          measurement: '100',
          commodity: 'General merchandise',
          pol: 'AEAUH',
          pod: 'AUABP',
          departure: 'ABU DHABI (AEAUH)',
          destination: 'AUCKLAND',
          currencyCode: 'AED',
          declaredCarriage: 'N.V.D.',
          insurance: 'NIL',
          prepaidMark: 'PP',
          byCarrier: 'EK9876',
          flightDate: 'EK9876 05-DEC-26',
          executedAt: 'ABU DHABI',
          executedOn: '05-DEC-26',
          nature: 'General merchandise\nSTC: 10 CTN',
        },
        { appendCustomerTerms: true },
      );

      writeFileSync(
        'tools/tmp-hawb-draft/live-zoyan.pdf',
        Buffer.from(await blob.arrayBuffer()),
      );
    },
  );
});
