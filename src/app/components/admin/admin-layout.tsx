import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { APP_NAME } from '../brand/makhi-ui';

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  isActive
    ? 'block rounded-2xl makhi-admin-nav-active px-4 py-3 shadow-inner'
    : 'block rounded-2xl makhi-admin-nav-link px-4 py-3 transition';

export function AdminLayout() {
  return (
    <div className="flex min-h-screen makhi-admin-shell">
      <aside className="w-72 makhi-admin-sidebar flex flex-col shadow-lg">
        <div className="p-6 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--makhi-cream)] text-[var(--makhi-brown-dark)] text-lg font-bold">
              M
            </div>
            <div>
              <div className="text-lg font-semibold">{APP_NAME}</div>
              <div className="text-sm text-[#c9b8a8]">Admin Dashboard</div>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          <NavLink to="/admin/users" className={navLinkClass}>Users</NavLink>
          <NavLink to="/admin/ads" className={navLinkClass}>Ads</NavLink>
          <NavLink to="/admin/subscriptions" className={navLinkClass}>Subscription Tiers</NavLink>
          <NavLink to="/admin/contacts" className={navLinkClass}>Contact Inquiries</NavLink>
        </nav>

        <div className="p-4 border-t border-white/10 text-sm text-[#c9b8a8]">
          <p>© 2026 {APP_NAME}</p>
          <p className="mt-2 text-xs">Secure platform administration</p>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto p-6 makhi-cream-panel">
        <div className="max-w-full mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
