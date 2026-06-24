import React, { useState, useEffect } from 'react';
import { LoginView } from './auth/login-view';
import { SignupView } from './auth/signup-view';
import { MainApp } from './main-app';
import { User } from '../App';
import { apiFetch } from '../../api/client';
import { useAuth } from '../context/AuthContext';
import { X, MapPin, Tag } from 'lucide-react';

type AuthView = 'login' | 'signup' | 'app';

export function Root() {
  const [authView, setAuthView] = useState<AuthView>('login');
  const { user, loading, login, logout } = useAuth();
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [popupAd, setPopupAd] = useState<any | null>(null);

  useEffect(() => {
    if (!loading) {
      const token = sessionStorage.getItem('auth_token') || localStorage.getItem('auth_token');
      if (user && token) {
        setAuthView('app');
        setAccessToken(token);
      } else {
        setAuthView('login');
        setAccessToken(null);
      }
    }
  }, [user, loading]);

  const handleLogin = async (email: string, password: string) => {
    try {
      const data = await apiFetch('/api/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });

      if (data.success) {
        setAccessToken(data.token);
        login(data.token, data.user);
        setAuthView('app');
        // Store credentials for offline login
        const offlineCred = {
          email,
          password,
          token: data.token,
          user: data.user,
        };
        localStorage.setItem('offline_user', JSON.stringify(offlineCred));
        // If user is on free tier, fetch active ads and show first one
        try {
          if (data.user?.subscriptionTier === 'free') {
            const seenKey = `seen_ad_session_${data.user.id}`;
            if (!sessionStorage.getItem(seenKey)) {
              const adsResp = await apiFetch('/api/ads?active=true');
              const ads = adsResp?.ads || [];
              if (ads.length > 0) {
                const ad = ads[0];
                setPopupAd(ad);
                // mark seen for session
                sessionStorage.setItem(seenKey, ad.id);
                // record view
                apiFetch(`/api/ads/${ad.id}/view`, { method: 'POST' }).catch(() => {});
              }
            }
          }
        } catch (err) {
          console.warn('Failed to load ads after login', err);
        }
      }
    } catch (error: any) {
      console.error('Login error:', error);
      throw error;
    }
  };

  // Offline login: verify stored credentials and set auth state
  const handleOfflineLogin = async (email: string, password: string) => {
    const stored = localStorage.getItem('offline_user');
    if (!stored) {
      throw new Error('No offline credentials found. Switch to online mode.');
    }
    try {
      const cred = JSON.parse(stored);
      if (cred.email === email && cred.password === password) {
        setAccessToken(cred.token);
        login(cred.token, cred.user);
        setAuthView('app');
        return;
      }
      throw new Error('Credentials do not match offline record. Switch to online mode.');
    } catch (e) {
      console.error('Offline login error:', e);
      throw e;
    }
  };

  const handleSignup = async (
    email: string,
    password: string,
    displayName: string,
    privacySettings: any,
    subscriptionTier: string = 'free',
    location?: { lat: number; lng: number },
    paymentReference?: string
  ) => {
    try {
      const data = await apiFetch('/api/signup', {
        method: 'POST',
        body: JSON.stringify({
          email,
          password,
          displayName,
          privacySettings,
          subscriptionTier,
          location,
          paymentReference,
        }),
      });

      if (data.success) {
        setAccessToken(data.token);
        login(data.token, data.user);
        setAuthView('app');
      }
    } catch (error: any) {
      console.error('Signup error:', error);
      throw error;
    }
  };

  const handleUpdateProfile = async (updates: Partial<User>) => {
    try {
      const data = await apiFetch('/api/user/profile', {
        method: 'PUT',
        body: JSON.stringify(updates),
      });
      if (data.success) {
        // Use stored token (sessionStorage/localStorage) when refreshing local auth state.
        const token = sessionStorage.getItem('auth_token') || localStorage.getItem('auth_token') || accessToken || '';
        // Re-fetch canonical profile from server to ensure saved changes persisted
        try {
          const refreshed = await apiFetch('/api/user/profile');
          if (refreshed && refreshed.user) {
            login(token, refreshed.user);
            return;
          }
        } catch (refreshErr) {
          console.warn('Failed to re-fetch profile after update', refreshErr);
        }

        // Fallback to server response if re-fetch failed
        login(token, data.user);
      }
    } catch (error: any) {
      console.error('Profile update error:', error);
      throw error;
    }
  };

  const handleLogout = async () => {
    logout();
    setAccessToken(null);
    setAuthView('login');
  };

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (authView === 'login') {
    return (
      <LoginView
        onLogin={handleLogin}
        onOfflineLogin={handleOfflineLogin}
        onNavigateToSignup={() => setAuthView('signup')}
      />
    );
  }

  if (authView === 'signup') {
    return (
      <SignupView
        onSignup={handleSignup}
        onNavigateToLogin={() => setAuthView('login')}
      />
    );
  }

  if (authView === 'app' && user && accessToken) {
    return (
      <>
        {popupAd && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md transition-all duration-300">
            <div className="bg-white rounded-3xl shadow-2xl overflow-hidden max-w-md w-full border border-slate-100/80 transform scale-100 transition-transform duration-300 relative">
              
              {/* Image Banner */}
              <div className="relative h-60 w-full overflow-hidden bg-slate-100">
                {popupAd.imageUrl ? (
                  <img 
                    src={popupAd.imageUrl} 
                    alt={popupAd.title} 
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-slate-400">
                    <span className="text-sm">No image preview</span>
                  </div>
                )}
                
                {/* Close Button on Image */}
                <button 
                  onClick={() => setPopupAd(null)} 
                  className="absolute top-4 right-4 bg-white/90 backdrop-blur-md text-slate-600 hover:text-slate-900 p-2 rounded-full shadow-lg border border-slate-200/50 hover:bg-white transition-all hover:scale-105 duration-200"
                  aria-label="Close dialog"
                >
                  <X className="w-4 h-4" />
                </button>

                {/* Price tag badge */}
                {popupAd.price !== null && popupAd.price !== undefined && (
                  <div className="absolute bottom-4 right-4 bg-blue-600 text-white px-4 py-2 rounded-2xl text-sm font-bold shadow-lg border border-blue-500/20 flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5" />
                    <span>R {popupAd.price} / day</span>
                  </div>
                )}
              </div>

              {/* Text / Details Container */}
              <div className="p-6">
                
                {/* Meta details (Category & Location) */}
                <div className="flex flex-wrap gap-2 mb-3">
                  {popupAd.category && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-100">
                      {popupAd.category}
                    </span>
                  )}
                  {popupAd.location && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium px-3 py-1 rounded-full bg-slate-50 text-slate-600 border border-slate-100">
                      <MapPin className="w-3 h-3 text-slate-400" />
                      {popupAd.location}
                    </span>
                  )}
                </div>

                {/* Title */}
                <h3 className="font-extrabold text-2xl text-slate-900 tracking-tight mb-2">
                  {popupAd.title}
                </h3>

                {/* Description */}
                <p className="text-sm text-slate-600 leading-relaxed mb-6 font-normal">
                  {popupAd.description}
                </p>

                {/* Footer Buttons */}
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => setPopupAd(null)}
                    className="flex-1 px-4 py-3.5 rounded-2xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50 active:bg-slate-100 transition-colors"
                  >
                    Dismiss
                  </button>
                  {popupAd.link ? (
                    <a 
                      href={popupAd.link} 
                      target="_blank" 
                      rel="noreferrer" 
                      className="flex-1 px-4 py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-2xl text-sm font-semibold text-center shadow-lg shadow-blue-500/20 active:scale-[0.98] transition-all flex items-center justify-center gap-1.5"
                    >
                      <span>Explore</span>
                    </a>
                  ) : (
                    <button 
                      onClick={() => setPopupAd(null)}
                      className="flex-1 px-4 py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-2xl text-sm font-semibold text-center shadow-lg shadow-blue-500/20 active:scale-[0.98] transition-all"
                    >
                      Awesome
                    </button>
                  )}
                </div>
              </div>

            </div>
          </div>
        )}

        <MainApp
          user={user as unknown as User}
          accessToken={accessToken}
          onUpdateProfile={handleUpdateProfile}
          onLogout={handleLogout}
        />
      </>
    );
  }

  return null;
}