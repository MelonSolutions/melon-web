import { API_BASE_URL, getAuthHeaders } from './client';
import { ApiError } from './errors';
import { authFetch } from '@/lib/auth/session';

export interface WebhookEndpoint {
  id: string;
  url: string;
  events: string[];
  environment?: 'live' | 'sandbox' | 'all';
  // melon-core sets 'inactive' when it disables an endpoint after repeated failed deliveries
  status: 'active' | 'inactive';
  disabledReason?: string;
  consecutiveFailures?: number;
  description?: string;
  createdAt: string;
}

export interface CreateWebhookDto {
  url: string;
  events: string[];
  environment?: 'live' | 'sandbox' | 'all';
  description?: string;
}

export const getEndpoints = async (): Promise<WebhookEndpoint[]> => {
  try {
    const response = await authFetch(`${API_BASE_URL}/webhooks/config`, {
      headers: getAuthHeaders(),
    });
    
    if (!response.ok) {
      throw await response.json();
    }
    
    const data = await response.json();
    return data.data;
  } catch (error) {
    throw error;
  }
};

export const createEndpoint = async (dto: CreateWebhookDto): Promise<{ endpoint: WebhookEndpoint, secret: string }> => {
  try {
    const response = await authFetch(`${API_BASE_URL}/webhooks/config`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(dto),
    });
    
    if (!response.ok) {
      throw await response.json();
    }
    
    const result = await response.json();
    return { endpoint: result.data, secret: result.data.secret };
  } catch (error) {
    throw error;
  }
};

export const rotateEndpointSecret = async (id: string): Promise<{ secret: string }> => {
  try {
    const response = await authFetch(`${API_BASE_URL}/webhooks/config/${id}/rotate-secret`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    
    if (!response.ok) {
      throw await response.json();
    }
    
    const result = await response.json();
    return { secret: result.data.secret };
  } catch (error) {
    throw error;
  }
};

export const reenableEndpoint = async (id: string): Promise<WebhookEndpoint> => {
  const response = await authFetch(`${API_BASE_URL}/webhooks/config/${id}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify({ status: 'active' }),
  });

  if (!response.ok) {
    throw await response.json();
  }

  const result = await response.json();
  return result.data;
};

export const deleteEndpoint = async (id: string): Promise<void> => {

  try {
    const response = await authFetch(`${API_BASE_URL}/webhooks/config/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    
    if (!response.ok) {
      throw await response.json();
    }
  } catch (error) {
    throw error;
  }
};

export interface WebhookEventLog {
  id: string;
  eventType: string;
  status: 'pending' | 'success' | 'failed';
  attempts: number;
  responseStatusCode?: number;
  responseBody?: string;
  lastAttemptAt?: string;
  nextAttemptAt?: string;
  createdAt: string;
}

export const getEndpointHistory = async (endpointId: string): Promise<WebhookEventLog[]> => {
  try {
    const response = await authFetch(`${API_BASE_URL}/webhooks/config/${endpointId}/history`, {
      headers: getAuthHeaders(),
    });
    
    if (!response.ok) {
      throw await response.json();
    }
    
    const data = await response.json();
    return data.data;
  } catch (error) {
    throw error;
  }
};

export const testEndpoint = async (endpointId: string): Promise<{ statusCode: number; body: string }> => {
  try {
    const response = await authFetch(`${API_BASE_URL}/webhooks/config/${endpointId}/test`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    
    if (!response.ok) {
      throw await response.json();
    }
    
    const result = await response.json();
    return result.data;
  } catch (error) {
    throw error;
  }
};

export const replayEvent = async (endpointId: string, eventId: string): Promise<any> => {
  try {
    const response = await authFetch(`${API_BASE_URL}/webhooks/config/${endpointId}/events/${eventId}/replay`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    
    if (!response.ok) {
      throw await response.json();
    }
    
    const result = await response.json();
    return result.data;
  } catch (error) {
    throw error;
  }
};

