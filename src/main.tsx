import React from 'react';
import * as ReactDOMClient from 'react-dom/client';
import App from './app/App';
import './styles/index.css';

// Debug helper: allow setting an auth token via URL param `debug_token` or `token`.
;(function loadDebugToken() {
  try {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('debug_token') || params.get('token') || params.get('auth_token');
    if (token) {
      sessionStorage.setItem('auth_token', token);
      params.delete('debug_token');
      params.delete('token');
      params.delete('auth_token');
      const newSearch = params.toString();
      const newUrl = window.location.pathname + (newSearch ? `?${newSearch}` : '') + window.location.hash;
      history.replaceState(null, '', newUrl);
      console.info('[debug] auth token loaded from URL and stored in sessionStorage');
    }
  } catch (e) {}
})();

try {
  const rootEl = document.getElementById('root');
  console.log('[dev] ReactDOMClient.createRoot available:', typeof ReactDOMClient.createRoot);
  console.log('[dev] rootEl exists:', !!rootEl);
  if (rootEl) {
    try {
      const root = ReactDOMClient.createRoot(rootEl);
      root.render(
        <React.StrictMode>
          <App />
        </React.StrictMode>,
      );
      console.log('[dev] mounted App with createRoot');
    } catch (err) {
      console.warn('[dev] createRoot mount failed, trying legacy render', err);
      try {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const ReactDOM = require('react-dom');
        if (typeof ReactDOM.render === 'function') {
          ReactDOM.render(
            <React.StrictMode>
              <App />
            </React.StrictMode>,
            rootEl,
          );
          console.log('[dev] mounted App with legacy ReactDOM.render');
        }
      } catch (err2) {
        console.error('[dev] legacy render failed', err2);
      }
    }
  }
} catch (e) {
  console.error('Failed to mount app', e);
  throw e;
}

// Global runtime error overlay to help catch silent failures during dev
(() => {
  const makeOverlay = (msg: string, stack?: string) => {
    try {
      const existing = document.getElementById('dev-error-overlay');
      if (existing) existing.remove();
      const el = document.createElement('div');
      el.id = 'dev-error-overlay';
      el.style.position = 'fixed';
      el.style.left = '12px';
      el.style.right = '12px';
      el.style.bottom = '12px';
      el.style.zIndex = '99999';
      el.style.background = 'rgba(255,255,255,0.98)';
      el.style.border = '1px solid rgba(220,38,38,0.2)';
      el.style.padding = '12px';
      el.style.borderRadius = '8px';
      el.style.boxShadow = '0 8px 20px rgba(0,0,0,0.12)';
      el.innerHTML = `<strong style="color:#b91c1c">Runtime error</strong><div style="color:#111;margin-top:8px;font-family:Menlo,monospace;font-size:12px;white-space:pre-wrap;">${msg}</div>${stack ? `<pre style="margin-top:8px;font-size:11px;color:#444;max-height:200px;overflow:auto">${stack}</pre>` : ''}`;
      document.body.appendChild(el);
    } catch (e) {}
  };

  window.addEventListener('error', (ev) => {
    try {
      const msg = (ev as any).message || String((ev as any).error || (ev as any).reason || 'Unknown error');
      const stack = (ev as any).error && (ev as any).error.stack ? (ev as any).error.stack : '';
      makeOverlay(msg, stack);
    } catch (e) {}
  });

  window.addEventListener('unhandledrejection', (ev) => {
    try {
      const reason = (ev as any).reason;
      const msg = reason?.message || String(reason) || 'Unhandled promise rejection';
      const stack = reason?.stack || '';
      makeOverlay(msg, stack);
    } catch (e) {}
  });
})();
