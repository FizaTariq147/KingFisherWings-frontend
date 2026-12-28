/** Catalogue faces: every layout prints the record, nothing of the Fresa sample, and keeps its text on the page. */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ACCOUNTS_CASES } from '../../accounts/__tests__/accountsCases';
import { accountsFaceFor } from '../../accounts/generateAccountsFacePdf';
import type { AccountsPdfData } from '../../accounts/buildAccountsValues';
import { faults, readPages } from '../../myReports/__tests__/pdfText';
import { withoutHblSampleValue } from '../../templates/official/hblSampleLeftovers';
import { liveAmountWords, liveTaxRate } from '../../utils/arrivalNoticeLiveTax';
import { buildAirWaybillValues } from '../buildAirWaybillValues';
import { buildCatalogueValues } from '../buildCatalogueValues';
import { buildHblValues, type HblPdfData } from '../buildHblValues';
import { numberToWords } from '../numberWords';
import { catalogueFaceFor, generateCatalogueFacePdf } from '../generateCatalogueFacePdf';

const FACES = readdirSync(join(__dirname, '../faces')).map((f) => f.replace('.json', ''));
const HBL = readdirSync(join(__dirname, '../hblFaces')).map((f) => f.replace('.json', ''));
const base: AccountsPdfData = {
  ...ACCOUNTS_CASES[0]!.data, notifyLines: ['Sample Notify Party', 'Tower 4'], consigneeLines: ['Sample Trading', 'House 33', 'Sample City'], sealNo: 'SL998877', carrier: 'Sample Line',
  freightTermsNote: 'PREPAID', loadType: 'FCL', marks: 'NIL MARKS', mawbNo: '176-10000001',
};
const crowded: AccountsPdfData = {
  ...ACCOUNTS_CASES[2]!.data, consigneeLines: base.consigneeLines, containerNo: Array.from({ length: 16 }, (_, i) => `TEMU89304${i + 10}`).join(', '), sealNo: Array.from({ length: 16 }, (_, i) => `SL${i + 100}`).join(', '),
};
const SAMPLE = /fresa|chennai|mumbai|sharjah|jebel ali, united|PLMAA|MBLCOPY|CEXP|4G LOG|AL NASER|KRYPTON|emirates ek|GST ?18|Rupee|undefined|NaN|\{\w+\}/i;

const pages = async (blob: Blob) => readPages(new Uint8Array(await blob.arrayBuffer()));
const pdfText = async (blob: Blob) => (await pages(blob)).map((p) => p.text).join(' ');
/** The two Vietnam lines share one colon that is centred between them, as on the official page. */
const real = (list: string[]) => list.filter((t) => !/: :|\| :$|overlap: :/.test(t));

describe('catalogue faces', () => {
  it('covers the confirmed gaps and takes no code from the Accounts faces', () => {
    expect(FACES).toHaveLength(22);
    for (const code of FACES) { expect(catalogueFaceFor(code)).toBe(code); expect(accountsFaceFor(code)).toBeUndefined(); }
    expect(catalogueFaceFor('FG_ARRIVAL_NOTICE_WITHOUT_CHARGES')).toBe('FG_ARRIVALNOTICE_WITHOUT_CHG_RPM_REF_633');
    expect(catalogueFaceFor('DELIVERY_ORDER_REPORT_FORMAT_17')).toBeUndefined();
  });

  it.each(FACES)('%s prints the record and no sample value', async (code) => {
    const text = await pdfText(await generateCatalogueFacePdf(code, base));
    expect(text).not.toMatch(SAMPLE);
    expect(text).toContain('Test Logistics LLC');
    expect(text).toContain('Sample Trading');
    expect(text).toMatch(/^(MAWB|JOB_HOUSE|HAWB_DRAFT_REPORT_FORMAT$)/.test(code) ? /176-10000001/ : code.endsWith('FORMAT_10') ? /12,157\.50/ : /HBL98630/);
  }, 30_000);

  it.each(FACES)('%s survives an empty record and a long one', async (code) => {
    expect(await pdfText(await generateCatalogueFacePdf(code, { entityBound: true, companyName: 'Test Logistics LLC' }))).not.toMatch(SAMPLE);
    const long = await pages(await generateCatalogueFacePdf(code, crowded));
    expect(long.map((p) => p.text).join(' ')).not.toMatch(SAMPLE);
    expect(real(faults(long))).toEqual([]);
  }, 30_000);

  it('prints every charge of a long arrival notice', async () => {
    const text = await pdfText(await generateCatalogueFacePdf('FG_ARRIVAL_NOTICE', crowded));
    for (let i = 1; i <= 14; i += 1) expect(text).toContain(`ZL${String(i).padStart(2, '0')}`);
    expect(text).toContain('1,470.00');
  }, 30_000);
});

const bill: HblPdfData = {
  ...base, shipperLines: ['Sample Shipper', 'Street 1'], numberOfBls: '3', onBoardDate: '24-NOV-2026', freightPayableAt: 'Ajman', placeOfReceipt: 'Al Ain', placeOfDelivery: 'Lahore', netWeight: '180.000', bookingNo: 'BKG5566', executedAt: 'Dubai',
};
const HBL_SAMPLE = /fresa|chennai|mumbai|sharjah|jebel ali, united|jeddah|nhava|PLMAA|NSAJED|MBLCOPY|CEXP1|BOM\/EXP|4G LOG|AL NASER|CMA CGM|EVERGREEN|ABCU|TTNU|SL345|MTO\/DGS|Magnitude|Nauka|Deep Blue|030093|025729|0361537|98841|GRACE WORLD|Caribeean|725291|634407|1152370|1054146|Coleman|esseshipping|Tigers|undefined|NaN|\{\w+\}/i;

/** Values the official page of a draft has no box for. */
const NO_BOX: Record<string, string> = {
  FG_HBL_FORMAT_20: '0.660', HBL_DRAFT_REPORT_FORMAT_20: '0.660', HBL_DRAFT_REPORT_FORMAT_143: '0.660',
  HBL_DRAFT_REPORT_FORMAT_10: 'Jebel Ali', HBL_DRAFT_REPORT_FORMAT_23: 'Jebel Ali', HBL_DRAFT_REPORT_FORMAT_138: 'LIBRA',
};

describe('house bill of lading drafts', () => {
  it('has a page for each rebuilt draft', () => {
    expect(HBL).toHaveLength(114);
    for (const code of HBL) expect(catalogueFaceFor(code)).toBe(code);
  });

  it.each(HBL)('%s prints the record and no sample value', async (code) => {
    const text = await pdfText(await generateCatalogueFacePdf(code, bill));
    expect(text).not.toMatch(HBL_SAMPLE);
    for (const value of ['HBL98630', 'Sample Shipper', 'Sample Trading', 'Sample Notify Party', 'Jebel Ali', 'Karachi', 'LIBRA', 'Machines', 'TEMU8930412', 'SL998877', '200.000', '0.660'].filter((v) => v !== NO_BOX[code])) expect(text).toContain(value);
  }, 30_000);

  it.each(HBL)('%s keeps a long record on the page and leaves an empty one blank', async (code) => {
    expect(await pdfText(await generateCatalogueFacePdf(code, { entityBound: true, companyName: 'Test Logistics LLC' }))).not.toMatch(HBL_SAMPLE);
    const text = await pdfText(await generateCatalogueFacePdf(code, { ...bill, containerNo: crowded.containerNo, sealNo: crowded.sealNo }));
    expect(text).not.toMatch(HBL_SAMPLE);
    // Every container is named, on the form or on the attached list.
    for (let i = 10; i < 26; i += 1) expect(text).toContain(`TEMU89304${i}`);
  }, 30_000);

  it('moves goods that do not fit to an attached list', async () => {
    const text = await pages(await generateCatalogueFacePdf('HBL_DRAFT_REPORT_FORMAT_107', { ...bill, commodity: `${'Spare parts for packing machines, '.repeat(40)}last item` }));
    expect(text).toHaveLength(2);
    expect(text[0]!.text).toContain('AS PER ATTACHED LIST');
    expect(text[1]!.text).toContain('last item');
  }, 30_000);

  it.each([147, 151])('format %i lists every container on its second page', async (n) => {
    const code = `HBL_DRAFT_REPORT_FORMAT_${n}`;
    const one = await pages(await generateCatalogueFacePdf(code, bill));
    expect(one).toHaveLength(2);
    for (const value of ['TEMU8930412', 'SL998877', 'TOTAL', '200.000']) expect(one[1]!.text).toContain(value);
    const many = await pages(await generateCatalogueFacePdf(code, { ...bill, containerNo: crowded.containerNo, sealNo: crowded.sealNo }));
    for (let i = 10; i < 26; i += 1) expect(many[1]!.text).toContain(`TEMU89304${i}`);
    // The record has one weight for the shipment, so it stands in the total and on no single container.
    expect(many[1]!.text.match(/200\.000/g)).toHaveLength(1);
    expect(await pages(await generateCatalogueFacePdf(code, { entityBound: true, companyName: 'Test Logistics LLC' }))).toHaveLength(1);
  }, 30_000);

  it('format 122 lists every container in its annexure', async () => {
    const many = await pages(await generateCatalogueFacePdf('HBL_DRAFT_REPORT_FORMAT_122', { ...bill, containerNo: crowded.containerNo, sealNo: crowded.sealNo }));
    expect(many[0]!.text).toContain('AS PER ANNEXURE ATTACHED');
    expect(many[1]!.text).toContain('ANNEXURE FOR BL NO : HBL98630');
    for (let i = 10; i < 26; i += 1) expect(many[1]!.text).toContain(`TEMU89304${i}`);
  }, 30_000);

  it('never fills in a value the record does not have', () => {
    const { text, blocks } = buildHblValues({ entityBound: true, companyName: 'Test Logistics LLC' });
    expect(text).toMatchObject({ originals: '', freightPayableAt: '', onBoard: '', packagesWords: '', piecesWords: '', containerCount: '' });
    expect(blocks.agent[0]).toBeTruthy();
    expect(buildHblValues({ ...bill, freightTermsNote: 'COLLECT' }).text).toMatchObject({ prepaidWord: '', collectWord: 'COLLECT', originals: '3 (THREE)' });
  });

  it('writes numbers in words', () => {
    expect([0, 13, 40, 125, 1010, 2_000_000].map(numberToWords)).toEqual(['ZERO', 'THIRTEEN', 'FORTY', 'ONE HUNDRED TWENTY-FIVE', 'ONE THOUSAND TEN', 'TWO MILLION']);
  });
});

describe('house air waybill drafts', () => {
  const air: HblPdfData = { ...base, hawbNo: 'HAWB7788', pol: 'Dubai (DXB)', pod: 'Karachi (KHI)', vesselFlight: 'EK 602 / 24-NOV-2026', grossWeight: '200', chargeableWeight: '210.5' };

  it('takes codes, flight and weights from the record', () => {
    expect(buildAirWaybillValues(air).text).toMatchObject({ house: 'HAWB7788', awbStrip: '176|DXB|10000001', mawbDigits: '17610000001', toCode: 'KHI', firstCarrier: 'EK602', flightDate: 'EK 602 / 24-NOV-2026', weightNumber: '200.00', chargeableNumber: '210.50', ppMark: 'PP', ccMark: '' });
    expect(buildAirWaybillValues({ ...air, freightTermsNote: 'COLLECT' }).text).toMatchObject({ ppMark: '', ccMark: 'CC', zeroPrepaid: '', zeroCollect: '0.00' });
  });

  it('leaves what the record does not have blank', () => {
    // The volume is not a chargeable weight and a job number is not a waybill number.
    expect(buildAirWaybillValues({ ...air, chargeableWeight: undefined, measurement: '0.660' }).text.chargeableNumber).toBe('');
    expect(buildAirWaybillValues({ entityBound: true, jobNumber: 'JB1', hawbNo: 'JB1' }).text).toMatchObject({ house: '', awbStrip: '', toCode: '', arranged: '', zeroTotal: '' });
  });

  it('format 1 draws the bars of the live number only', () => {
    const face = JSON.parse(readFileSync(join(__dirname, '../faces/HAWB_DRAFT_REPORT_FORMAT_1.json'), 'utf8')) as { barcode: { y: number }; rects: number[][]; lines: number[][] };
    expect(face.rects.filter((r) => r[1] === face.barcode.y)).toEqual([]);
    expect(face.lines.filter((l) => l[1] === face.barcode.y)).toEqual([]);
  });
});

describe('catalogue values', () => {
  it('pairs seals with containers only when there is one for each', () => {
    const rows = (sealNo: string) => buildCatalogueValues({ ...base, containerNo: 'AAAU1, BBBU2', sealNo }).tables.charges.map((r) => r.sealNo);
    expect(rows('S1, S2')).toEqual(['S1', 'S2']);
    expect(rows('S1, S2, S3')).toEqual(['S1, S2, S3', '']);
  });
  it('confirms a collected amount only when one was received', () => {
    expect(buildCatalogueValues(base).text.collected).toBe('');
    expect(buildCatalogueValues({ ...base, storedTotals: { total: 12157.5, paid: 500 } }).text.collected).toContain('(AED) 500.00');
  });
  it('leaves freight terms blank when the record has none', () => {
    expect(buildCatalogueValues({ ...base, freightTermsNote: 'CFR' }).text).toMatchObject({ freight: '', freightText: '', ppcc: '', freightTick: '' });
  });
});

describe('sample values left in older layouts', () => {
  it('drops HBL sample values and keeps labels and terms', () => {
    expect(withoutHblSampleValue('Net Weight : 17000', { netWeight: '180 KGS' })).toBe('Net Weight : 180 KGS');
    expect(withoutHblSampleValue('FMC - OTI - NVOCC - No.0361537')).toBe('FMC - OTI - NVOCC - No.');
    expect(withoutHblSampleValue('SHIPPED ON BOARD:16-01-2019')).toBe('SHIPPED ON BOARD:');
    for (const t of ['24.000', '17-MAY-23', 'AT CHENNAI', '- 22G0GP Seal', 'SHARJAH SHARJAH UAE']) expect(withoutHblSampleValue(t)).toBe('');
    for (const t of ['666.67', 'Gross Weight', 'COVD-19', 'Place of Delivery']) expect(withoutHblSampleValue(t)).toBe(t);
  });
  it('names tax and currency from the record', () => {
    expect(liveTaxRate('150.00', '7.50')).toBe('5%');
    expect(liveTaxRate('12,000.00', '0.00')).toBe('');
    expect(liveAmountWords(265.5, 'AED')).toMatch(/Dirham/);
    expect(liveAmountWords(265.5, undefined)).toBe('');
  });

  it.each(['HBL_DRAFT_REPORT_FORMAT_JASPER', 'FG_HBL_HKG'])('%s prints long ports in full, the job and the container total in words', async (code) => {
    const port = 'KHALIFA PORT, ABU DHABI, UNITED ARAB EMIRATES';
    const form = await pages(await generateCatalogueFacePdf(code, { ...base, jobNumber: 'JOB-77', preCarriage: 'TRUCK', containerNo: 'TEMU8930410, TEMU8930411', containerType: "40'HC", placeOfReceipt: port, pol: port, portOfLoading: port, pod: port, portOfDischarge: port, placeOfDelivery: port } as HblPdfData));
    const text = form[0]!.text.replace(/\s+/g, ' ');
    expect(text.match(/EMIRATES/g)).toHaveLength(4);
    expect(text).toContain("TWO(2X40'HC) CONTAINERS ONLY");
    expect(text).toContain('JOB-77');
    expect(text).toContain('TRUCK');
    expect(real(faults(form))).toEqual([]);
  }, 30_000);

  it('opens every HBL on screen through the same layout as the download', () => {
    const screen = readFileSync(join(__dirname, '../../components/ReportCatalog/HblFormatAutoPdf.tsx'), 'utf8');
    expect(screen).toContain('generateCatalogLayoutPdf');
    expect(screen).not.toMatch(/JasperPilot/);
  });
});
