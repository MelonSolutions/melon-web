import {
  KYCHistoryItem,
  REJECTION_CODE_LABELS,
  RejectionCode,
  STATUS_DISPLAY_NAMES,
  VerificationStatus,
} from '@/types/kyc';

const status = (value: unknown) =>
  STATUS_DISPLAY_NAMES[value as VerificationStatus] || String(value ?? 'none');

const ADDRESS_FIELD_LABELS: Record<string, string> = {
  streetNumber: 'street number',
  streetName: 'street name',
  landmark: 'landmark',
  city: 'city',
  lga: 'LGA',
  state: 'state',
  country: 'country',
  latitude: 'map pin',
  longitude: 'map pin',
};

// Automatic changes, by the core job that made them
const JOB_LABELS: Record<string, string> = {
  'kyc-expiration': 'Automatic: nobody claimed it within 7 days',
  'kyc-reclamation': 'Automatic: the agent missed the deadline',
  'job-issue-expiry': 'Automatic: the reported issue wasn’t fixed in time',
};

export function historyActorLabel(item: KYCHistoryItem): string {
  switch (item.actor.type) {
    case 'user':
      return item.actor.name || 'A team member';
    case 'api_key':
      return 'Your system (API)';
    case 'mobile_app':
      return 'Field agent app';
    case 'system':
      return (item.source && JOB_LABELS[item.source]) || 'Melon (automatic)';
    default:
      return 'Unknown';
  }
}

/** Plain-language lines for one history item, e.g. "Status: Pending → Agent Assigned" */
export function historyLines(item: KYCHistoryItem, agentNames: Record<string, string>): string[] {
  if (item.scope === 'request' && item.event === 'created') {
    const count = item.changes.find((c) => c.field === 'addresses')?.to;
    return [typeof count === 'number' ? `Request created with ${count} address${count === 1 ? '' : 'es'}` : 'Request created'];
  }
  if (item.event === 'created') return ['Address added'];
  if (item.event === 'deleted') return [item.scope === 'address' ? 'Address removed' : 'Request deleted permanently'];

  const agent = (id: unknown) => (typeof id === 'string' && agentNames[id]) || 'a field agent';
  const lines: string[] = [];
  const has = (field: string) => item.changes.some((c) => c.field === field);

  for (const c of item.changes) {
    switch (c.field) {
      case 'status':
        lines.push(c.from == null ? `Status set to ${status(c.to)}` : `Status: ${status(c.from)} → ${status(c.to)}`);
        break;
      case 'paymentEligible':
        if (c.to === true) lines.push('Agent will be paid for this visit');
        else if (c.to === false) lines.push('Agent won’t be paid for this visit');
        break;
      case 'assignedAgent':
        if (c.to) lines.push(c.from ? `Agent changed: ${agent(c.from)} → ${agent(c.to)}` : `Assigned to ${agent(c.to)}`);
        else if (c.from) lines.push(`${agent(c.from)} unassigned`);
        break;
      case 'mobileAgentId':
        // Only worth a line when the agent's name isn't already shown
        if (!has('assignedAgent')) lines.push(c.to ? 'Assigned to a field agent' : 'Field agent unassigned');
        break;
      case 'assignedByAdmin':
        if (c.to) lines.push('Assignment made by the Melon team');
        break;
      case 'rejectionCode':
        if (c.to) lines.push(`Category: ${REJECTION_CODE_LABELS[c.to as RejectionCode] || String(c.to)}`);
        break;
      case 'rejectionReason':
        if (c.to) lines.push(`Reason: “${String(c.to)}”`);
        break;
      case 'rejectionNote':
        if (c.to) lines.push(`Note: “${String(c.to)}”`);
        break;
      case 'isDeleted':
        // An archive (re-log, duplicate) explains itself in archivedReason
        if (c.to && has('archivedReason')) break;
        lines.push(c.to ? 'Request deleted' : 'Request restored');
        break;
      case 'archivedReason':
        if (typeof c.to === 'string' && c.to.startsWith('Closed as duplicate')) {
          const note = c.to.split('. Note: ')[1];
          lines.push(has('supersededBy') ? 'Closed as a duplicate of another request' : 'Closed as a duplicate');
          if (note) lines.push(`Note: “${note}”`);
        } else if (c.to) {
          lines.push(String(c.to));
        }
        break;
      // supersededBy: covered by the archivedReason line
      case 'addressDetails': {
        const fields = Array.isArray(c.to) ? c.to : [];
        const labels = [...new Set(fields.map((f) => ADDRESS_FIELD_LABELS[f as string] || String(f)))];
        lines.push(labels.length ? `Address edited (${labels.join(', ')})` : 'Address edited');
        break;
      }
      case 'label':
        lines.push(`Renamed from “${String(c.from ?? '')}” to “${String(c.to ?? '')}”`);
        break;
      // mobileJobId: internal link to the mobile job, not shown
    }
  }
  return lines;
}

export function historyScopeLabel(item: KYCHistoryItem): string | null {
  if (item.scope !== 'address') return null;
  return item.addressLabel || `Address ${(item.addressIndex ?? 0) + 1}`;
}
