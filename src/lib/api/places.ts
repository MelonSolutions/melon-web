import { fetchWithAuth } from './kyc';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://api.melon.ng';

export interface AddressSuggestion {
  placeId: string;
  mainText: string;
  secondaryText: string;
}

export interface ResolvedAddress {
  streetNumber?: string;
  streetName?: string;
  city?: string;
  lga?: string;
  state?: string;
  country?: string;
  formattedAddress: string;
  latitude: number;
  longitude: number;
}

// Google is called by melon-core; the key never reaches the browser.

/** Whether core has address suggestions switched on (off while on hold) */
export async function getPlacesStatus(): Promise<{ enabled: boolean }> {
  return fetchWithAuth(`${API_BASE_URL}/kyc/places/status`);
}

export async function suggestAddresses(input: string, sessionToken: string): Promise<AddressSuggestion[]> {
  const params = new URLSearchParams({ input, sessionToken });
  return fetchWithAuth(`${API_BASE_URL}/kyc/places/autocomplete?${params}`);
}

export async function resolveAddress(placeId: string, sessionToken: string): Promise<ResolvedAddress> {
  const params = new URLSearchParams({ sessionToken });
  return fetchWithAuth(`${API_BASE_URL}/kyc/places/${encodeURIComponent(placeId)}?${params}`);
}

/** One token per address entry; a new one after each pick (Google bills per session) */
export const newSessionToken = () => crypto.randomUUID().replace(/-/g, '');
