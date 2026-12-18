import { authFetch, getAccessToken } from '@/lib/auth/session';
import { NETWORK_ERROR_MESSAGE, userMessage } from './user-message';

/**
 * Marketplace seller visits (Melon staff only). Kajari's backend relays these
 * to the Melonverse marketplace, which keeps the visits and verifies sellers.
 */
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://api.melon.ng';

export type RetailerQueue = 'needs_visit' | 'visit_open' | 'in_review' | 'not_visited' | 'verified' | 'paused' | 'all';
export type VisitReason = 'first_payout' | 'earnings_threshold' | 'risk_escalated' | 'listing_reported' | 'open_dispute';
export type VisitStatus = 'open' | 'assigned' | 'submitted' | 'changes_requested' | 'approved' | 'rejected' | 'cancelled' | 'expired';

export interface RetailerRow {
  id: string;
  code: string | null;
  retailerId: string;
  businessName: string | null;
  ownerName: string | null;
  phone: string | null;
  address: string | null;
  lga: string | null;
  city: string | null;
  state: string | null;
  location: { lat: number; lng: number } | null;
  accountStatus: string;
  pausedReason: string | null;
  visitReasons: VisitReason[];
  totalEarnings: number;
  verification: string;
  queue: Exclude<RetailerQueue, 'all'>;
  openVisit: { code: string; status: VisitStatus; agentId: string | null; dueAt: string | null } | null;
  signedUpAt: string | null;
}

export interface RetailerList {
  total: number;
  page: number;
  limit: number;
  counts: Record<RetailerQueue, number>;
  items: RetailerRow[];
}

/** One retailer for the visit page. No payout account or sales: those are in the Melonverse console. */
export interface RetailerDetail extends RetailerRow {
  email: string | null;
  country: string | null;
  pendingBalance: number;
  datasets: Array<{ id: string; title: string | null; status: string | null; createdAt: string | null }>;
  verificationDetail: {
    status: string;
    requirements: Array<{ key: string; label: string; met: boolean }>;
    decision: { status: string | null; reason: string | null; at: string | null } | null;
    expiresAt: string | null;
    recheckDueAt: string | null;
  };
  visits: Array<{
    id: string;
    code: string;
    kind: 'initial' | 'recheck';
    status: VisitStatus;
    dispatchMode: 'direct' | 'open';
    agent: { id: string; name: string | null; code: string | null } | null;
    flags: string[];
    dueAt: string | null;
    createdAt: string | null;
    submittedAt: string | null;
    reportedFrom: { lat: number; lng: number; accuracyM: number | null } | null;
    distanceM: number | null;
    review: { outcome: string; note: string | null; at: string | null } | null;
  }>;
}

export interface FieldAgent {
  id: string;
  code: string;
  name: string;
  phone: string | null;
  town: string | null;
  lga: string | null;
  state: string | null;
}

export interface VisitRow {
  id: string;
  code: string;
  status: VisitStatus;
  kind: 'initial' | 'recheck';
  dispatchMode: 'direct' | 'open';
  seller: { id: string; name: string | null } | null;
  agent: { id: string; name: string | null; code: string } | null;
  flags: string[];
  dueAt: string | null;
  createdAt: string;
  submittedAt?: string | null;
  [key: string]: unknown;
}

export interface VisitReport {
  submittedAt: string;
  lat?: number | null;
  lng?: number | null;
  accuracyM?: number | null;
  timeOnSiteSec?: number | null;
  businessConfirmed: boolean;
  businessName?: string | null;
  contactConfirmed: boolean;
  ownerIdSighted: boolean;
  tradingObserved?: boolean;
  conflictDeclared?: boolean;
  recordSample?: { checked: boolean; recordsCompared: number; matched: number; note?: string | null } | null;
  photos?: Array<{ url: string; tag?: string | null }>;
  notes?: string | null;
  [key: string]: unknown;
}

export interface VisitDetail extends VisitRow {
  claimTtlHours?: number;
  claimedAt?: string | null;
  claimExpiresAt?: string | null;
  reward?: { amount: number; isCustom: boolean; currency: string };
  pastDue?: boolean;
  inPool?: boolean;
  poolEligibility?: { countries?: string[]; regions?: string[]; states?: string[]; lgas?: string[]; cities?: string[]; postalCodes?: string[] } | null;
  reviewedAt?: string | null;
  /** How to reach the agent (staff only) */
  agentContact?: { phone: string | null; area: string | null } | null;
  /** Kajari staff email, or "Melonverse admin console" */
  sentBy?: string | null;
  agentPickedBy?: string | null;
  /** Where the agent was when they claimed it from the area pool */
  claimedFrom?: { lat: number; lng: number; accuracyM?: number | null; beyondM: number | null } | null;
  updatedAt?: string | null;
  expectedLocation: { lat: number; lng: number; address?: string } | null;
  instructions: string | null;
  report: VisitReport | null;
  review: { outcome: string; note: string | null; by: string; at: string } | null;
}

export interface CreateVisitInput {
  dispatchMode: 'direct' | 'open';
  agentId?: string;
  kind?: 'initial' | 'recheck';
  dueAt?: string;
  instructions?: string;
  rewardAmount?: number;
}

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = typeof window !== 'undefined' ? getAccessToken() : null;
  if (token) headers.Authorization = `Bearer ${token}`;
  let res: Response;
  try {
    res = await authFetch(`${API_BASE_URL}/admin/seller-visits${path}`, { ...init, headers });
  } catch {
    throw new Error(NETWORK_ERROR_MESSAGE);
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    // The marketplace's 503s carry a message written for staff
    const message =
      res.status === 503 && typeof body?.message === 'string' ? body.message : userMessage(res.status, body);
    throw new Error(message);
  }
  return res.json();
}

const qs = (q: Record<string, string | number | undefined>) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) if (v !== undefined && v !== '') p.set(k, String(v));
  const s = p.toString();
  return s ? `?${s}` : '';
};

export const sellerVisitsApi = {
  retailers: (q: { queue?: RetailerQueue; search?: string; page?: number; limit?: number }) =>
    call<RetailerList>(`/retailers${qs(q)}`),
  retailer: (id: string) => call<RetailerDetail>(`/retailers/${encodeURIComponent(id)}`),
  agents: (q: { search?: string; state?: string }) => call<FieldAgent[]>(`/agents${qs({ ...q, limit: 20 })}`),
  visits: (q: { status?: string; page?: number; limit?: number }) =>
    call<{ total: number; items: VisitRow[] }>(`/visits${qs(q)}`),
  visit: (ref: string) => call<VisitDetail>(`/visits/${encodeURIComponent(ref)}`),
  createVisit: (sellerId: string, input: CreateVisitInput) =>
    call<VisitDetail>(`/sellers/${encodeURIComponent(sellerId)}/visits`, { method: 'POST', body: JSON.stringify(input) }),
  review: (ref: string, outcome: 'approved' | 'changes_requested' | 'rejected', note?: string) =>
    call<VisitDetail>(`/visits/${encodeURIComponent(ref)}/review`, {
      method: 'POST',
      body: JSON.stringify({ outcome, ...(note ? { note } : {}) }),
    }),
  cancel: (ref: string) => call<VisitDetail>(`/visits/${encodeURIComponent(ref)}/cancel`, { method: 'POST', body: '{}' }),
};
