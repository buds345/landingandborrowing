import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { MakhiAuthHeader, MakhiAuthLinks } from '../brand/makhi-ui';

interface LoginViewProps {
  onLogin: (email: string, password: string) => Promise<void>;
  onOfflineLogin?: (email: string, password: string) => Promise<void>;
  onNavigateToSignup?: () => void;
  heading?: string;
  subtitle?: string;
}

export function LoginView({
  onLogin,
  onOfflineLogin,
  onNavigateToSignup,
}: LoginViewProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [mode, setMode] = useState<'online' | 'offline'>(
    (typeof window !== 'undefined' &&
      (localStorage.getItem('app_mode') as 'online' | 'offline')) ||
    'online',
  );

  const isOffline = mode === 'offline';
  const showUserOptions = Boolean(onOfflineLogin);

  const handleModeChange = (newMode: 'online' | 'offline') => {
    setMode(newMode);
    if (typeof window !== 'undefined') {
      localStorage.setItem('app_mode', newMode);
      window.dispatchEvent(
        new StorageEvent('storage', { key: 'app_mode', newValue: newMode }),
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      if (isOffline) {
        if (onOfflineLogin) {
          await onOfflineLogin(email, password);
        } else {
          throw new Error('Offline login not available');
        }
      } else {
        await onLogin(email, password);
      }
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen makhi-screen flex flex-col">
      <MakhiAuthHeader />

      <div className="flex-1 px-6 py-8 bg-white">
        <div className="max-w-md mx-auto">
          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              id="email"
              type="email"
              placeholder="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="makhi-input"
              required
            />

            <div className="relative">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="makhi-input pr-11"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--makhi-muted)]"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>

            {showUserOptions && (
              <div className="flex justify-end -mt-1">
                <Link to="/forgot-password" className="text-sm makhi-link">
                  forgot password?
                </Link>
              </div>
            )}

            {showUserOptions && (
              <div>
                <p className="text-xs font-medium text-[var(--makhi-muted)] mb-2">Connection mode</p>
                <div className="flex rounded-xl border border-[var(--makhi-border)] overflow-hidden divide-x divide-[var(--makhi-border)]">
                  {(['online', 'offline'] as const).map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => handleModeChange(option)}
                      className={`flex-1 px-3 py-2.5 text-sm font-semibold capitalize transition-colors ${
                        mode === option
                          ? 'bg-[var(--makhi-brown)] text-white'
                          : 'bg-white text-[var(--makhi-muted)] hover:bg-[var(--makhi-cream)]/50'
                      }`}
                    >
                      {option}
                    </button>
                  ))}
                </div>
                {isOffline && (
                  <p className="text-xs text-[var(--makhi-muted)] mt-2">
                    Offline mode uses your saved credentials and cached data.
                  </p>
                )}
              </div>
            )}

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full makhi-btn-primary py-4 text-base disabled:opacity-60"
            >
              {isLoading ? 'Signing in...' : isOffline ? 'Sign in offline' : 'Sign in'}
            </button>
          </form>

          <div className="mt-8">
            <MakhiAuthLinks onRegister={onNavigateToSignup} />
          </div>
        </div>
      </div>
    </div>
  );
}
