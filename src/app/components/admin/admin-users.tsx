import React, { useEffect, useState } from 'react';
import { getUsers, deleteUser, blockUser, updateUser } from '../../../api/admin';

interface AdminUser {
  id: string;
  displayName: string;
  email: string;
  role?: string;
  blocked?: boolean;
  subscriptionTier?: string;
  createdAt?: string;
  location?: string;
  lastLogin?: string;
  adsCount?: number;
  appRating?: number;
  appRatedAt?: string;
}

type FilterStatus = 'all' | 'active' | 'blocked';
type FilterTier = 'all' | 'free' | 'premium' | 'admin';
type SortField = 'displayName' | 'email' | 'createdAt' | 'adsCount' | 'appRating';

const TIER_COLORS: Record<string, string> = {
  premium: 'bg-violet-50 text-violet-700 ring-1 ring-violet-200',
  free:    'bg-[var(--makhi-cream)] text-[var(--makhi-muted)] ring-1 ring-[var(--makhi-border)]',
  admin:   'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
};

const STATUS_COLORS: Record<string, string> = {
  active:  'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
  blocked: 'bg-red-50 text-red-600 ring-1 ring-red-200',
};

function AppRatingDisplay({ rating }: { rating?: number }) {
  if (!rating) {
    return <span className="text-xs text-slate-300">Not rated</span>;
  }
  return (
    <span className="inline-flex items-center gap-1 text-sm font-semibold text-amber-600">
      <svg className="w-4 h-4 fill-amber-400 text-amber-400" viewBox="0 0 24 24">
        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 22 12 18.77 5.82 22 7 14.14l-5-4.87 6.91-1.01L12 2z" />
      </svg>
      {rating}/5
    </span>
  );
}

function Badge({ label, colorClass }: { label: string; colorClass: string }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${colorClass}`}>
      {label}
    </span>
  );
}

function StatCard({ icon, label, value, sub, accent }: {
  icon: React.ReactNode; label: string; value: string | number; sub?: string; accent: string;
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-white border border-[var(--makhi-border)] shadow-sm p-5 flex items-start gap-4">
      <div className={`flex-shrink-0 flex items-center justify-center w-11 h-11 rounded-xl ${accent}`}>
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">{label}</p>
        <p className="text-2xl font-bold text-slate-900 leading-tight">{value}</p>
        {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

function ConfirmModal({ message, onConfirm, onCancel }: {
  message: string; onConfirm: () => void; onCancel: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-xl p-6 max-w-sm w-full mx-4 border border-[var(--makhi-border)]">
        <div className="flex items-center gap-3 mb-4">
          <div className="flex items-center justify-center w-10 h-10 rounded-full bg-red-50">
            <svg className="w-5 h-5 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
            </svg>
          </div>
          <h3 className="font-semibold text-slate-900">Confirm Action</h3>
        </div>
        <p className="text-sm text-slate-600 mb-6">{message}</p>
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 px-4 py-2 rounded-xl border border-[var(--makhi-border)] text-sm font-medium text-slate-600 hover:bg-[var(--makhi-cream)]/50 transition-colors">
            Cancel
          </button>
          <button onClick={onConfirm} className="flex-1 px-4 py-2 rounded-xl bg-red-600 text-sm font-medium text-white hover:bg-red-700 transition-colors">
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

function EditModal({ user, onSave, onClose }: {
  user: AdminUser;
  onSave: (id: string, data: Partial<AdminUser>) => Promise<void>;
  onClose: () => void;
}) {
  const [displayName, setDisplayName] = useState(user.displayName);
  const [email, setEmail] = useState(user.email);
  const [role, setRole] = useState(user.role || 'user');
  const [subscriptionTier, setSubscriptionTier] = useState(user.subscriptionTier || 'free');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    await onSave(user.id, { displayName, email, role, subscriptionTier });
    setSaving(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-xl p-6 max-w-md w-full mx-4 border border-[var(--makhi-border)]">
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-bold text-slate-900 text-lg">Edit User</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/>
            </svg>
          </button>
        </div>
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Display Name</label>
            <input
              className="w-full rounded-xl border border-[var(--makhi-border)] px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[var(--makhi-brown-light)] transition"
              value={displayName} onChange={e => setDisplayName(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Email</label>
            <input
              type="email"
              className="w-full rounded-xl border border-[var(--makhi-border)] px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[var(--makhi-brown-light)] transition"
              value={email} onChange={e => setEmail(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Role</label>
              <select
                className="w-full rounded-xl border border-[var(--makhi-border)] px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[var(--makhi-brown-light)] transition bg-white"
                value={role} onChange={e => setRole(e.target.value)}
              >
                {['user', 'admin', 'moderator'].map(r => <option key={r}>{r}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Subscription</label>
              <select
                className="w-full rounded-xl border border-[var(--makhi-border)] px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[var(--makhi-brown-light)] transition bg-white"
                value={subscriptionTier} onChange={e => setSubscriptionTier(e.target.value)}
              >
                {['free', 'premium', 'admin'].map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
          </div>
        </div>
        <div className="flex gap-3 mt-6">
          <button onClick={onClose} className="flex-1 px-4 py-2.5 rounded-xl border border-[var(--makhi-border)] text-sm font-medium text-slate-600 hover:bg-[var(--makhi-cream)]/50 transition-colors">
            Cancel
          </button>
          <button onClick={handleSave} disabled={saving} className="flex-1 px-4 py-2.5 rounded-xl bg-[var(--makhi-brown)] text-sm font-medium text-white hover:bg-[var(--makhi-brown-dark)] disabled:opacity-60 transition-colors">
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}

function ViewModal({ user, onClose }: { user: AdminUser; onClose: () => void }) {
  const initials = user.displayName.split(' ').map(p => p[0]).join('').toUpperCase().slice(0, 2);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-xl p-6 max-w-md w-full mx-4 border border-[var(--makhi-border)]">
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-bold text-slate-900 text-lg">User Details</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/>
            </svg>
          </button>
        </div>

        <div className="flex items-center gap-4 mb-5">
          <div className="w-16 h-16 rounded-2xl bg-[var(--makhi-brown)] flex items-center justify-center flex-shrink-0">
            <span className="text-xl font-bold text-white">{initials}</span>
          </div>
          <div>
            <h4 className="font-bold text-slate-900 text-base">{user.displayName}</h4>
            <p className="text-sm text-slate-400">{user.email}</p>
            <div className="flex items-center gap-2 mt-1.5">
              <Badge label={user.blocked ? 'Blocked' : 'Active'} colorClass={user.blocked ? STATUS_COLORS.blocked : STATUS_COLORS.active} />
              <Badge label={user.subscriptionTier || 'free'} colorClass={TIER_COLORS[user.subscriptionTier || 'free'] || TIER_COLORS.free} />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="rounded-xl bg-[var(--makhi-cream)]/60 p-3 text-center">
            <p className="text-xs text-slate-400 font-medium">Role</p>
            <p className="text-sm font-bold text-slate-900 mt-0.5 capitalize">{user.role || 'user'}</p>
          </div>
          <div className="rounded-xl bg-[var(--makhi-cream)]/60 p-3 text-center">
            <p className="text-xs text-slate-400 font-medium">App Rating</p>
            <div className="mt-1 flex justify-center">
              <AppRatingDisplay rating={user.appRating} />
            </div>
          </div>
          <div className="rounded-xl bg-[var(--makhi-cream)]/60 p-3 text-center">
            <p className="text-xs text-slate-400 font-medium">Ads</p>
            <p className="text-sm font-bold text-slate-900 mt-0.5">{user.adsCount ?? '—'}</p>
          </div>
          <div className="rounded-xl bg-[var(--makhi-cream)]/60 p-3 text-center">
            <p className="text-xs text-slate-400 font-medium">ID</p>
            <p className="text-xs font-bold text-slate-900 mt-0.5 truncate">#{user.id}</p>
          </div>
        </div>

        <div className="space-y-2">
          {user.createdAt && (
            <div className="flex items-center gap-2">
              <svg className="w-3.5 h-3.5 text-slate-300 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6l4 2m4-2a9 9 0 11-18 0 9 9 0 0118 0z"/>
              </svg>
              <span className="text-xs text-slate-400">Joined: {new Date(user.createdAt).toLocaleDateString()}</span>
            </div>
          )}
          {user.lastLogin && (
            <div className="flex items-center gap-2">
              <svg className="w-3.5 h-3.5 text-slate-300 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9"/>
              </svg>
              <span className="text-xs text-slate-400">Last login: {user.lastLogin}</span>
            </div>
          )}
          {user.location && (
            <div className="flex items-center gap-2">
              <svg className="w-3.5 h-3.5 text-slate-300 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0zM19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z"/>
              </svg>
              <span className="text-xs text-slate-400">{user.location}</span>
            </div>
          )}
        </div>

        <button onClick={onClose} className="mt-5 w-full px-4 py-2.5 rounded-xl border border-[var(--makhi-border)] text-sm font-medium text-slate-600 hover:bg-[var(--makhi-cream)]/50 transition-colors">
          Close
        </button>
      </div>
    </div>
  );
}

export function AdminUsers() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
  const [filterTier, setFilterTier] = useState<FilterTier>('all');
  const [sortField, setSortField] = useState<SortField>('createdAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [viewingUser, setViewingUser] = useState<AdminUser | null>(null);
  const [deletingUser, setDeletingUser] = useState<AdminUser | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const loadUsers = async () => {
    setLoading(true);
    try {
      const data = await getUsers();
      setUsers(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error('Failed to load users', e);
      setUsers([]);
    }
    setLoading(false);
  };

  useEffect(() => { loadUsers(); }, []);

  const handleSaveEdit = async (id: string, data: Partial<AdminUser>) => {
    await updateUser(id, data);
    await loadUsers();
  };

  const handleDelete = async () => {
    if (!deletingUser) return;
    await deleteUser(deletingUser.id);
    setDeletingUser(null);
    await loadUsers();
  };

  const handleBlockToggle = async (user: AdminUser) => {
    setTogglingId(user.id);
    await blockUser(user.id, !user.blocked);
    await loadUsers();
    setTogglingId(null);
  };

  const handleBulkDelete = async () => {
    if (!window.confirm(`Delete ${selectedIds.size} selected user(s)?`)) return;
    await Promise.all([...selectedIds].map(id => deleteUser(id)));
    setSelectedIds(new Set());
    await loadUsers();
  };

  const handleBulkBlock = async (block: boolean) => {
    await Promise.all([...selectedIds].map(id => blockUser(id, block)));
    setSelectedIds(new Set());
    await loadUsers();
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filtered.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(filtered.map(u => u.id)));
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('asc'); }
  };

  const filtered = users
    .filter(u => {
      if (filterStatus === 'active' && u.blocked) return false;
      if (filterStatus === 'blocked' && !u.blocked) return false;
      if (filterTier !== 'all' && (u.subscriptionTier || 'free') !== filterTier) return false;
      if (search && !u.displayName.toLowerCase().includes(search.toLowerCase()) &&
          !u.email.toLowerCase().includes(search.toLowerCase()) &&
          !u.id.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    })
    .sort((a, b) => {
      let av: any, bv: any;
      if (sortField === 'displayName') { av = a.displayName; bv = b.displayName; }
      else if (sortField === 'email') { av = a.email; bv = b.email; }
      else if (sortField === 'adsCount') { av = a.adsCount ?? 0; bv = b.adsCount ?? 0; }
      else if (sortField === 'appRating') { av = a.appRating ?? 0; bv = b.appRating ?? 0; }
      else { av = a.createdAt ?? ''; bv = b.createdAt ?? ''; }
      if (av < bv) return sortDir === 'asc' ? -1 : 1;
      if (av > bv) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });

  const blockedCount  = users.filter(u => u.blocked).length;
  const activeCount   = users.length - blockedCount;
  const premiumCount  = users.filter(u => u.subscriptionTier === 'premium').length;
  const adminCount    = users.filter(u => u.role === 'admin').length;

  const SortIcon = ({ field }: { field: SortField }) => (
    <svg className={`w-3.5 h-3.5 ml-1 transition-colors ${sortField === field ? 'text-[var(--makhi-brown)]' : 'text-slate-300'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
      {sortField === field && sortDir === 'asc'
        ? <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 15.75l7.5-7.5 7.5 7.5"/>
        : <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5"/>}
    </svg>
  );

  if (loading) return (
    <div className="flex items-center justify-center min-h-64">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 rounded-full border-2 border-[var(--makhi-border)] border-t-[var(--makhi-brown)] animate-spin"/>
        <p className="text-sm text-slate-400 font-medium">Loading users…</p>
      </div>
    </div>
  );

  return (
    <>
      {deletingUser && (
        <ConfirmModal
          message={`Are you sure you want to permanently delete "${deletingUser.displayName}"? This action cannot be undone.`}
          onConfirm={handleDelete}
          onCancel={() => setDeletingUser(null)}
        />
      )}
      {editingUser && (
        <EditModal user={editingUser} onSave={handleSaveEdit} onClose={() => setEditingUser(null)} />
      )}
      {viewingUser && (
        <ViewModal user={viewingUser} onClose={() => setViewingUser(null)} />
      )}

      <div className="space-y-5 makhi-admin-page">

        {/* ── Header ── */}
        <div className="rounded-2xl bg-white border border-[var(--makhi-border)] shadow-sm p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">User Management</h1>
              <p className="mt-0.5 text-sm text-slate-400">Manage registered users, subscription tiers, and account status.</p>
            </div>
            <button
              onClick={loadUsers}
              className="inline-flex items-center gap-2 self-start sm:self-auto rounded-xl border border-[var(--makhi-border)] bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-[var(--makhi-cream)]/50 transition-colors shadow-sm"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99"/>
              </svg>
              Refresh
            </button>
          </div>
        </div>

        {/* ── Stats ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            icon={<svg className="w-5 h-5 text-[var(--makhi-brown)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z"/></svg>}
            label="Total Users" value={users.length} sub="registered accounts" accent="bg-[var(--makhi-cream)]"
          />
          <StatCard
            icon={<svg className="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>}
            label="Active" value={activeCount} sub={`${users.length ? Math.round(activeCount / users.length * 100) : 0}% of total`} accent="bg-emerald-50"
          />
          <StatCard
            icon={<svg className="w-5 h-5 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"/></svg>}
            label="Blocked" value={blockedCount} sub="restricted accounts" accent="bg-red-50"
          />
          <StatCard
            icon={<svg className="w-5 h-5 text-violet-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z"/></svg>}
            label="Premium" value={premiumCount} sub={`${adminCount} admin account${adminCount !== 1 ? 's' : ''}`} accent="bg-violet-50"
          />
        </div>

        {/* ── Filters & Search ── */}
        <div className="rounded-2xl bg-white border border-[var(--makhi-border)] shadow-sm p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"/>
              </svg>
              <input
                className="w-full rounded-xl border border-[var(--makhi-border)] pl-9 pr-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[var(--makhi-brown-light)] transition"
                placeholder="Search by name, email, or ID…"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>

            <div className="flex rounded-xl border border-[var(--makhi-border)] overflow-hidden divide-x divide-[var(--makhi-border)]">
              {(['all', 'active', 'blocked'] as FilterStatus[]).map(s => (
                <button
                  key={s}
                  onClick={() => setFilterStatus(s)}
                  className={`px-3.5 py-2 text-xs font-semibold capitalize transition-colors ${filterStatus === s ? 'bg-[var(--makhi-brown)] text-white' : 'bg-white text-slate-500 hover:bg-[var(--makhi-cream)]/50'}`}
                >
                  {s}
                </button>
              ))}
            </div>

            <select
              className="rounded-xl border border-[var(--makhi-border)] px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-[var(--makhi-brown-light)] transition bg-white"
              value={filterTier}
              onChange={e => setFilterTier(e.target.value as FilterTier)}
            >
              <option value="all">All Tiers</option>
              <option value="free">Free</option>
              <option value="premium">Premium</option>
              <option value="admin">Admin</option>
            </select>
          </div>
        </div>

        {/* ── Bulk Actions ── */}
        {selectedIds.size > 0 && (
          <div className="rounded-2xl bg-[var(--makhi-cream)] border border-[var(--makhi-border)] px-4 py-3 flex flex-wrap items-center gap-3">
            <span className="text-sm font-semibold text-[var(--makhi-brown-dark)]">{selectedIds.size} selected</span>
            <div className="flex gap-2 ml-auto flex-wrap">
              <button onClick={() => handleBulkBlock(false)} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors">
                Unblock All
              </button>
              <button onClick={() => handleBulkBlock(true)} className="px-3 py-1.5 rounded-lg bg-[var(--makhi-brown)] text-xs font-semibold text-white hover:bg-[var(--makhi-brown-dark)] transition-colors">
                Block All
              </button>
              <button onClick={handleBulkDelete} className="px-3 py-1.5 rounded-lg bg-red-600 text-xs font-semibold text-white hover:bg-red-700 transition-colors">
                Delete All
              </button>
              <button onClick={() => setSelectedIds(new Set())} className="px-3 py-1.5 rounded-lg border border-[var(--makhi-border)] text-xs font-semibold text-slate-600 bg-white hover:bg-[var(--makhi-cream)]/50 transition-colors">
                Clear
              </button>
            </div>
          </div>
        )}

        {/* ── Table ── */}
        <div className="rounded-2xl border border-[var(--makhi-border)] bg-white shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--makhi-border)]">
            <p className="text-sm text-slate-400">
              Showing <span className="font-semibold text-slate-700">{filtered.length}</span> of <span className="font-semibold text-slate-700">{users.length}</span> users
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[var(--makhi-border)]">
              <thead className="makhi-admin-table-head">
                <tr>
                  <th className="pl-5 pr-3 py-3 text-left">
                    <input
                      type="checkbox"
                      className="rounded border-slate-300 text-[var(--makhi-brown)] focus:ring-[var(--makhi-brown-light)]"
                      checked={filtered.length > 0 && selectedIds.size === filtered.length}
                      onChange={toggleSelectAll}
                    />
                  </th>
                  <th className="px-4 py-3 text-left">
                    <button onClick={() => handleSort('displayName')} className="flex items-center text-xs font-semibold uppercase tracking-wider text-slate-400 hover:text-slate-600 transition-colors">
                      User <SortIcon field="displayName" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left">
                    <button onClick={() => handleSort('email')} className="flex items-center text-xs font-semibold uppercase tracking-wider text-slate-400 hover:text-slate-600 transition-colors">
                      Email <SortIcon field="email" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-400">Role</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-400">Tier</th>
                  <th className="px-4 py-3 text-left">
                    <button onClick={() => handleSort('appRating')} className="flex items-center text-xs font-semibold uppercase tracking-wider text-slate-400 hover:text-slate-600 transition-colors">
                      App Rating <SortIcon field="appRating" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left">
                    <button onClick={() => handleSort('adsCount')} className="flex items-center text-xs font-semibold uppercase tracking-wider text-slate-400 hover:text-slate-600 transition-colors">
                      Ads <SortIcon field="adsCount" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-400">Status</th>
                  <th className="px-4 py-3 text-left">
                    <button onClick={() => handleSort('createdAt')} className="flex items-center text-xs font-semibold uppercase tracking-wider text-slate-400 hover:text-slate-600 transition-colors">
                      Joined <SortIcon field="createdAt" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-400">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--makhi-border)]/50">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-5 py-16 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <svg className="w-10 h-10 text-slate-200" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"/>
                        </svg>
                        <p className="text-sm text-slate-400 font-medium">No users match your filters</p>
                        <button
                          onClick={() => { setSearch(''); setFilterStatus('all'); setFilterTier('all'); }}
                          className="text-xs text-[var(--makhi-brown)] hover:text-[var(--makhi-brown-dark)] transition-colors"
                        >
                          Clear filters
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : filtered.map(user => {
                  const initials = user.displayName.split(' ').map(p => p[0]).join('').toUpperCase().slice(0, 2);
                  return (
                    <tr key={user.id} className={`hover:bg-[var(--makhi-cream)]/50/60 transition-colors ${selectedIds.has(user.id) ? 'bg-[var(--makhi-cream)]/40' : ''}`}>
                      <td className="pl-5 pr-3 py-3.5">
                        <input
                          type="checkbox"
                          className="rounded border-slate-300 text-[var(--makhi-brown)] focus:ring-[var(--makhi-brown-light)]"
                          checked={selectedIds.has(user.id)}
                          onChange={() => toggleSelect(user.id)}
                        />
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-[var(--makhi-brown)] flex items-center justify-center flex-shrink-0">
                            <span className="text-xs font-bold text-white">{initials}</span>
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-slate-900 leading-tight">{user.displayName}</p>
                            <p className="text-xs text-slate-400">#{user.id}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="text-sm text-slate-600">{user.email}</span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="text-xs font-medium text-slate-500 capitalize">{user.role || 'user'}</span>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge
                          label={user.subscriptionTier || 'free'}
                          colorClass={TIER_COLORS[user.subscriptionTier || 'free'] || TIER_COLORS.free}
                        />
                      </td>
                      <td className="px-4 py-3.5">
                        <AppRatingDisplay rating={user.appRating} />
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="text-sm text-slate-600">{user.adsCount ?? <span className="text-slate-300">—</span>}</span>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge
                          label={user.blocked ? 'Blocked' : 'Active'}
                          colorClass={user.blocked ? STATUS_COLORS.blocked : STATUS_COLORS.active}
                        />
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="text-xs text-slate-400">
                          {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          {/* View */}
                          <button
                            onClick={() => setViewingUser(user)}
                            title="View details"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                          >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                            </svg>
                          </button>
                          {/* Edit */}
                          <button
                            onClick={() => setEditingUser(user)}
                            title="Edit user"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-[var(--makhi-brown)] hover:bg-[var(--makhi-cream)] transition-colors"
                          >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10"/>
                            </svg>
                          </button>
                          {/* Block/Unblock */}
                          <button
                            onClick={() => handleBlockToggle(user)}
                            disabled={togglingId === user.id}
                            title={user.blocked ? 'Unblock' : 'Block'}
                            className={`p-1.5 rounded-lg transition-colors ${user.blocked ? 'text-slate-400 hover:text-emerald-600 hover:bg-emerald-50' : 'text-slate-400 hover:text-amber-600 hover:bg-amber-50'}`}
                          >
                            {togglingId === user.id
                              ? <div className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin"/>
                              : user.blocked
                                ? <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13.5 10.5V6.75a4.5 4.5 0 119 0v3.75M3.75 21.75h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H3.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z"/></svg>
                                : <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z"/></svg>
                            }
                          </button>
                          {/* Delete */}
                          <button
                            onClick={() => setDeletingUser(user)}
                            title="Delete user"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                          >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"/>
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {filtered.length > 0 && (
            <div className="px-5 py-3 border-t border-[var(--makhi-border)] bg-[var(--makhi-cream)]/40 flex items-center justify-between">
              <p className="text-xs text-slate-400">{filtered.length} result{filtered.length !== 1 ? 's' : ''}</p>
              <p className="text-xs text-slate-400">
                {activeCount} active · {blockedCount} blocked · {premiumCount} premium
              </p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}