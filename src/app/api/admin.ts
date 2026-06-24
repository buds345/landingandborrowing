import { apiFetch } from '../../api/client';

// Admin users API
export const getUsers = async () => {
  const data = await apiFetch('/admin/users');
  return data || [];
};

export const updateUser = async (id: string, updates: any) => {
  // Not yet wired to server: use admin users endpoint if implemented
  const data = await apiFetch(`/admin/users/${id}`, { method: 'PUT', body: JSON.stringify(updates) }).catch(() => null);
  return data;
};

export const deleteUser = async (id: string) => {
  const data = await apiFetch(`/admin/users/${id}`, { method: 'DELETE' }).catch(() => null);
  return data;
};

export const blockUser = async (id: string) => {
  const data = await apiFetch(`/admin/users/${id}/block`, { method: 'POST' }).catch(() => null);
  return data;
};

// Ads API (server-backed)
export const getAds = async (onlyActive = false) => {
  const data = await apiFetch(`/api/ads${onlyActive ? '?active=true' : ''}`);
  return data.ads || [];
};

export const createAd = async (ad: any) => {
  const data = await apiFetch('/api/ads', { method: 'POST', body: JSON.stringify(ad) });
  return data.ad;
};

export const updateAd = async (id: string, updates: any) => {
  const data = await apiFetch(`/api/ads/${id}`, { method: 'PUT', body: JSON.stringify(updates) });
  return data.ad;
};

export const deleteAd = async (id: string) => {
  const data = await apiFetch(`/api/ads/${id}`, { method: 'DELETE' });
  return data;
};

export interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status?: 'new' | 'read';
  createdAt?: string;
  updatedAt?: string;
}

export const getContactInquiries = async (): Promise<ContactInquiry[]> => {
  const data = await apiFetch('/admin/contacts');
  return Array.isArray(data) ? data : [];
};

export const updateContactInquiry = async (id: string, updates: Partial<ContactInquiry>) => {
  const data = await apiFetch(`/admin/contacts/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });
  return data.inquiry;
};

export const deleteContactInquiry = async (id: string) => {
  await apiFetch(`/admin/contacts/${id}`, { method: 'DELETE' });
};

export const toggleAdActive = async (id: string) => {
  // Fetch ad, flip active, and save
  const adResp = await apiFetch(`/api/ads`);
  const ad = (adResp.ads || []).find((a: any) => a.id === id);
  if (!ad) throw new Error('Not found');
  const updated = await apiFetch(`/api/ads/${id}`, { method: 'PUT', body: JSON.stringify({ active: !ad.active }) });
  return updated.ad;
};
