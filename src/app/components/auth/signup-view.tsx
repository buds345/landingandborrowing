import React, { useState } from 'react';
import { Eye, EyeOff, Mail, Lock, User, ArrowLeft, Zap, CheckCircle, Globe, Star, Crown } from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Switch } from '../ui/switch';
import { Link } from 'react-router-dom';
import { MakhiAppHeader, MakhiAuthHeader, MakhiAuthLinks, APP_NAME } from '../brand/makhi-ui';
import { SubscriptionTierSelector } from './subscription-tier-selector';
import { SubscriptionTier, SUBSCRIPTION_TIERS } from '../../../types/subscription';
import { apiFetch } from '../../../api/client';

interface SignupViewProps {
  onSignup: (
    email: string,
    password: string,
    displayName: string,
    privacySettings: any,
    subscriptionTier: SubscriptionTier,
    location?: { lat: number; lng: number },
    paymentReference?: string
  ) => Promise<void>;
  onNavigateToLogin: () => void;
}

interface PaystackCheckoutProps {
  key: string;
  email: string;
  amount: number;
  currency: string;
  ref: string;
  callback: (response: any) => void;
  onClose: () => void;
  onError: (error: any) => void;
}

const openPaystackCheckout = ({ key, email, amount, currency, ref, callback, onClose, onError }: PaystackCheckoutProps) => {
  // @ts-ignore
  if (typeof PaystackPop === 'undefined') {
    onError(new Error('Paystack library is not loaded.'));
    return;
  }

  try {
    // V2 style: new PaystackPop().newTransaction({...})
    // @ts-ignore
    const pop = new PaystackPop();
    pop.newTransaction({
      key,
      email,
      amount,
      currency,
      ref,
      onSuccess: (transaction: any) => {
        callback(transaction);
      },
      onCancel: () => {
        onClose();
      }
    });
    console.log('[PAYMENT] Initialized Paystack Pop V2 successfully.');
  } catch (v2Err) {
    console.log('[PAYMENT] Paystack V2 initialization failed, trying V1 setup:', v2Err);
    try {
      // V1 style: PaystackPop.setup({...})
      // @ts-ignore
      const handler = PaystackPop.setup({
        key,
        email,
        amount,
        currency,
        ref,
        callback,
        onClose
      });
      handler.openIframe();
      console.log('[PAYMENT] Initialized Paystack Pop V1 successfully.');
    } catch (v1Err) {
      console.error('[PAYMENT] Paystack V1 and V2 both failed:', v1Err);
      onError(v1Err);
    }
  }
};

export function SignupView({ onSignup, onNavigateToLogin }: SignupViewProps) {
  const [mode, setMode] = useState<'online' | 'offline'>((typeof window !== 'undefined' && (localStorage.getItem('app_mode') as 'online' | 'offline')) || 'online');

  const handleModeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newMode = e.target.value as 'online' | 'offline';
    setMode(newMode);
    if (typeof window !== 'undefined') {
      localStorage.setItem('app_mode', newMode);
    }
  };


  const isOffline = mode === 'offline';
  const [step, setStep] = useState<'package' | 'details'>('package');
  const [selectedPackage, setSelectedPackage] = useState<SubscriptionTier | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);

  // Privacy settings
  const [showRealName, setShowRealName] = useState(false);
  const [showContactInfo, setShowContactInfo] = useState(false);
  const [showLocation, setShowLocation] = useState(true);
  const [showTransactionHistory, setShowTransactionHistory] = useState(false);

  const handlePackageSelect = (pkg: SubscriptionTier) => {
    setSelectedPackage(pkg);
    setStep('details');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isOffline) {
      setError('Cannot sign up while offline. Please switch to online mode.');
      return;
    }
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    if (!displayName.trim()) {
      setError('Display name is required');
      return;
    }
    if (!acceptedTerms || !acceptedPrivacy) {
      setError('Please accept the terms and privacy policy');
      return;
    }

    const pkg = selectedPackage || 'free';
    const cfg = SUBSCRIPTION_TIERS[pkg];

    setIsLoading(true);
    try {
      const checkResult = await apiFetch('/api/signup/check', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      if (checkResult && checkResult.exists) {
        setError('An account with this email already exists.');
        setIsLoading(false);
        return;
      }
    } catch (err: any) {
      console.error('[SIGNUP] Error checking user existence:', err);
      setError('Could not verify email uniqueness. Please try again.');
      setIsLoading(false);
      return;
    }

    if (cfg && cfg.price > 0) {
      try {
        // @ts-ignore – PaystackPop is provided by the external script
        const handler = new PaystackPop();
        handler.newTransaction({
          key: import.meta.env.VITE_PAYSTACK_PUBLIC_KEY || 'pk_test_fb7549b0aa026d834bc0c1adc051bada03664a6c',
          email: email || 'user@example.com',
          amount: cfg.price * 100,
          currency: 'ZAR',
          ref: 'sub_signup_' + Math.random().toString(36).substring(2, 15),
          onSuccess: async (response: any) => {
            console.log('[SIGNUP-PAYMENT] Paystack response received:', response);
            if (response && response.reference) {
              await finalizeSignup(response.reference);
            } else {
              setError('Payment was not completed successfully.');
              setIsLoading(false);
            }
          },
          onCancel: () => {
            setError('Payment was cancelled. You must complete the payment to sign up.');
            setIsLoading(false);
          }
        });
      } catch (err: any) {
        console.error('[SIGNUP-PAYMENT] Paystack initialization failed:', err);
        setError('Failed to launch secure payment portal: ' + (err.message || String(err)));
        setIsLoading(false);
      }
    } else {
      // Free package
      await finalizeSignup();
    }
  };

  const finalizeSignup = async (paymentReference?: string) => {
    setIsLoading(true);
    try {
      const privacySettings = {
        showRealName,
        showContactInfo,
        showLocation,
        showTransactionHistory,
      };
      await onSignup(
        email,
        password,
        displayName,
        privacySettings,
        selectedPackage || 'free',
        undefined,
        paymentReference
      );
    } catch (err: any) {
      setError(err.message || 'Signup failed. Please try again.');
      setStep('details'); // go back so user sees error
    } finally {
      setIsLoading(false);
    }
  };

  // ── Package selection screen ────────────────────────────────────────────────
  if (step === 'package') {
    return (
      <div className="min-h-screen makhi-screen flex flex-col">
        <MakhiAuthHeader />
        <div className="px-6 py-6 bg-white flex-1">
          <button
            onClick={onNavigateToLogin}
            className="flex items-center text-[var(--makhi-brown)] hover:text-[var(--makhi-brown-dark)] mb-6"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Back to Sign In
          </button>
          <h2 className="text-2xl font-bold text-[var(--makhi-brown-dark)] mb-2">Choose your plan</h2>
          <p className="text-[var(--makhi-muted)] mb-6">Select a subscription plan for your {APP_NAME} account</p>

          <SubscriptionTierSelector
            selectedTier={selectedPackage}
            onSelectTier={handlePackageSelect}
          />

          <button
            onClick={() => setStep('details')}
            disabled={!selectedPackage}
            className="mt-8 w-full makhi-btn-primary py-4 disabled:opacity-50"
          >
            Continue
          </button>
        </div>
      </div>
    );
  }


  return (
    <div className="min-h-screen makhi-screen flex flex-col">
      <MakhiAppHeader displayName={displayName || 'UN'} />

      <div className="flex-1 px-6 py-6 pb-24 overflow-y-auto bg-white">
        <div className="max-w-md mx-auto">
          <button
            onClick={() => setStep('package')}
            className="flex items-center text-[var(--makhi-brown)] hover:text-[var(--makhi-brown-dark)] mb-4 text-sm"
          >
            <ArrowLeft className="w-4 h-4 mr-1" />
            Change plan
          </button>

          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              id="displayName"
              type="text"
              placeholder="username"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="makhi-input"
              required
            />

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

            <input
              id="confirmPassword"
              type={showPassword ? 'text' : 'password'}
              placeholder="password (confirm)"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="makhi-input"
              required
            />

            <label className="flex items-center gap-2 text-sm text-[var(--makhi-text)]">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="rounded border-[var(--makhi-border)]"
              />
              I accept the terms and conditions
            </label>

            <label className="flex items-center gap-2 text-sm text-[var(--makhi-text)]">
              <input
                type="checkbox"
                checked={acceptedPrivacy}
                onChange={(e) => setAcceptedPrivacy(e.target.checked)}
                className="rounded border-[var(--makhi-border)]"
              />
              I accept the{' '}
              <Link to="/privacy" className="makhi-link">
                privacy policy
              </Link>
            </label>

            {/* Privacy Settings */}
            <div className="makhi-card p-4 space-y-4">
              <h3 className="font-semibold text-[var(--makhi-text)] text-sm">Privacy settings</h3>
              <p className="text-xs text-[var(--makhi-muted)]">Control what information others can see</p>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <Label htmlFor="showRealName" className="text-sm text-gray-700">
                      Show Real Name
                    </Label>
                    <p className="text-xs text-gray-500">Let others see your real name</p>
                  </div>
                  <Switch
                    id="showRealName"
                    checked={showRealName}
                    onCheckedChange={setShowRealName}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <Label htmlFor="showContactInfo" className="text-sm text-gray-700">
                      Show Contact Info
                    </Label>
                    <p className="text-xs text-gray-500">Display email/phone publicly</p>
                  </div>
                  <Switch
                    id="showContactInfo"
                    checked={showContactInfo}
                    onCheckedChange={setShowContactInfo}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <Label htmlFor="showLocation" className="text-sm text-gray-700">
                      Show Location
                    </Label>
                    <p className="text-xs text-gray-500">Display your city/area</p>
                  </div>
                  <Switch
                    id="showLocation"
                    checked={showLocation}
                    onCheckedChange={setShowLocation}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <Label htmlFor="showTransactionHistory" className="text-sm text-gray-700">
                      Show Transaction History
                    </Label>
                    <p className="text-xs text-gray-500">Let others see your past rentals</p>
                  </div>
                  <Switch
                    id="showTransactionHistory"
                    checked={showTransactionHistory}
                    onCheckedChange={setShowTransactionHistory}
                  />
                </div>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full makhi-btn-primary py-4 text-base disabled:opacity-60"
              disabled={isLoading || isOffline}
            >
              {isLoading ? 'Processing...' : isOffline ? 'Offline - cannot register' : selectedPackage && selectedPackage !== 'free' ? `Pay R${SUBSCRIPTION_TIERS[selectedPackage].price} & Register` : 'Register'}
            </button>
          </form>

          <div className="mt-8">
            <MakhiAuthLinks />
          </div>
        </div>
      </div>
    </div>
  );
}
