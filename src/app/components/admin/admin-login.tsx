import React from 'react';
import { useNavigate } from 'react-router-dom';
import { LoginView } from '../auth/login-view';
import { useAuth, User } from '../../context/AuthContext';

const mockAdmin = {
  email: 'admin@example.com',
  password: 'Admin1234!',
  user: {
    id: 'admin-1',
    displayName: 'Admin User',
    email: 'admin@example.com',
    role: 'admin' as const,
  } as User,
};

export function AdminLogin() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (email: string, password: string) => {
    const normalizedEmail = email.trim().toLowerCase();
    if (
      normalizedEmail === mockAdmin.email &&
      password === mockAdmin.password
    ) {
      login('mock-admin-token', mockAdmin.user);
      navigate('/admin', { replace: true });
      return;
    }

    throw new Error('Invalid admin credentials.');
  };

  return (
    <LoginView
      onLogin={handleLogin}
      heading="Admin Login"
      subtitle="Sign in with your admin credentials to access the dashboard"
    />
  );
}
