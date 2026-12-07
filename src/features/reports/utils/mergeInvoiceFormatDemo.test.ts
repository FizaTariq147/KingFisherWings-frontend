import { describe, expect, it } from 'vitest';
import type { InvoiceFormatUiLayout } from '../types/invoiceFormatUiLayout.types';
import { mergeInvoiceFormatDemo } from './mergeInvoiceFormatDemo';

const fresaLayout = {
  code: 'TAX_INVOICE_1',
  formatNumber: 1,
  name: 'Tax Invoice Format 1',
  paper: 'A4' as const,
  theme: {
    primary: '#000',
    accent: '#000',
    fill: '#fff',
    panel: '#fff',
    orange: '#f00',
    red: '#f00',
    cyan: '#0ff',
    ink: '#000',
    gray: '#666',
    white: '#fff',
  },
  branding: {
    company: 'Fresa Demo Co',
    address: 'Demo St',
    web: 'demo.example',
    phone: '+971 0 000 0000',
    email: 'inquiry@kingfishertec.com',
    logo: 'kingfisher' as const,
  },
  demo: {
    invoiceNo: 'MAAINV1900717',
    invoiceDate: '28-JAN-19',
    billToName: '4G LOGISTICS INDIA PVT LTD',
    billToAddress: 'Chennai',
    billToPhone: '+91 000',
    billToGstin: 'GSTNO123',
    creditTerm: '30 DAYS',
    words: 'Rupee Seventeen Thousand Three Hundred Eighty-Four Only',
    taxAmountLines: ['GST18-SGST9% 792.00', 'GST18-CGST9% 792.00'],
    tax: '1,584.00',
    total: '17,384.00',
    subtotal: '15,800.00',
    currency: 'INR',
    vatNo: 'DEMO-VAT',
    tinNo: 'DEMO-TIN',
    bankLines: [
      'Beneficiary Name: KingFisher Logistic',
      'Bank : HDFC',
      'A/c No : XXXXXXXXXXX',
    ],
    containerHeaders: ['Container No.', 'Type', 'No of Pcs', 'Gross Weight'],
    containerRow: ['TCNU9876543', "20' DC", '125 PACKAGES', '18,000.000 K'],
    fieldGrid: [
      { k: 'Shipper', v: '4G LOGISTICS INDIA PVT LTD' },
      { k: 'Consignee', v: 'AL NASER TRADING COMPANY LLC' },
      { k: 'HBL / HAWB', v: 'HBLDEMO' },
      { k: 'MBL / MAWB', v: 'MBLDEMO' },
    ],
    metaRows: [{ k: 'Invoice No./Date', v: 'MAAINV1900717 / 28-JAN-19 (CREATED)' }],
    tableHeaders: ['Description', 'SAC', 'Qty', 'Rate', 'Amount'],
    tableRows: [['Ocean Freight', '9967', '1', '100.00', '100.00']],
  },
  blocks: [],
} satisfies InvoiceFormatUiLayout;

describe('mergeInvoiceFormatDemo entityBound wipe', () => {
  it('replaces Fresa sample slots with live invoice+job data and blanks the rest', () => {
    const merged = mergeInvoiceFormatDemo(fresaLayout, {
      entityBound: true,
      invoiceNumber: 'INV-1001',
      invoiceDate: '2026-03-01',
      billToName: 'Live Customer LLC',
      billToAddress: 'Dubai Marina',
      billToGstin: '100123456700003',
      shipperLines: ['Live Shipper Co'],
      consigneeLines: ['Live Consignee Co'],
      hblNo: 'HBL-99',
      referenceNo: 'MBL-88',
      containerNo: 'MSCU1234567',
      pieces: '2',
      grossWeight: '1200',
      currencyCode: 'AED',
      subtotal: '1,000.00',
      tax: '50.00',
      total: '1,050.00',
      vatNo: 'ORG-VAT-9',
      bankName: 'Emirates NBD',
      bankAccountNumber: '1234567890',
      bankIban: 'AE070000000000',
      bankSwift: 'EBILAEAD',
      lines: [{ description: 'Freight', qty: '1', rate: '1,000.00', amount: '1,000.00' }],
      companyName: 'Org Tenant',
      companyPhone: '+971 4 111 1111',
      companyEmail: 'ops@org.example',
    });

    const demo = merged.demo;
    expect(demo.invoiceNo).toBe('INV-1001');
    expect(demo.billToName).toBe('Live Customer LLC');
    expect(demo.billToGstin).toBe('100123456700003');
    expect(demo.creditTerm).toBe('');
    expect(demo.words).toBe('');
    expect(demo.vatNo).toBe('ORG-VAT-9');
    expect(demo.tinNo).toBe('');
    expect(demo.taxAmountLines).toEqual(['Tax 50.00']);
    expect(demo.bankLines?.join(' ')).toContain('Emirates NBD');
    expect(demo.bankLines?.join(' ')).not.toMatch(/HDFC/i);
    expect(demo.containerRow?.[0]).toBe('MSCU1234567');
    expect(demo.fieldGrid?.find((f) => f.k === 'Shipper')?.v).toBe('Live Shipper Co');
    expect(demo.fieldGrid?.find((f) => f.k === 'Consignee')?.v).toBe('Live Consignee Co');
    expect(demo.metaRows?.[0]?.v).toContain('INV-1001');
    expect(JSON.stringify(demo)).not.toMatch(/MAAINV|4G LOGISTICS|AL NASER|GSTNO|Rupee Seventeen/i);
    expect(merged.branding.company).toBe('Org Tenant');
    expect(merged.branding.email).toBe('ops@org.example');
  });

  it('clears demo banks/containers/words when bound but values are missing', () => {
    const merged = mergeInvoiceFormatDemo(fresaLayout, {
      entityBound: true,
      invoiceNumber: 'INV-2',
      total: '10.00',
    });
    expect(merged.demo.words).toBe('');
    expect(merged.demo.bankLines).toEqual([]);
    expect(merged.demo.taxAmountLines).toEqual([]);
    expect(merged.demo.billToGstin).toBe('');
    expect(merged.demo.containerRow?.every((c) => !c)).toBe(true);
  });
});
