import React, { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../../../api/client';
import { MakhiAuthHeader } from '../brand/makhi-ui';

export function ForgotPasswordView() {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setIsLoading(true);

    try {
      const data = await apiFetch('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setSuccess(data.message || 'If an account exists for that email, a reset link has been sent.');
    } catch (err: any) {
      setError(err.message || 'Failed to send reset email');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen makhi-screen flex flex-col">
      <MakhiAuthHeader />

      <div className="flex-1 px-6 py-8 bg-white">
        <div className="max-w-md mx-auto">
          <Link
            to="/"
            className="inline-flex items-center text-[var(--makhi-brown)] hover:text-[var(--makhi-brown-dark)] mb-6"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Back to Sign In
          </Link>

          <h2 className="text-2xl font-bold text-[var(--makhi-brown-dark)] mb-2">Forgot password</h2>
          <p className="text-[var(--makhi-muted)] mb-6 text-sm">We will email you a link to reset your password.</p>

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

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                {error}
              </div>
            )}

            {success && (
              <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-sm">
                {success}
              </div>
            )}

            <button
              type="submit"
              className="w-full makhi-btn-primary py-4 disabled:opacity-60"
              disabled={isLoading}
            >
              {isLoading ? 'Sending...' : 'Send reset link'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
