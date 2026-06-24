import React, { useState, useEffect } from 'react';
import { Package, Shield, LogOut, Zap, Gem, Info, Crown, MapPin, Globe, Star } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { MakhiAppHeader, MakhiSettingsRow, APP_NAME } from './brand/makhi-ui';
import { UserRole, User } from '../App';
import { apiFetch } from '../../api/client';
import { SUBSCRIPTION_TIERS, TIER_LIST, SubscriptionTier } from '../../types/subscription';
import { Button } from './ui/button';
import { Switch } from './ui/switch';
import { Badge } from './ui/badge';

interface ProfileViewProps {
  currentRole: UserRole;
  onToggleRole: () => void;
  user: User;
  onUpdateProfile?: (updates: Partial<User>) => Promise<void>;
  onLogout: () => void;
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

export function ProfileView({ currentRole, onToggleRole, user, onUpdateProfile, onLogout }: ProfileViewProps) {
  const { login } = useAuth();
  const [isUpdatingLocation, setIsUpdatingLocation] = useState(false);
  const [selectedAppRating, setSelectedAppRating] = useState(user.appRating || 0);
  const [hoveredAppRating, setHoveredAppRating] = useState(0);
  const [isSavingAppRating, setIsSavingAppRating] = useState(false);
  const [appRatingMessage, setAppRatingMessage] = useState('');
  const [appRatingError, setAppRatingError] = useState('');
  const [locationError, setLocationError] = useState('');
  const [locationSuccess, setLocationSuccess] = useState(false);
  const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionTier>(user.subscriptionTier || 'free');
  const [isSavingPlan, setIsSavingPlan] = useState(false);

  const [address, setAddress] = useState<string>('');
  const [isResolvingAddress, setIsResolvingAddress] = useState(false);

  useEffect(() => {
    setSelectedAppRating(user.appRating || 0);
  }, [user.appRating]);

  const handleSubmitAppRating = async () => {
    if (selectedAppRating < 1 || selectedAppRating > 5) {
      setAppRatingError('Please select a rating between 1 and 5 stars');
      return;
    }

    setIsSavingAppRating(true);
    setAppRatingError('');
    setAppRatingMessage('');

    try {
      const data = await apiFetch('/api/user/app-rating', {
        method: 'POST',
        body: JSON.stringify({ rating: selectedAppRating }),
      });

      if (data.success && data.user) {
        const token = sessionStorage.getItem('auth_token') || localStorage.getItem('auth_token');
        if (token) {
          login(token, data.user);
        }
        setAppRatingMessage(
          user.appRating
            ? 'Thanks! Your app rating has been updated.'
            : 'Thanks for rating the app!'
        );
      }
    } catch (err: any) {
      setAppRatingError(err.message || 'Failed to save your rating');
    } finally {
      setIsSavingAppRating(false);
    }
  };

  useEffect(() => {
    const resolveAddress = async (lat: number, lng: number) => {
      setIsResolvingAddress(true);
      let resolved = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
      try {
        const resp = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`
        );
        if (resp.ok) {
          const data = await resp.json();
          resolved = data.display_name?.split(',').slice(0, 3).join(',') || resolved;
        }
      } catch (err) {
        console.warn('Failed to reverse geocode profile location', err);
      }
      setAddress(resolved);
      setIsResolvingAddress(false);
    };

    if (user.location) {
      if (user.location.address) {
        setAddress(user.location.address);
      } else {
        resolveAddress(user.location.lat, user.location.lng);
      }
    } else {
      setAddress('');
    }
  }, [user.location]);

  const handleUpdateLocation = () => {
    if (!onUpdateProfile) return;
    setIsUpdatingLocation(true);
    setLocationError('');
    setLocationSuccess(false);

    if (!navigator.geolocation) {
      setLocationError('Geolocation not supported');
      setIsUpdatingLocation(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;

          // Try reverse geocoding via OpenStreetMap API (same as item handover)
          let resolvedAddress = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
          try {
            const resp = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`
            );
            if (resp.ok) {
              const data = await resp.json();
              resolvedAddress = data.display_name?.split(',').slice(0, 3).join(',') || resolvedAddress;
            }
          } catch (err) {
            console.warn('Failed to reverse geocode profile location', err);
          }

          setAddress(resolvedAddress);

          await onUpdateProfile({
            location: {
              lat,
              lng,
              address: resolvedAddress
            }
          });
          setLocationSuccess(true);
          // Hide success message after 3 seconds
          setTimeout(() => setLocationSuccess(false), 3000);
        } catch (err) {
          setLocationError('Failed to save location to server');
        } finally {
          setIsUpdatingLocation(false);
        }
      },
      (err) => {
        if (err.code === 1) {
          setLocationError('Location permission denied');
        } else {
          setLocationError('Could not get your location');
        }
        setIsUpdatingLocation(false);
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  const handleSavePlan = async () => {
    if (!onUpdateProfile) return;
    setIsSavingPlan(true);

    const cfg = SUBSCRIPTION_TIERS[selectedPlan];

    // Free plan or no change: proceed directly
    if (cfg.price === 0 || selectedPlan === user.subscriptionTier) {
      try {
        await onUpdateProfile({ subscriptionTier: selectedPlan as any });
        setIsPlanModalOpen(false);
      } catch (err) {
        console.error('Failed to change plan', err);
        alert('Failed to change plan');
      } finally {
        setIsSavingPlan(false);
      }
      return;
    }

    // Paystack checkout for paid subscription tiers (V2)
    try {
      // @ts-ignore – PaystackPop is provided by the external script
      const handler = new PaystackPop();
      handler.newTransaction({
        key: import.meta.env.VITE_PAYSTACK_PUBLIC_KEY || 'pk_test_fb7549b0aa026d834bc0c1adc051bada03664a6c',
        email: user.email || 'user@example.com',
        amount: cfg.price * 100,
        currency: 'ZAR',
        ref: 'sub_' + Math.random().toString(36).substring(2, 15),
        onSuccess: async (response: any) => {
          console.log('[PAYMENT] Paystack transaction response:', response);
          if (response && response.reference) {
            try {
              const verifyData = await apiFetch('/api/subscription/verify', {
                method: 'POST',
                body: JSON.stringify({
                  reference: response.reference,
                  tier: selectedPlan,
                }),
              });
              if (verifyData && verifyData.success) {
                await onUpdateProfile(verifyData.user);
                setIsPlanModalOpen(false);
                alert(`Payment successful! Welcome to the ${cfg.name} plan!`);
              } else {
                alert(
                  verifyData.error ||
                    'Failed to verify payment with our servers. Please contact support.'
                );
              }
            } catch (err: any) {
              console.error('[PAYMENT] Error verifying payment:', err);
              alert(
                err.message ||
                  'Error occurred while verifying your payment. Please contact support.'
              );
            }
          } else {
            alert('Payment was not completed successfully.');
          }
          setIsSavingPlan(false);
        },
        onCancel: () => {
          console.log('[PAYMENT] Checkout cancelled by user');
          setIsSavingPlan(false);
          alert('Subscription checkout cancelled.');
        },
      });
    } catch (error) {
      console.error('[PAYMENT] Initialization error:', error);
      alert('Failed to launch secure payment portal.');
      setIsSavingPlan(false);
    }
  };

  return (
    <div className="flex flex-col h-full makhi-screen">
      <MakhiAppHeader displayName={user.displayName} />

      <div className="makhi-cream-panel px-6 py-5 border-b border-[var(--makhi-border)]">
        <h2 className="text-2xl font-bold text-[var(--makhi-brown-dark)]">{user.displayName}</h2>
        <div className="mt-3 inline-flex items-center gap-2 rounded-lg bg-white border border-[var(--makhi-border)] px-3 py-2">
          <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
          <span className="text-sm font-semibold text-[var(--makhi-text)]">
            {user.appRating ? `Rating ${user.appRating}/5` : 'Rate the app below'}
          </span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 pb-24 space-y-4 bg-[var(--makhi-white)]">
        <MakhiSettingsRow
          title="Rate the app"
          subtitle={user.appRating ? `You rated ${APP_NAME} ${user.appRating} out of 5` : `Tell us how you feel about ${APP_NAME}`}
          icon={<Star className="w-5 h-5" />}
        >
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => {
              const active = star <= (hoveredAppRating || selectedAppRating);
              return (
                <button
                  key={star}
                  type="button"
                  onClick={() => setSelectedAppRating(star)}
                  onMouseEnter={() => setHoveredAppRating(star)}
                  onMouseLeave={() => setHoveredAppRating(0)}
                  className="p-1"
                  aria-label={`Rate ${star} stars`}
                >
                  <Star className={`w-7 h-7 ${active ? 'text-amber-400 fill-amber-400' : 'text-gray-300'}`} />
                </button>
              );
            })}
          </div>
          {appRatingError && <p className="text-xs text-red-500 mt-2">{appRatingError}</p>}
          {appRatingMessage && <p className="text-xs text-green-600 mt-2">{appRatingMessage}</p>}
          <button
            onClick={handleSubmitAppRating}
            disabled={isSavingAppRating || selectedAppRating < 1}
            className="mt-3 w-full makhi-btn-primary py-3 disabled:opacity-60"
          >
            {isSavingAppRating ? 'Saving...' : user.appRating ? 'Update rating' : 'Submit rating'}
          </button>
        </MakhiSettingsRow>

        <MakhiSettingsRow
          title="Current mode"
          subtitle={currentRole === 'lender' ? 'Lending items' : 'Borrowing items'}
          icon={<Package className="w-5 h-5" />}
          action={
            <Button onClick={onToggleRole} variant="outline" className="border-[var(--makhi-brown)] text-[var(--makhi-brown)]">
              Switch
            </Button>
          }
        />

        <MakhiSettingsRow
          title="Discovery location"
          subtitle={
            user.location
              ? (isResolvingAddress ? 'Resolving address...' : address || `${user.location.lat.toFixed(3)}, ${user.location.lng.toFixed(3)}`)
              : 'Not set'
          }
          icon={<MapPin className="w-5 h-5" />}
          action={
            <Button
              onClick={handleUpdateLocation}
              disabled={isUpdatingLocation}
              variant="outline"
              className="border-[var(--makhi-green)] text-[var(--makhi-green-dark)]"
            >
              {isUpdatingLocation ? 'Updating...' : user.location ? 'Update' : 'Set'}
            </Button>
          }
        >
          {locationError && <p className="text-xs text-red-500">{locationError}</p>}
          {locationSuccess && <p className="text-xs text-green-600">Location saved successfully.</p>}
        </MakhiSettingsRow>

        <MakhiSettingsRow
          title="Privacy settings"
          subtitle="Your information visibility"
          icon={<Shield className="w-5 h-5" />}
        >
          <div className="rounded-lg p-3 border border-[var(--makhi-border)] bg-[var(--makhi-cream)]/40">
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-purple-900">Real Name</span>
                <Badge variant={(user.privacySettings?.showRealName ?? false) ? "default" : "secondary"} className="text-xs">
                  {(user.privacySettings?.showRealName ?? false) ? 'Visible' : 'Hidden'}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-purple-900">Contact Info</span>
                <Badge variant={(user.privacySettings?.showContactInfo ?? true) ? "default" : "secondary"} className="text-xs">
                  {(user.privacySettings?.showContactInfo ?? true) ? 'Visible' : 'Hidden'}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-purple-900">Location</span>
                <Badge variant={(user.privacySettings?.showLocation ?? true) ? "default" : "secondary"} className="text-xs">
                  {(user.privacySettings?.showLocation ?? true) ? 'Visible' : 'Hidden'}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-purple-900">Transaction History</span>
                <Badge variant={(user.privacySettings?.showTransactionHistory ?? false) ? "default" : "secondary"} className="text-xs">
                  {(user.privacySettings?.showTransactionHistory ?? false) ? 'Visible' : 'Hidden'}
                </Badge>
              </div>
            </div>
          </div>
        </MakhiSettingsRow>

        {/* Subscription Plan */}
        <div className="makhi-card overflow-hidden">
          {(() => {
            const tier: SubscriptionTier = (user.subscriptionTier || 'free') as SubscriptionTier;
            const title = tier.charAt(0).toUpperCase() + tier.slice(1);
            if (tier === 'premium') {
              return (
                <div className="p-4 bg-gradient-to-r from-amber-500 to-orange-500 text-white flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Crown className="w-6 h-6 text-white" />
                    <div>
                      <h3 className="font-bold">Premium Plan</h3>
                      <p className="text-xs text-amber-100">Unlimited access across the community</p>
                    </div>
                  </div>
                  <Badge className="bg-white/20 hover:bg-white/30 text-white border-none uppercase text-xs">Active</Badge>
                </div>
              );
            }
            if (tier === 'pro') {
              return (
                <div className="p-4 bg-gradient-to-r from-violet-600 to-indigo-600 text-white flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Gem className="w-6 h-6 text-white" />
                    <div>
                      <h3 className="font-bold">Pro Plan</h3>
                      <p className="text-xs text-violet-100">Enhanced limits and perks for power users</p>
                    </div>
                  </div>
                  <Badge className="bg-white/20 hover:bg-white/30 text-white border-none uppercase text-xs">Pro</Badge>
                </div>
              );
            }
            if (tier === 'basic') {
              return (
                <div className="p-4 bg-gradient-to-r from-sky-600 to-blue-600 text-white flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <MapPin className="w-6 h-6 text-white" />
                    <div>
                      <h3 className="font-bold">Basic Plan</h3>
                      <p className="text-xs text-blue-100">Better limits than Free for casual users</p>
                    </div>
                  </div>
                  <Badge className="bg-white/20 hover:bg-white/30 text-white border-none uppercase text-xs">Basic</Badge>
                </div>
              );
            }
            // default: free
            return (
              <div className="p-4 bg-gradient-to-r from-indigo-600 to-blue-600 text-white flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Zap className="w-6 h-6 text-yellow-300 fill-yellow-300" />
                  <div>
                    <h3 className="font-bold">Free Plan</h3>
                    <p className="text-xs text-blue-100">Limited to 5 km radius</p>
                  </div>
                </div>
                <Badge className="bg-white/20 hover:bg-white/30 text-white border-none uppercase text-xs">Free</Badge>
              </div>
            );
          })()}

          <div className="p-4 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-gray-50 rounded-xl p-3 border border-gray-100">
                <p className="text-[10px] text-gray-500 uppercase font-bold mb-1">Discovery Radius</p>
                <p className="text-lg font-bold text-gray-900 flex items-center gap-1">
                  {user.subscriptionTier === 'free' ? (
                    <><MapPin className="w-4 h-4 text-blue-500" /> 5 km</>
                  ) : (
                    <><Globe className="w-4 h-4 text-amber-500" /> All</>
                  )}
                </p>
              </div>
              <div className="bg-gray-50 rounded-xl p-3 border border-gray-100">
                <p className="text-[10px] text-gray-500 uppercase font-bold mb-1">Plan</p>
                <p className="text-sm font-bold text-gray-900">
                  {(user.subscriptionTier || 'free').charAt(0).toUpperCase() + (user.subscriptionTier || 'free').slice(1)}
                </p>
              </div>
            </div>

            <>
              {user.subscriptionTier === 'free' && (
                <div className="bg-blue-50 rounded-xl p-3 border border-blue-100 flex items-start gap-3">
                  <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-blue-800 leading-relaxed">
                    Free users see items within <strong>5 km</strong>. Upgrade to a paid plan to unlock wider discovery and higher limits.
                  </p>
                </div>
              )}

              <Button
                onClick={() => {
                  setSelectedPlan(user.subscriptionTier || 'free');
                  setIsPlanModalOpen(true);
                }}
                className="w-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 h-10 text-sm text-white"
              >
                <Crown className="w-4 h-4 mr-2" />
                Change Plan
              </Button>
            </>

            {user.subscriptionTier === 'premium' && (
              <div className="bg-amber-50 rounded-xl p-3 border border-amber-100 flex items-start gap-3">
                <Crown className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-amber-800 leading-relaxed">
                  You have <strong>unlimited access</strong> — browse all items from the entire community with no distance restrictions.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Change Plan Modal */}
        {isPlanModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6">
              <h3 className="text-lg font-bold mb-3">Change Subscription Plan</h3>
              <div className="space-y-3 mb-4">
                {TIER_LIST.map((tierId) => {
                  const cfg = SUBSCRIPTION_TIERS[tierId];
                  return (
                    <label key={tierId} className={`flex items-center gap-3 p-3 rounded-lg border ${selectedPlan === tierId ? 'border-blue-600 bg-blue-50' : 'border-gray-100'}`}>
                      <input
                        type="radio"
                        name="plan"
                        value={tierId}
                        checked={selectedPlan === tierId}
                        onChange={() => setSelectedPlan(tierId)}
                      />
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="font-semibold">{cfg.name}</div>
                            <div className="text-xs text-gray-500">{cfg.description}</div>
                          </div>
                          <div className="text-sm font-medium">{cfg.price === 0 ? 'Free' : `R${cfg.price}/mo`}</div>
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
              <div className="flex items-center justify-end gap-3">
                <button onClick={() => setIsPlanModalOpen(false)} className="px-4 py-2 rounded-md bg-gray-100">Cancel</button>
                <button
                  onClick={handleSavePlan}
                  disabled={isSavingPlan}
                  className="px-4 py-2 rounded-md bg-blue-600 text-white font-medium hover:bg-blue-700 transition disabled:opacity-60"
                >
                  {isSavingPlan ? 'Processing...' : selectedPlan === user.subscriptionTier ? 'Active Plan' : SUBSCRIPTION_TIERS[selectedPlan].price > 0 ? 'Pay & Subscribe' : 'Switch Plan'}
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="makhi-card p-4">
          <h3 className="text-[var(--makhi-text)] font-semibold mb-2">About {APP_NAME}</h3>
          <p className="text-sm text-gray-600 mb-3">
            Offline-first rental and lending platform with evidence-driven verification.
          </p>
          <div className="flex items-center justify-between text-xs text-gray-500">
            <span>Version 1.0.0</span>
            <span>Build 2025.12</span>
          </div>
        </div>

        {/* Logout */}
        <Button 
          onClick={onLogout}
          variant="outline" 
          className="w-full text-red-600 border-red-200 hover:bg-red-50 makhi-card"
        >
          <LogOut className="w-5 h-5 mr-2" />
          Logout
        </Button>
      </div>
    </div>
  );
}