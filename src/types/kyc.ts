
export type VerificationStatus = 
  | 'PENDING' 
  | 'ASSIGNED'
  | 'IN_REVIEW'
  | 'VERIFICATION_SUBMITTED'
  | 'VERIFIED'
  | 'NOT_APPROVED'
  | 'REJECTED'
  | 'EXPIRED';

export type DocumentType = 
  | 'ID_CARD' 
  | 'PROOF_OF_ADDRESS' 
  | 'PASSPORT_PHOTO' 
  | 'UTILITY_BILL'
  | 'OTHER';

export type LoanType = 'PERSONAL' | 'BUSINESS' | 'DOCUMENT_VERIFICATION' | 'NEW_CUSTOMER';

export const LOAN_TYPE_LABELS: Record<string, string> = {
  PERSONAL: 'Personal Loan',
  BUSINESS: 'Business Loan',
  DOCUMENT_VERIFICATION: 'Document Verification (Purchase Order, Invoices)',
  NEW_CUSTOMER: 'New Customer Verification',
};

export function formatLoanType(loanType?: string): string {
  if (!loanType) return '';
  return LOAN_TYPE_LABELS[loanType] || loanType.toLowerCase();
}

export type CustomerType = 'FIRST_TIME' | 'RETURNING';

export const CUSTOMER_TYPE_OPTIONS: { value: CustomerType; label: string }[] = [
  { value: 'FIRST_TIME', label: 'First time customer' },
  { value: 'RETURNING', label: 'Return customer' },
];

export function formatCustomerType(customerType?: string): string {
  return CUSTOMER_TYPE_OPTIONS.find((o) => o.value === customerType)?.label || '';
}

export function isSycamoreOrganization(organization?: { name?: string; domain?: string } | null): boolean {
  const name = (organization?.name || '').toLowerCase();
  const domain = (organization?.domain || '').toLowerCase();
  return name.includes('sycamore') || domain.includes('sycamore');
}

// Rejection category, stored next to the free-text rejectionReason
export type RejectionCode =
  | 'CUSTOMER_UNREACHABLE'
  | 'ADDRESS_DOES_NOT_EXIST'
  | 'FAKE_ADDRESS'
  | 'CUSTOMER_NOT_AVAILABLE'
  | 'INCORRECT_ADDRESS'
  | 'DUPLICATE_REQUEST'
  | 'CUSTOMER_WITHDREW'
  | 'CUSTOMER_UNCOOPERATIVE'
  | 'INCOMPLETE_DOCUMENTS'
  | 'CUSTOMER_RELOCATED'
  | 'AGENT_WRONG_LOCATION'
  | 'AGENT_POOR_EVIDENCE'
  | 'OUT_OF_COVERAGE'
  | 'OTHER';

export const REJECTION_CODE_LABELS: Record<RejectionCode, string> = {
  // Agent's work (used when rejecting a submitted verification)
  AGENT_WRONG_LOCATION: 'Agent verified wrong location',
  AGENT_POOR_EVIDENCE: 'Agent evidence poor / incomplete',
  // Customer
  CUSTOMER_UNREACHABLE: 'Customer unreachable',
  CUSTOMER_NOT_AVAILABLE: 'Customer not available',
  CUSTOMER_UNCOOPERATIVE: 'Customer uncooperative',
  CUSTOMER_RELOCATED: 'Customer relocated',
  CUSTOMER_WITHDREW: 'Customer withdrew / loan cancelled',
  // Request / address
  INCORRECT_ADDRESS: 'Incorrect or incomplete address',
  ADDRESS_DOES_NOT_EXIST: 'Address does not exist',
  FAKE_ADDRESS: 'Fake address',
  DUPLICATE_REQUEST: 'Duplicate request',
  INCOMPLETE_DOCUMENTS: 'Incomplete documents',
  OUT_OF_COVERAGE: 'Outside coverage / no agent available',
  OTHER: 'Other',
};

export const REJECTION_CODE_OPTIONS = [
  { value: '', label: 'Select a category' },
  ...(Object.keys(REJECTION_CODE_LABELS) as RejectionCode[]).map((code) => ({
    value: code,
    label: REJECTION_CODE_LABELS[code],
  })),
];

export interface VerificationData {
  verifiedLatitude?: number;
  verifiedLongitude?: number;
  verifiedAddress?: string;
  verificationPhotos?: Array<{ url: string; tag?: string } | string>;
  agentNotes?: string;
  residencyConfirmed?: ResidencyConfirmation;
  residencyConfirmedBy?: ResidencyConfirmedBy;
  verifiedAt?: string;
}

// Agent's answer to "does the customer live here?"; absent on reports from
// app builds that predate the question
export type ResidencyConfirmation = 'yes' | 'no' | 'unable_to_confirm';
export type ResidencyConfirmedBy =
  | 'customer'
  | 'household_member'
  | 'neighbour'
  | 'security'
  | 'landlord'
  | 'other';

export const RESIDENCY_LABELS: Record<ResidencyConfirmation, string> = {
  yes: 'Yes',
  no: 'No',
  unable_to_confirm: 'Unable to confirm',
};

export const RESIDENCY_BY_LABELS: Record<ResidencyConfirmedBy, string> = {
  customer: 'customer',
  household_member: 'household member',
  neighbour: 'neighbour',
  security: 'security',
  landlord: 'landlord',
  other: 'other',
};

/** "No (by security)", or null when the agent wasn't asked */
export function formatResidency(vd?: VerificationData): string | null {
  if (!vd?.residencyConfirmed) return null;
  const label = RESIDENCY_LABELS[vd.residencyConfirmed] ?? vd.residencyConfirmed;
  const by =
    vd.residencyConfirmedBy && vd.residencyConfirmed !== 'unable_to_confirm'
      ? ` (by ${RESIDENCY_BY_LABELS[vd.residencyConfirmedBy] ?? vd.residencyConfirmedBy})`
      : '';
  return label + by;
}

// Melon staff context on an agent's report. Append-only: there is no edit or
// delete, so the agent's own notes always stay as filed.
export interface ReviewNote {
  text: string;
  authorId?: string;
  authorName: string;
  createdAt: string;
}

export interface AddressData {
  label: string;
  streetNumber?: string;
  streetName?: string;
  landmark?: string;
  city?: string;
  lga?: string;
  state?: string;
  country?: string;
  latitude?: number;
  longitude?: number;
  /** exact: Google matched the address itself; approximate: only the area. Unset: client-supplied */
  pinPrecision?: 'exact' | 'approximate';
  status?: VerificationStatus;
  verificationData?: VerificationData;
  reviewNotes?: ReviewNote[];
  mobileJobId?: string;
  // Per-address claim: different agents can take different addresses
  assignedAt?: string;
  assignedAgent?: string;
  mobileAgentId?: string;
  notes?: string;
  relogReason?: string;
  rejectionReason?: string;
  rejectionCode?: RejectionCode;
  rejectionNote?: string;
  isDeleted?: boolean;
  rejectionEvidence?: {
    url: string;
    tag?: string;
  }[];
}

export interface KYCUser {
  _id?: string;
  id?: string;
  loanId?: string;
  loanType?: LoanType;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  occupation: string;
  customerType?: CustomerType;
  bvn?: string;
  nin?: string;
  passportNumber?: string;
  addresses?: AddressData[];
  streetNumber?: string;
  streetName?: string;
  landmark?: string;
  city?: string;
  lga?: string;
  state?: string;
  country?: string;
  notes?: string;
  relogReason?: string;
  // Earlier request(s) this one duplicates (set when created with a relogReason)
  relogOf?: string[];
  environment?: 'live' | 'sandbox';
  latitude?: number;
  longitude?: number;
  /** exact: Google matched the address itself; approximate: only the area. Unset: client-supplied */
  pinPrecision?: 'exact' | 'approximate';
  status: VerificationStatus;
  hasOpenIssue?: boolean;
  documents: KYCDocument[];
  verificationDate?: string;
  rejectionReason?: string;
  rejectionCode?: RejectionCode;
  rejectionNote?: string;
  rejectionEvidence?: {
    url: string;
    tag?: string;
  }[];
  assignedAgent?: {
    _id: string;
    firstName: string;
    lastName: string;
    email: string;
  } | string;
  assignedAt?: string;
  mobileAgentId?: string;
  agentNotes?: string;
  verifiedAddress?: string;
  verifiedAt?: string;
  verificationData?: VerificationData;
  mobileJobId?: string;
  organization?: {
    _id: string;
    name: string;
  };
  requestMetadata?: {
    ipAddress?: string;
    userAgent?: string;
    device?: string;
    browser?: string;
    os?: string;
    location?: {
      city?: string;
      region?: string;
      country?: string;
      isp?: string;
      latitude?: number;
      longitude?: number;
    };
  };
  isDeleted?: boolean;
  submittedAt: string;
  updatedAt: string;
  createdAt: string;
}

export interface KYCDocument {
  _id?: string;
  id?: string;
  documentType: DocumentType;
  fileName: string;
  fileUrl: string;
  fileType: string;
  fileSize: number;
  uploadedAt: string;
  verified: boolean;
  ocrData?: OCRData;
}

export interface OCRData {
  extractedText: string;
  confidence: number;
  detectedFields: Record<string, string>;
  mismatches?: string[];
}

export interface KYCDashboardStats {
  totalUsers: number;
  pending: number;
  assigned: number;
  inReview: number;
  verificationSubmitted: number;
  verified: number;
  rejected: number;
  timeSeries?: {
    date: string;
    pending: number;
    verified: number;
    rejected: number;
    total: number;
  }[];
  orgBreakdown?: {
    _id: string;
    name: string;
    total: number;
    verified: number;
    rejected: number;
  }[];
  geographicBreakdown?: {
    state: string;
    count: number;
    verified: number;
  }[];
  locations?: {
    _id?: string;
    lat: number;
    lng: number;
    status: string;
    customer: string;
    phone?: string;
    streetNumber?: string;
    streetName?: string;
    landmark?: string;
    city?: string;
    lga?: string;
    state?: string;
    country?: string;
    loanId?: string;
    loanType?: string;
    submittedAt?: string;
    verifiedAt?: string;
    rejectionReason?: string;
    rejectionNote?: string;
    verificationData?: {
      verifiedAddress?: string;
      verifiedLatitude?: number;
      verifiedLongitude?: number;
      agentNotes?: string;
    };
  }[];
  availableMonths?: string[];
}

export interface CreateKYCUserRequest {
  loanId?: string;
  organizationId?: string;
  loanType?: LoanType;
  firstName: string;
  lastName: string;
  email?: string;
  phone: string;
  occupation?: string;
  customerType?: CustomerType;
  bvn?: string;
  nin?: string;
  relogReason?: string;
  passportNumber?: string;
  addresses?: AddressData[];
  streetNumber?: string;
  streetName?: string;
  landmark?: string;
  city?: string;
  lga?: string;
  state?: string;
  country?: string;
  notes?: string;
  latitude?: number;
  longitude?: number;
}

export interface UpdateKYCUserRequest {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  occupation?: string;
  customerType?: CustomerType;
  loanId?: string;
  loanType?: LoanType;
  bvn?: string;
  nin?: string;
  passportNumber?: string;
  addresses?: AddressData[];
  streetNumber?: string;
  streetName?: string;
  landmark?: string;
  city?: string;
  lga?: string;
  state?: string;
  country?: string;
  notes?: string;
  status?: VerificationStatus;
  assignedAgent?: string;
  agentNotes?: string;
  latitude?: number;
  longitude?: number;
  rejectionReason?: string;
  rejectionCode?: RejectionCode;
  rejectionNote?: string;
  rejectionEvidence?: {
    url: string;
    tag?: string;
  }[];
}

/** One line of a request's change history (GET /kyc/:id/audit-logs) */
export interface KYCHistoryItem {
  id: string;
  at: string;
  scope: 'request' | 'address';
  addressIndex?: number;
  addressLabel?: string;
  event: 'created' | 'updated' | 'deleted';
  changes: { field: string; from: unknown; to: unknown }[];
  actor: {
    type: 'user' | 'api_key' | 'mobile_app' | 'system' | 'unknown';
    name: string | null;
  };
  /** Job name for automatic changes; route for Melon staff */
  source?: string;
}

export interface KYCHistory {
  logs: KYCHistoryItem[];
  /** Agent id → name, for assignedAgent changes */
  agentNames: Record<string, string>;
}

export const STATUS_DISPLAY_NAMES: Record<VerificationStatus, string> = {
  PENDING: 'Pending',
  ASSIGNED: 'Agent Assigned',
  IN_REVIEW: 'In Review',
  VERIFICATION_SUBMITTED: 'Pending Approval',
  VERIFIED: 'Verified',
  NOT_APPROVED: 'Not Approved',
  REJECTED: 'Rejected',
  EXPIRED: 'Expired',
};

export const DOCUMENT_TYPE_DISPLAY_NAMES: Record<DocumentType, string> = {
  ID_CARD: 'ID Card',
  PROOF_OF_ADDRESS: 'Proof of Address',
  PASSPORT_PHOTO: 'Passport Photo',
  UTILITY_BILL: 'Utility Bill',
  OTHER: 'Other Document',
};

export const getStatusDisplayName = (status: VerificationStatus): string => {
  return STATUS_DISPLAY_NAMES[status] || status;
};

/**
 * Addresses that didn't pass on a request that counts as VERIFIED (it is
 * once one address passes and the rest are decided). Mirrors core's
 * getAddressExceptions; worked out from the addresses, never stored.
 */
export const getAddressExceptions = (
  status?: VerificationStatus,
  addresses?: Pick<AddressData, 'label' | 'status' | 'isDeleted'>[],
): { label: string; status: VerificationStatus }[] => {
  if (status !== 'VERIFIED' || !addresses || addresses.length < 2) return [];
  return addresses
    .filter((a) => !a.isDeleted && a.status && a.status !== 'VERIFIED')
    .map((a) => ({ label: a.label || 'Address', status: a.status as VerificationStatus }));
};

export const getDocumentTypeDisplayName = (type: DocumentType): string => {
  return DOCUMENT_TYPE_DISPLAY_NAMES[type] || type;
};

export const getStatusColor = (status: VerificationStatus): string => {
  const colors = {
    PENDING: 'blue',
    ASSIGNED: 'purple',
    IN_REVIEW: 'yellow',
    VERIFICATION_SUBMITTED: 'orange',
    VERIFIED: 'green',
    NOT_APPROVED: 'yellow',
    REJECTED: 'red',
    EXPIRED: 'gray',
  };
  return colors[status] || 'gray';
};
