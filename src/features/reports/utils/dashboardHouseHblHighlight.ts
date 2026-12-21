/** House Kingfisher Wings HBL / AWB — listed first and marked in red on the dashboard. */
export function isDashboardHouseHblHighlight(code: string | null | undefined): boolean {
  return /^HBL_KINGFISHER_WINGS$/i.test(String(code || '').trim());
}

export function isDashboardHouseHawbHighlight(code: string | null | undefined): boolean {
  return /^HAWB_KINGFISHER_WINGS$/i.test(String(code || '').trim());
}

export function isDashboardHouseFormatHighlight(code: string | null | undefined): boolean {
  return isDashboardHouseHblHighlight(code) || isDashboardHouseHawbHighlight(code);
}

export const DASHBOARD_HOUSE_HBL_NAME = 'HBL Kingfisher Wings';
export const DASHBOARD_HOUSE_HAWB_NAME = 'AWB Kingfisher Wings';
