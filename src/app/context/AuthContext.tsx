import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { apiFetch } from '../../api/client';
import { SubscriptionTier } from '../../types/subscription';

// Define User type (include subscriptionTier to drive UI)
export type User = {
  id: string;
  displayName: string;
  email?: string;
  role: 'admin' | 'user';
  subscriptionTier: SubscriptionTier;
  subscriptionExpiry?: string;
  location?: { lat: number; lng: number } | null;
  privacySettings?: any;
  reviewCount?: number;
  rating?: number;
  appRating?: number;
  appRatedAt?: string;
  verificationLevel?: string;
};

// Context shape
type AuthContextType = {
  user: User | null;
  loading: boolean;
  login: (token: string, user: User) => void;
  logout: () => void;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  // Restore user from server if token exists, otherwise fall back to stored user
  useEffect(() => {
    let mounted = true;
    const init = async () => {
      const token = sessionStorage.getItem('auth_token') || localStorage.getItem('auth_token');
      if (token) {
        try {
          const profile = await apiFetch('/api/user/profile');
          if (mounted && profile && profile.user) {
            setUser(profile.user as any);
            localStorage.setItem('auth_user', JSON.stringify(profile.user));
            setLoading(false);
            return;
          }
        } catch (err) {
          console.warn('Failed to restore session from token', err);
        }
      }

      // fallback to stored user in localStorage (development / offline)
      const stored = localStorage.getItem('auth_user');
      if (stored) {
        try {
          setUser(JSON.parse(stored));
        } catch {
          localStorage.removeItem('auth_user');
        }
      }
      setLoading(false);
    };
    init();
    return () => { mounted = false; };
  }, []);

  const login = (token: string, userData: User) => {
    localStorage.setItem('auth_token', token);
    sessionStorage.setItem('auth_token', token);
    localStorage.setItem('auth_user', JSON.stringify(userData));
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem('auth_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
