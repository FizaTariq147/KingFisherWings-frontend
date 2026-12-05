import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { describe, it } from 'vitest';
import { generateHawbOfficialPdf } from '../../src/features/reports/templates/hawb/official/generateHawbOfficialPdf';

const zoyanPayload = {
  entityBound: true as const,
  companyName: 'Zoyan Logistics',
  companyAddress: 'Dubai, UAE',
  companyPhone: '+971541266616',
  companyEmail: 'ops@zoyan.example',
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
};

describe('audit gen LIVE Zoyan HAWB Draft-1', () => {
  it(
    'writes bound+terms and unbound+terms PDFs',
    { timeout: 90000 },
    async () => {
      mkdirSync('tools/tmp-hawb-draft1', { recursive: true });
      const logoPath = 'public/kingfisher-logo.png';
      const logoUrl = existsSync(logoPath)
        ? `data:image/png;base64,${readFileSync(logoPath).toString('base64')}`
        : undefined;

      const bound = await generateHawbOfficialPdf(
        'HAWB_DRAFT_REPORT_FORMAT_1',
        { ...zoyanPayload, logoUrl },
        { appendCustomerTerms: true },
      );
      writeFileSync(
        'tools/tmp-hawb-draft1/live-zoyan-bound-terms.pdf',
        Buffer.from(await bound.blob.arrayBuffer()),
      );

      const unbound = await generateHawbOfficialPdf(
        'HAWB_DRAFT_REPORT_FORMAT_1',
        {
          entityBound: false,
          companyName: 'Catalogue Preview Co',
          carrier: 'EMIRATES',
          mawbNo: '176-11112222',
          hawbNo: 'AAA/BBB/0000001',
          shipperLines: ['Sample Shipper', 'Sample Street', 'City, Country'],
          consigneeLines: ['Sample Consignee', 'City, Country'],
          pieces: '5',
          grossWeight: '50',
          measurement: '50',
          commodity: 'Sample goods',
          departure: 'CHENNAI',
          destination: 'DUBAI',
          currencyCode: 'INR',
          declaredCarriage: 'N.V.D.',
          insurance: 'NIL',
          prepaidMark: 'PP',
          byCarrier: 'EK9876',
          flightDate: 'EK9876 05-DEC-26',
          executedAt: 'CHENNAI',
          executedOn: '05-DEC-26',
          nature: 'Sample goods',
        },
        { appendCustomerTerms: true },
      );
      writeFileSync(
        'tools/tmp-hawb-draft1/catalogue-unbound-terms.pdf',
        Buffer.from(await unbound.blob.arrayBuffer()),
      );
    },
  );
});
