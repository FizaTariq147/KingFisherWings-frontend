export const PARTY_TYPES = [
  'CUSTOMER',
  'AGENT',
  'AIRLINE',
  'SHIPPING_LINE',
  'TRUCKER',
  'CUSTOMS_BROKER',
  'CFS_PORT_AGENT',
  'WAREHOUSE',
  'SUPPLIER',
  'VENDOR',
  'OVERSEAS_AGENT',
  'OTHER',
] as const;

export type PartyType = (typeof PARTY_TYPES)[number];

export const CREDIT_STATUSES = ['ACTIVE', 'ON_HOLD', 'BLACKLISTED'] as const;
export type CreditStatus = (typeof CREDIT_STATUSES)[number];

export const PARTY_TYPE_LABELS: Record<PartyType, string> = {
  CUSTOMER: 'Customer',
  AGENT: 'Agent',
  AIRLINE: 'Airline',
  SHIPPING_LINE: 'Shipping Line',
  TRUCKER: 'Trucker',
  CUSTOMS_BROKER: 'Customs Broker',
  CFS_PORT_AGENT: 'CFS / Port Agent',
  WAREHOUSE: 'Warehouse',
  SUPPLIER: 'Supplier',
  VENDOR: 'Vendor',
  OVERSEAS_AGENT: 'Overseas Agent',
  OTHER: 'Other',
};

export const CREDIT_STATUS_LABELS: Record<CreditStatus, string> = {
  ACTIVE: 'Active',
  ON_HOLD: 'On Hold',
  BLACKLISTED: 'Blacklisted',
};

/**
 * Vendor / Supplier use the AP ledger (vendor statement, purchase invoices /
 * opening balance). All other party types use AR (customer statement / invoices).
 */
export function isApPartyType(partyType: PartyType | string | null | undefined): boolean {
  const t = String(partyType ?? '')
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '_');
  return t === 'VENDOR' || t === 'SUPPLIER';
}

export function partyStatementPath(partyId: string, partyType: PartyType | string): string {
  return isApPartyType(partyType)
    ? `/gl/ap/statement/${partyId}`
    : `/gl/ar/statement/${partyId}`;
}

export const DEFAULT_PARTY_PAGE_SIZE = 20;
