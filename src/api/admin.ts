import { apiFetch } from './client';

export interface User {
  id: string;
  displayName: string;
  email: string;
  role?: string;
  blocked?: boolean;
  subscriptionTier?: string;
  privacySettings?: any;
  verificationLevel?: string;
  createdAt?: string;
  updatedAt?: string;
  location?: { lat: number; lng: number; address?: string };
  appRating?: number;
  appRatedAt?: string;
}

export const getUsers = async (): Promise<User[]> => {
  try {
    // Use apiFetch with the configured base URL (handles CORS, auth, etc)
    const data = await apiFetch('/admin/users');
    if (Array.isArray(data)) {
      return data;
    }
    console.warn('Response is not an array:', data);
    return [];
  } catch (error) {
    console.error('Error fetching users:', error);
    return [];
  }
};

export const deleteUser = async (id: string): Promise<void> => {
  await apiFetch(`/admin/users/${id}`, {
    method: 'DELETE',
  });
};

export const blockUser = async (id: string, blocked: boolean): Promise<void> => {
  await apiFetch(`/admin/users/${id}/block`, {
    method: 'POST',
    body: JSON.stringify({ blocked }),
    headers: {
      'Content-Type': 'application/json',
    },
  });
};

export const updateUser = async (id: string, data: Partial<User>): Promise<void> => {
  await apiFetch(`/admin/users/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
    headers: {
      'Content-Type': 'application/json',
    },
  });
};
