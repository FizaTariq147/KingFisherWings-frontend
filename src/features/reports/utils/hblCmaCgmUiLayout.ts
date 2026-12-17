import type { InvoiceFormatUiLayout } from '../types/invoiceFormatUiLayout.types';
import { HBL_CMA_CGM_SHIPPING_INSTRUCTIONS_CODE } from './generateHblCmaCgmShippingInstructionsPdf';

/**
 * Catalogue shell for HBL Shipping Instructions.
 * Live PDF uses generateHblCmaCgmShippingInstructionsPdf (not html2canvas of this shell).
 * formatNumber 0 + list pin keeps it at the top of the HBL band.
 */
export const HBL_CMA_CGM_UI_LAYOUT: InvoiceFormatUiLayout = {
  code: HBL_CMA_CGM_SHIPPING_INSTRUCTIONS_CODE,
  formatNumber: 0,
  name: 'HBL Shipping Instructions',
  paper: 'A4',
  orientation: 'portrait',
  rtl: false,
  theme: {
    primary: '#101828',
    accent: '#1B3A6B',
    fill: '#D0D8E0',
    panel: '#E8EEF4',
    orange: '#F7A21C',
    red: '#DE1F26',
    cyan: '#9AD7FF',
    ink: '#101828',
    gray: '#656565',
    white: '#FFFFFF',
  },
  branding: {
    company: '',
    address: '',
    web: '',
    logo: 'kingfisher',
  },
  demo: {
    hblBlTitle: 'BILL OF LADING',
    hblCargoHeaders: [
      'MARKS & NOS',
      'NO AND KIND OF PACKAGES',
      'DESCRIPTION OF PACKAGES AND GOODS',
      'GROSS WEIGHT',
      'TARE',
      'MEASUREMENT',
    ],
    hblCargoRows: [],
    partyLeft: { title: 'SHIPPER', lines: [] },
    partyMid: { title: 'CONSIGNEE', lines: [] },
    partyNotify: { title: 'NOTIFY PARTY', lines: [] },
    fieldGrid: [],
  },
  blocks: [
    { type: 'hblBlShell', embedLogo: true, variant: 'jasper' },
    { type: 'hblFreightSignature', variant: 'blClosing' },
    { type: 'colorfulFooter', variant: 'plain' },
  ],
};
