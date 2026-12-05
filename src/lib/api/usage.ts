import { fetchWithAuth } from './kyc';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://api.melon.ng';

export interface UsageMonth {
  /** YYYY-MM (UTC) */
  month: string;
  requests: number;
  addresses: number;
  /** Addresses a field agent reported on, by submission month */
  visited: number;
  apiCalls: number;
}

export interface UsageHistory {
  organizationId: string;
  months: UsageMonth[];
}

/** Live usage per month, oldest first. Melon admins may pass an organization. */
export async function getUsageHistory(months = 12, organizationId?: string): Promise<UsageHistory> {
  const params = new URLSearchParams({ months: String(months) });
  if (organizationId) params.set('organizationId', organizationId);
  return fetchWithAuth(`${API_BASE_URL}/kyc/usage?${params}`);
}
