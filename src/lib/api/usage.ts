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
export async function getUsageHistory(opts: {
  from?: string;
  to?: string;
  months?: number;
  organizationId?: string;
}): Promise<UsageHistory> {
  const params = new URLSearchParams();
  if (opts.from && opts.to) {
    params.set('from', opts.from);
    params.set('to', opts.to);
  } else {
    params.set('months', String(opts.months ?? 12));
  }
  if (opts.organizationId) params.set('organizationId', opts.organizationId);
  return fetchWithAuth(`${API_BASE_URL}/kyc/usage?${params}`);
}
