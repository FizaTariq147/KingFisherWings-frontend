import type { InvoiceFormatUiLayout } from '../types/invoiceFormatUiLayout.types';
import { HBL_KINGFISHER_WINGS_DRAFT_11_CODE } from './generateHblKingfisherWingsDraft11Pdf';

/**
 * Catalogue shell for Kingfisher Wings Draft 1.1 house Bill of Lading.
 * Live PDF uses generateHblKingfisherWingsDraft11Pdf.
 */
export const HBL_KINGFISHER_WINGS_DRAFT_11_UI_LAYOUT: InvoiceFormatUiLayout = {
  code: HBL_KINGFISHER_WINGS_DRAFT_11_CODE,
  formatNumber: 0,
  name: 'HBL Kingfisher Wings Draft 1.1',
  paper: 'A4',
  orientation: 'portrait',
  rtl: false,
  theme: {
    primary: '#0D357A',
    accent: '#0D3F7A',
    fill: '#FDC47D',
    panel: '#E8F0FA',
    orange: '#FD7B01',
    red: '#D4141A',
    cyan: '#9AD7FF',
    ink: '#0D1A2E',
    gray: '#5A6570',
    white: '#FFFFFF',
  },
  branding: {
    company: '',
    address: '',
    web: '',
    logo: 'kingfisher',
  },
  demo: {
    hblBlTitle: 'DRAFT',
    hblCargoHeaders: [
      'Container Nos. & Seal Nos. Marks & Numbers',
      'Quantity & Packages',
      'Description of Goods',
      'Gross Weight (KGs)',
    ],
    hblCargoRows: [],
    partyLeft: { title: 'Shipper/Exporter', lines: [] },
    partyMid: { title: 'Consignee', lines: [] },
    partyNotify: { title: 'Notify Party', lines: [] },
    fieldGrid: [],
  },
  blocks: [
    { type: 'hblBlShell', embedLogo: true, variant: 'ocean' },
    { type: 'hblFreightSignature', variant: 'blClosing' },
    { type: 'colorfulFooter', variant: 'plain' },
  ],
};
