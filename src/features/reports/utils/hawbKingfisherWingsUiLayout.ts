import type { InvoiceFormatUiLayout } from '../types/invoiceFormatUiLayout.types';
import { HAWB_KINGFISHER_WINGS_CODE } from './generateHawbKingfisherWingsPdf';

/** Catalogue shell for the Kingfisher Wings house Air Waybill. */
export const HAWB_KINGFISHER_WINGS_UI_LAYOUT: InvoiceFormatUiLayout = {
  code: HAWB_KINGFISHER_WINGS_CODE,
  formatNumber: 0,
  name: 'AWB Kingfisher Wings',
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
    partyLeft: { title: "Shipper's Name and Address", lines: [] },
    partyMid: { title: "Consignee's Name and Address", lines: [] },
    fieldGrid: [],
  },
  blocks: [{ type: 'colorfulFooter', variant: 'plain' }],
};
