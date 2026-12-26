/* eslint-disable @typescript-eslint/no-explicit-any */
import { 
  KYCUser, 
  CreateKYCUserRequest, 
  UpdateKYCUserRequest,
  KYCDashboardStats,
  KYCHistory,
  RejectionCode,
  ReviewNote,
} from '@/types/kyc';
import { authFetch, getAccessToken } from '@/lib/auth/session';
import { userMessage } from './user-message';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://api.melon.ng';
// const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const getAuthHeaders = () => {
  const token = getAccessToken();
  return {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
  };
};

export async function fetchWithAuth(url: string, options: RequestInit = {}) {
  const response = await authFetch(url, {
    ...options,
    headers: {
      ...getAuthHeaders(),
      ...options.headers,
    },
  });

  if (!response.ok) {
    let errorMessage = 'An error occurred';
    let errorCode: string | undefined;

    try {
      const errorData = await response.json();
      errorMessage = userMessage(response.status, errorData);
      errorCode = errorData.code;
    } catch {
      errorMessage = userMessage(response.status);
    }

    // A 401 here means the session has ended: authFetch already tried to
    // renew it and signs the user out. That is expected, not an error.
    if (response.status !== 401) {
      console.error(`API Error [${response.status}] ${url}:`, errorMessage);
    }
    throw new ApiError(errorMessage, response.status, errorCode);
  }

  return response.json();
}

export async function getKYCUsers(filters?: {
  search?: string;
  status?: string;
  identityType?: string;
  organizationId?: string;
  month?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  pageSize?: number;
}): Promise<any> {
  const params = new URLSearchParams();
  
  if (filters?.search) params.append('search', filters.search);
  if (filters?.status) params.append('status', filters.status);
  if (filters?.identityType) params.append('identityType', filters.identityType);
  if (filters?.organizationId) params.append('organizationId', filters.organizationId);
  if (filters?.month) params.append('month', filters.month);
  if (filters?.startDate) params.append('startDate', filters.startDate);
  if (filters?.endDate) params.append('endDate', filters.endDate);
  
  params.append('currentPage', String(filters?.page || 1));
  params.append('pageSize', String(filters?.pageSize || 10));

  const url = `${API_BASE_URL}/kyc/all${params.toString() ? `?${params.toString()}` : ''}`;
  const response = await fetchWithAuth(url);
  
  return response;
}

export async function getKYCUser(id: string): Promise<KYCUser> {
  return fetchWithAuth(`${API_BASE_URL}/kyc/details/${id}`);
}

export async function getKYCDashboardStats(
  organizationId?: string,
  filters?: {
    month?: string;
    startDate?: string;
    endDate?: string;
  }
): Promise<KYCDashboardStats> {
  const params = new URLSearchParams();
  if (organizationId) params.append('organizationId', organizationId);
  if (filters?.month) params.append('month', filters.month);
  if (filters?.startDate) params.append('startDate', filters.startDate);
  if (filters?.endDate) params.append('endDate', filters.endDate);
  const url = `${API_BASE_URL}/kyc/stats${params.toString() ? `?${params.toString()}` : ''}`;
  return fetchWithAuth(url);
}

export async function getOrganizations(includeInactive = false): Promise<any[]> {
  const url = includeInactive
    ? `${API_BASE_URL}/auth/organizations?includeInactive=true`
    : `${API_BASE_URL}/auth/organizations`;
  return fetchWithAuth(url);
}

export async function createKYCUser(data: CreateKYCUserRequest): Promise<KYCUser> {
  return fetchWithAuth(`${API_BASE_URL}/kyc/create`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateKYCUser(
  id: string, 
  data: UpdateKYCUserRequest
): Promise<KYCUser> {
  return fetchWithAuth(`${API_BASE_URL}/kyc/update/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

/** Appends a Melon staff note to one address's report. Melon staff only. */
export async function addReviewNote(
  id: string,
  addressIndex: number,
  text: string
): Promise<ReviewNote[]> {
  return fetchWithAuth(`${API_BASE_URL}/kyc/${id}/addresses/${addressIndex}/review-notes`, {
    method: 'POST',
    body: JSON.stringify({ text }),
  });
}

export type RevealableKYCField = 'bvn' | 'nin' | 'passportNumber';
export type RevealReason = 'dispute' | 'client_request' | 'verification_recheck';

/**
 * Full value of one masked identifier. Owners/admins only; every call is
 * audited on the server. Don't cache or store the result.
 */
export async function revealKYCIdentifier(
  id: string,
  field: RevealableKYCField,
  reason: RevealReason
): Promise<{ field: RevealableKYCField; value: string | null }> {
  return fetchWithAuth(`${API_BASE_URL}/kyc/${id}/reveal`, {
    method: 'POST',
    body: JSON.stringify({ field, reason }),
    cache: 'no-store',
  });
}

export async function makeVerificationDecision(
  id: string,
  decision: 'approved' | 'not_approved' | 'rejected',
  rejectionReason?: string,
  addressIndex?: number,
  rejectionNote?: string,
  rejectionCode?: RejectionCode
): Promise<{ message: string }> {
  const payload: any = { 
    decision,
    rejectionNote // Required by backend for rejections
  };
  
  if (decision === 'rejected' && rejectionReason) {
    payload.rejectionReason = rejectionReason;
  }

  if (decision === 'rejected' && rejectionCode) {
    payload.rejectionCode = rejectionCode;
  }
  
  if (addressIndex !== undefined) {
    payload.addressIndex = addressIndex;
  }
  
  return fetchWithAuth(`${API_BASE_URL}/kyc/${id}/verify-decision`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function reviveExpiredJob(id: string): Promise<any> {
  return fetchWithAuth(`${API_BASE_URL}/kyc/${id}/revive`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export interface MobileResyncResult {
  id: string;
  results: {
    index: number;
    label: string;
    outcome: 'created' | 'reopened' | 'skipped' | 'failed';
    detail?: string;
    mobileJobId?: string;
  }[];
}

export async function resyncMobileJobs(
  id: string,
  options: { addressIndex?: number; force?: boolean } = {},
): Promise<MobileResyncResult> {
  return fetchWithAuth(`${API_BASE_URL}/kyc/${id}/resync-mobile`, {
    method: 'POST',
    body: JSON.stringify(options),
  });
}

export async function deleteKYCUser(id: string): Promise<void> {
  return fetchWithAuth(`${API_BASE_URL}/kyc/delete/${id}`, {
    method: 'DELETE',
  });
}

/**
 * Closes a request sent twice, while no agent has claimed it. Housekeeping,
 * not a rejection; the agent app just drops the job.
 */
export async function closeKYCAsDuplicate(
  id: string,
  body: { duplicateOf?: string; note?: string }
): Promise<{ message: string; id: string; duplicateOf: string | null }> {
  return fetchWithAuth(`${API_BASE_URL}/kyc/${id}/close-duplicate`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function bulkDeleteKYCUsers(userIds: string[]): Promise<any> {
  return fetchWithAuth(`${API_BASE_URL}/kyc/bulk-delete`, {
    method: 'DELETE',
    body: JSON.stringify({ userIds }),
  });
}

export async function bulkApproveKYCUsers(userIds: string[]): Promise<any> {
  return fetchWithAuth(`${API_BASE_URL}/kyc/bulk-approve`, {
    method: 'PATCH',
    body: JSON.stringify({ userIds }),
  });
}

export async function uploadDocument(
  userId: string,
  file: File,
  documentType: string
): Promise<KYCUser> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('documentType', documentType);

  const token = getAccessToken();

  const response = await authFetch(`${API_BASE_URL}/kyc/${userId}/documents`, {
    method: 'POST',
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: formData,
  });

  if (!response.ok) {
    let errorMessage = 'Failed to upload document';
    try {
      const errorData = await response.json();
      errorMessage = errorData.message || errorMessage;
    } catch {
      errorMessage = userMessage(response.status);
    }
    throw new ApiError(errorMessage, response.status);
  }

  return response.json();
}

export async function uploadImageToCloudinary(file: File): Promise<string> {
  const formData = new FormData();
  formData.append('file', file);

  const token = getAccessToken();

  const response = await authFetch(`${API_BASE_URL}/kyc/upload-image`, {
    method: 'POST',
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: formData,
  });

  if (!response.ok) {
    let errorMessage = 'Failed to upload image';
    try {
      const errorData = await response.json();
      errorMessage = errorData.message || errorMessage;
    } catch {
      errorMessage = userMessage(response.status);
    }
    throw new ApiError(errorMessage, response.status);
  }

  const data = await response.json();
  return data.url;
}

export async function deleteDocument(
  userId: string,
  documentId: string
): Promise<KYCUser> {
  return fetchWithAuth(`${API_BASE_URL}/kyc/${userId}/documents/${documentId}`, {
    method: 'DELETE',
  });
}

/** Every status, agent, payment and rejection change on a request, oldest first */
export async function getKYCHistory(userId: string): Promise<KYCHistory> {
  return fetchWithAuth(`${API_BASE_URL}/kyc/${userId}/audit-logs`, { cache: 'no-store' });
}

export async function assignFieldAgent(
  userId: string,
  agentId: string
): Promise<KYCUser> {
  return fetchWithAuth(`${API_BASE_URL}/kyc/${userId}/assign-agent`, {
    method: 'POST',
    body: JSON.stringify({ agentId }),
  });
}

export async function exportKYCData(filters?: {
  status?: string;
  startDate?: string;
  endDate?: string;
}): Promise<Blob> {
  const params = new URLSearchParams();
  
  if (filters?.status) params.append('status', filters.status);
  if (filters?.startDate) params.append('startDate', filters.startDate);
  if (filters?.endDate) params.append('endDate', filters.endDate);

  const token = getAccessToken();

  const response = await authFetch(
    `${API_BASE_URL}/kyc/export${params.toString() ? `?${params.toString()}` : ''}`,
    {
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
      },
    }
  );

  if (!response.ok) {
    throw new ApiError('Failed to export data', response.status);
  }

  return response.blob();
}

export async function downloadKYCReport(userId: string): Promise<void> {
  const token = getAccessToken();

  const response = await authFetch(`${API_BASE_URL}/kyc/${userId}/report`, {
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
    },
  });

  if (!response.ok) {
    throw new ApiError('Failed to download report', response.status);
  }

  const contentDisposition = response.headers.get('Content-Disposition');
  let filename = `KYC-Report-${userId}.pdf`;
  
  if (contentDisposition) {
    const filenameMatch = contentDisposition.match(/filename="(.+)"/);
    if (filenameMatch) {
      filename = filenameMatch[1];
    }
  }

  // Download the PDF
  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.URL.revokeObjectURL(url);
}

export async function downloadDailyOrganizationReport(
  startDate: string,
  endDate?: string,
  organizationId?: string
): Promise<void> {
  const params = new URLSearchParams();
  params.append('startDate', startDate);
  if (endDate) params.append('endDate', endDate);
  if (organizationId) params.append('organizationId', organizationId);

  const token = getAccessToken();

  const response = await authFetch(
    `${API_BASE_URL}/kyc/reports/daily?${params.toString()}`,
    {
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
      },
    }
  );

  if (!response.ok) {
    throw new ApiError('Failed to download daily report', response.status);
  }

  const contentDisposition = response.headers.get('Content-Disposition');
  let filename = `Daily-KYC-Report-${startDate}.pdf`;

  if (contentDisposition) {
    const filenameMatch = contentDisposition.match(/filename="(.+)"/);
    if (filenameMatch) {
      filename = filenameMatch[1];
    }
  }

  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.URL.revokeObjectURL(url);
}

// Bulk upload KYC users from CSV
export interface BulkUploadResult {
  total: number;
  successful: number;
  failed: number;
  successfulRecords: Array<{
    row: number;
    id: string;
    firstName: string;
    lastName: string;
    phone: string;
  }>;
  failedRecords: Array<{
    row: number;
    data: Record<string, any>;
    errors: string[];
  }>;
}

export async function bulkUploadKYC(file: File, organizationId?: string): Promise<BulkUploadResult> {
  const token = getAccessToken();

  const formData = new FormData();
  formData.append('file', file);
  if (organizationId) {
    formData.append('organizationId', organizationId);
  }

  const response = await authFetch(`${API_BASE_URL}/kyc/bulk-upload`, {
    method: 'POST',
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: formData,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new ApiError(
      errorData.message || 'Failed to upload CSV file',
      response.status,
      errorData.code
    );
  }

  return response.json();
}

// Download CSV template for KYC bulk upload
export function downloadKYCTemplate(): void {
  // Required fields first, then optional fields
  const headers = [
    'firstName',
    'lastName',
    'phone',
    'email',
    'occupation',
    'loanId',
    'loanType',
    'bvn',
    'nin',
    'passportNumber',
    'streetNumber',
    'streetName',
    'landmark',
    'city',
    'lga',
    'state',
    'country',
    'notes',
    'relogReason',
    'customerType',
  ];

  const commentRow = [
    'REQUIRED',
    'REQUIRED',
    'REQUIRED',
    'optional',
    'optional',
    'optional',
    'optional (PERSONAL/BUSINESS)',
    'optional',
    'optional',
    'optional',
    'optional',
    'optional',
    'optional',
    'optional',
    'optional',
    'optional',
    'optional (Nigeria)',
    'optional',
    'optional',
    'optional (FIRST_TIME/RETURNING)',
  ];

  const exampleRow = [
    'John',
    'Doe',
    '+2348012345678',
    'john.doe@example.com',
    'Software Engineer',
    'LOAN123',
    'PERSONAL',
    '12345678901',
    '12345678901',
    '',
    '10',
    'Main Street',
    'Near Park',
    'Lagos',
    'Lagos Mainland',
    'Lagos',
    'Nigeria',
    'Example notes',
    '',
    'FIRST_TIME',
  ];

  const csvContent = [
    headers.join(','),
    commentRow.join(','),
    exampleRow.join(','),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'kyc-bulk-upload-template.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.URL.revokeObjectURL(url);
}

export interface NigeriaLocationsData {
  states: string[];
  stateLgas: Record<string, string[]>;
  cityStateMap: Record<string, string>;
}

export async function getNigeriaLocations(): Promise<NigeriaLocationsData> {
  return fetchWithAuth(`${API_BASE_URL}/kyc/locations/nigeria`);
}
