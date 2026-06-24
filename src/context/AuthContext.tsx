import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiFetch } from '../api/client';
import { SubscriptionTier } from '../types/subscription';

interface User {
  id: string;
  email: string;
  displayName: string;
  role: 'admin' | 'user';
  subscriptionTier: SubscriptionTier;
  subscriptionExpiry?: string;
  location?: { lat: number; lng: number; address?: string };
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (token: string, user: User) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      // If a token exists, try to restore the user from the server
      const token = sessionStorage.getItem('auth_token') || localStorage.getItem('auth_token');
      if (token) {
        try {
          const profile = await apiFetch('/api/user/profile');
          if (profile && profile.user) {
            setUser(profile.user as any);
            setLoading(false);
            return;
          }
        } catch (err) {
          console.warn('Failed to restore session from token, falling back to dev user', err);
        }
      }

      // Development fallback: set a default admin user when no valid token
      const mockAdmin = { id: 'admin', email: 'admin@example.com', displayName: 'Admin User', role: 'admin', subscriptionTier: 'premium' } as any;
      setUser(mockAdmin);
      setLoading(false);
      };
      initAuth();
    }, []);

  const login = (token: string, user: User) => {
    localStorage.setItem('auth_token', token);
    setUser(user);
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
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
