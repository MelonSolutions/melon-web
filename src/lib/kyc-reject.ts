import type { AddressData, KYCUser, RejectionCode, VerificationStatus } from '@/types/kyc';
import { REJECTION_CODE_LABELS } from '@/types/kyc';

// Mirrors melon-core src/modules/kyc/request-decision.ts. The server is the
// authority; this only lets the page explain what a reject will do.

const OPEN_STATUSES: VerificationStatus[] = ['PENDING', 'ASSIGNED', 'IN_REVIEW', 'VERIFICATION_SUBMITTED'];
const PAID_STATUSES: VerificationStatus[] = ['VERIFIED', 'NOT_APPROVED'];

export type RejectEffect =
  | 'unclaimed' // nobody claimed it: closing it affects no agent
  | 'in_field' // an agent claimed it or is visiting: they are not paid
  | 'submitted' // the agent sent a report: rejecting it means they are not paid
  | 'keeps_decision'; // already decided: unchanged

export interface RequestAddress {
  index: number;
  label: string;
  status?: VerificationStatus;
  effect: RejectEffect;
}

/** A request's addresses, or the request itself for a legacy single-address record */
export const requestAddresses = (user: KYCUser): RequestAddress[] => {
  const list: Pick<AddressData, 'label' | 'status'>[] =
    user.addresses && user.addresses.length > 0
      ? user.addresses
      : [{ label: 'Address', status: user.status }];
  return list.map((a, index) => {
    const status = a.status;
    let effect: RejectEffect = 'keeps_decision';
    if (!status || status === 'PENDING') effect = 'unclaimed';
    else if (status === 'ASSIGNED' || status === 'IN_REVIEW') effect = 'in_field';
    else if (status === 'VERIFICATION_SUBMITTED') effect = 'submitted';
    return { index, label: a.label || `Address ${index + 1}`, status, effect };
  });
};

/** Same rule the server applies: there must be an open address left to close */
export const canRejectRequest = (user: KYCUser): boolean => {
  if (user.status === 'REJECTED' || user.status === 'VERIFIED') return false;
  const addresses = requestAddresses(user);
  const hasPaid = addresses.some((a) => a.status && PAID_STATUSES.includes(a.status));
  const hasOpen = addresses.some((a) => !a.status || OPEN_STATUSES.includes(a.status));
  return !hasPaid || hasOpen;
};

export const AGENT_FAULT_CODES: RejectionCode[] = ['AGENT_WRONG_LOCATION', 'AGENT_POOR_EVIDENCE'];
export const CUSTOMER_FAULT_CODES: RejectionCode[] = [
  'CUSTOMER_UNREACHABLE',
  'CUSTOMER_NOT_AVAILABLE',
  'CUSTOMER_UNCOOPERATIVE',
  'CUSTOMER_RELOCATED',
  'CUSTOMER_WITHDREW',
];

const groupOf = (code: RejectionCode): string => {
  if (AGENT_FAULT_CODES.includes(code)) return "Agent's work";
  if (CUSTOMER_FAULT_CODES.includes(code)) return 'Customer';
  return 'Request or address';
};

/** Category options grouped by who the reason is about */
export const groupedRejectionOptions = () => [
  { value: '', label: 'Select a category' },
  ...(Object.keys(REJECTION_CODE_LABELS) as RejectionCode[]).map((code) => ({
    value: code,
    label: REJECTION_CODE_LABELS[code],
    group: groupOf(code),
  })),
];
