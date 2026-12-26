import type { KYCUser } from '@/types/kyc';

// Mirrors melon-core src/modules/kyc/close-duplicate.ts. The server is the
// authority; this decides whether to offer the action.

/**
 * A request can be closed as a duplicate only while no agent has claimed or
 * worked on any of its addresses. Note the overall status can read Pending
 * even when one address is already approved, so every address is checked.
 */
export const canCloseAsDuplicate = (user: KYCUser): boolean => {
  if (user.isDeleted || user.status !== 'PENDING') return false;
  if (user.assignedAgent || user.mobileAgentId) return false;
  const addresses = user.addresses && user.addresses.length > 0 ? user.addresses : [];
  return addresses.every(
    (a) => (!a.status || a.status === 'PENDING') && !a.assignedAgent && !a.mobileAgentId && !a.assignedAt,
  );
};

const OBJECT_ID = /[a-f0-9]{24}/i;

/** Accepts a pasted request link (…/kyc/<id>) or a bare id */
export const parseRequestId = (input: string): string | null => {
  const match = input.trim().match(OBJECT_ID);
  return match ? match[0].toLowerCase() : null;
};
