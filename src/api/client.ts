const isProd = import.meta.env.PROD;
// Use VITE_API_URL if provided; otherwise, default to the current origin in production, or localhost for dev.
const API_URL = import.meta.env.VITE_API_URL || (isProd ? window.location.origin : 'http://localhost:3000');

// App mode will be determined dynamically inside apiFetch per request.

export const apiFetch = async (path: string, options: RequestInit = {}) => {
  // Retrieve auth token per tab
  const token = typeof window !== 'undefined' ? sessionStorage.getItem('auth_token') : null;
  // Determine app mode (online/offline) per request
  const appMode = typeof window !== 'undefined' ? (localStorage.getItem('app_mode') as 'online' | 'offline') || 'online' : 'online';
  const cacheKey = `cache:${path}`;

  // Offline: serve from cache if available
  if (appMode === 'offline') {
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      console.warn('Offline mode: returning cached data for', path);
      return JSON.parse(cached);
    }
    throw new Error(`Offline mode: no cached data for ${path}`);
  }

  try {
    const headers = {
      "Content-Type": "application/json",
      ...(options.headers || {}),
      ...(token ? { "Authorization": `Bearer ${token}` } : {}),
    };

    const response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      if (response.status === 401) {
        sessionStorage.removeItem('auth_token');
        localStorage.removeItem('auth_token');
        // Redirect to login if needed
        try {
          const isAdminPath = path.startsWith('/admin') || (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin'));
          window.location.href = isAdminPath ? '/admin/login' : '/';
        } catch (e) {
          window.location.href = '/';
        }
        throw new Error("Unauthorized");
      }
      const error = await response.json().catch(() => ({ error: "Unknown error" }));
      throw new Error(error.error || "Request failed");
    }

    const data = await response.json();
    const method = (options.method || 'GET').toUpperCase();
    if (method === 'GET') {
      try { localStorage.setItem(cacheKey, JSON.stringify(data)); } catch (e) { console.warn('Failed to cache response for', path, e); }
    } else {
      // Invalidate related caches for write operations
      try {
        Object.keys(localStorage).forEach(k => { if (k.startsWith('cache:/api/')) localStorage.removeItem(k); });
      } catch (e) { /* ignore */ }
    }
    return data;
  } catch (err: any) {
    if (err.message === "Unauthorized") { throw err; }
    // Fallback to cache for GET requests
    if (options.method === 'GET' || !options.method) {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        console.warn('Returning cached data for', path);
        return JSON.parse(cached);
      }
    }
    throw err;
  }
};
