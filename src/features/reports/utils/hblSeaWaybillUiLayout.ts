import type { InvoiceFormatUiLayout } from '../types/invoiceFormatUiLayout.types';
import { HBL_SEA_WAYBILL_CODE } from './generateHblSeaWaybillPdf';

/**
 * Catalogue shell for HBL Sea Waybill (non-negotiable).
 * Live PDF uses generateHblSeaWaybillPdf — listed directly under Shipping Instructions.
 */
export const HBL_SEA_WAYBILL_UI_LAYOUT: InvoiceFormatUiLayout = {
  code: HBL_SEA_WAYBILL_CODE,
  formatNumber: 1,
  name: 'HBL Sea Waybill',
  paper: 'A4',
  orientation: 'portrait',
  rtl: false,
  theme: {
    primary: '#0D284A',
    accent: '#142848',
    fill: '#EAECEF',
    panel: '#F4F5F7',
    orange: '#F7A21C',
    red: '#DE1F26',
    cyan: '#9AD7FF',
    ink: '#0D0D14',
    gray: '#404650',
    white: '#FFFFFF',
  },
  branding: {
    company: '',
    address: '',
    web: '',
    logo: 'kingfisher',
  },
  demo: {
    hblBlTitle: 'SEA WAYBILL',
    hblCargoHeaders: [
      'Container No./Seal No. Marks and Numbers',
      'No.of Containers or Other Pkgs',
      'Description of Packages and Goods',
      'Gross Weight',
      'Measurement',
    ],
    hblCargoRows: [],
    partyLeft: { title: 'SHIPPER', lines: [] },
    partyMid: { title: 'CONSIGNEE', lines: [] },
    partyNotify: { title: 'NOTIFY PARTY', lines: [] },
    fieldGrid: [],
  },
  blocks: [
    { type: 'hblBlShell', embedLogo: true, variant: 'ocean' },
    { type: 'hblFreightSignature', variant: 'blClosing' },
    { type: 'colorfulFooter', variant: 'plain' },
  ],
};
