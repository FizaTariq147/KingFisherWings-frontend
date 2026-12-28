/** Live record to the names the HBL draft faces print. A value the record does not have stays blank. */
import { numberToWords } from './numberWords';
import type { AccountsPdfData } from '../accounts/buildAccountsValues';
import type { AccountsValues } from '../accounts/accountsFace.types';
import { buildCatalogueValues } from './buildCatalogueValues';

export type HblPdfData = AccountsPdfData & { numberOfBls?: string; noOfOriginals?: string; blOriginals?: string; originals?: string; preCarriage?: string; executedOn?: string; deliveryAgentLines?: string[] };

const clean = (v: unknown) => String(v ?? '').trim();
const join = (parts: Array<string | undefined>, by = '\n') => parts.filter(Boolean).join(by);
const three = (raw: unknown) => { const n = Number(clean(raw).replace(/[^\d.]/g, '')); return n > 0 ? n.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 }) : ''; };

export function buildHblValues(record: HblPdfData): AccountsValues {
  // Some records carry the freight terms in the incoterm field: "FREIGHT PREPAID / …".
  const inIncoterm = !clean(record.freightTermsNote) && /prepaid|collect/i.test(record.incoterm ?? '');
  const data: HblPdfData = inIncoterm ? { ...record, freightTermsNote: record.incoterm, incoterm: '' } : record;
  const own = buildCatalogueValues(data);
  const t = own.text;
  const issuer = own.blocks.issuer ?? [];
  const containers = (t.containerNos ?? '').split(', ').filter(Boolean);
  const pieces = Number((t.piecesNumber ?? '').replace(/,/g, '')) || 0;
  const net = three(data.netWeight);
  const place = clean(data.executedAt);
  const issueDate = clean(data.executedOn) || clean(data.invoiceDate);
  // One draft prints the date of issue as month, day and year.
  const [, issueDay = '', issueMonth = '', year = ''] = /^(\d{1,2})[-/ ]([A-Za-z]{3,9})[-/ ](\d{2,4})$/.exec(issueDate) ?? [];
  const originals = clean(data.numberOfBls || data.noOfOriginals || data.blOriginals || data.originals);
  const terms = clean(data.freightTermsNote);
  // PREPAID or COLLECT alone is already printed as "FREIGHT …".
  const note = /^(freight\s+)?(prepaid|collect)$/i.test(terms) ? '' : terms;
  const goodsText = join([t.commodity && `STC: ${t.commodity}`, t.freightText, note]);
  const countType = containers.length ? `${containers.length} X ${t.containerType || 'CONTAINER'}` : '';
  const countWords = containers.length ? `${numberToWords(containers.length)}(${containers.length}X${t.containerType || 'CONTAINER'}) ${containers.length === 1 ? 'CONTAINER' : 'CONTAINERS'} ONLY` : '';
  const master = clean(data.mblNo) || clean(data.mawbNo);
  const reference = clean(data.bookingNo) || (clean(data.referenceNo) === master ? '' : clean(data.referenceNo)) || t.jobNumber || '';
  const contLines = own.tables.charges.map((r) => r.contLines ?? '').filter(Boolean);
  // Marks that only repeat the container numbers would print them twice.
  const markParts = (t.marks ?? '').split(/[,;\n]+/).map((m) => m.trim()).filter(Boolean);
  const marks = markParts.every((m) => containers.includes(m)) ? '' : (t.marks ?? '');
  const crowded = containers.length > 6;
  const running = [containers.join(', '), t.containerType, t.sealNo && `SEAL NO: ${t.sealNo}`].filter(Boolean) as string[];
  const cells = crowded ? running : contLines;
  // For drafts whose container column shows only the number and its seal.
  const contSealLines = crowded ? running.filter((r) => r !== t.containerType) : own.tables.charges.flatMap((r) => [r.container, r.sealNo && `SEAL NO: ${r.sealNo}`]).filter(Boolean) as string[];
  // Like the other bills of lading, the organization is the delivery contact unless the record names an agent.
  const contact = join([data.companyPhone && `TEL: ${data.companyPhone}`, data.companyEmail && `EMAIL: ${data.companyEmail}`], ' ');
  const agent = (data.deliveryAgentLines ?? []).map(clean).filter(Boolean);
  return {
    ...own,
    text: {
      ...t, reference, goodsText, packagesGoods: join([t.packages, goodsText]), packagesWeightVolume: join([t.packages, t.weightKgs, t.volumeCbm], ' / '), netNumber: net, netWeight: net && `${net} KGS`, marks,
      issueDate, issueDay, issueMonth: issueMonth.toUpperCase(), issueYear: year.length === 2 ? `20${year}` : year, issuePlace: place, issuePlaceDate: join([place, issueDate], ' '), onBoard: clean(data.shippedOnBoardDate) || clean(data.onBoardDate), freightPayableAt: clean(data.freightPayableAt), preCarriage: clean(data.preCarriage),
      originals: /^\d$/.test(originals) ? `${originals} (${numberToWords(Number(originals))})` : originals, packagesWords: pieces ? `(${numberToWords(pieces)}) ${t.packages} ONLY` : '', piecesWords: pieces ? `${numberToWords(pieces)} PACKAGES` : '',
      annexure: containers.length ? 'AS PER ANNEXURE ATTACHED' : '', containerCount: containers.length ? String(containers.length) : '', prepaidWord: t.freight === 'PREPAID' ? 'PREPAID' : '', collectWord: t.freight === 'COLLECT' ? 'COLLECT' : '',
      containerCountType: countType, containerCountWords: countWords, countTypePackages: join([countType, t.packages], ' / '), contType: join([containers.join(', '), t.containerType], ' - '), container: containers.join(', '),
      placeOfReceipt: t.placeOfReceipt || t.pol || '', placeOfDelivery: t.placeOfDelivery || t.pod || '', mode: t.loadType ?? '', issuerName: t.companyName ?? '', logoName: own.logoUrl ? '' : (t.companyName ?? ''),
    },
    blocks: { ...own.blocks, issuerAddress: issuer.slice(1), agent: agent.length ? agent : [t.companyName, data.companyAddress, contact].map(clean).filter(Boolean), contLines: cells, contSealLines, contSealMarks: [...contSealLines, marks].filter(Boolean), contMarks: [...cells, marks].filter(Boolean) },
  };
}
