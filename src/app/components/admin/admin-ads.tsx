import React, { useEffect, useState, useRef } from 'react';
import { getAds, deleteAd, toggleAdActive, updateAd, createAd } from '../../api/admin';

interface AdminAd {
  id: string;
  title: string;
  ownerId: string;
  active: boolean;
  category?: string;
  price?: number;
  views?: number;
  createdAt?: string;
  location?: string;
  description?: string;
  imageUrl?: string;
}

type FilterStatus = 'all' | 'active' | 'inactive';
type SortField = 'title' | 'views' | 'createdAt' | 'price';

const STATUS_COLORS: Record<string, string> = {
  active:   'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
  inactive: 'bg-slate-100 text-slate-500 ring-1 ring-slate-200',
};

const CATEGORY_COLORS: Record<string, string> = {
  Tools:       'bg-amber-50   text-amber-700   ring-amber-200',
  Vehicles:    'bg-[var(--makhi-cream)]    text-[var(--makhi-brown-dark)]    ring-[var(--makhi-border)]',
  Electronics: 'bg-violet-50  text-violet-700  ring-violet-200',
  Sports:      'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Other:       'bg-[var(--makhi-cream)]/60   text-slate-600   ring-slate-200',
};

function Badge({ label, colorClass }: { label: string; colorClass: string }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${colorClass}`}>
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

function ConfirmModal({ message, onConfirm, onCancel }: { message: string; onConfirm: () => void; onCancel: () => void }) {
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

function AddAdModal({ onClose }: { onClose: () => void }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('Other');
  const [ownerId, setOwnerId] = useState('');
  const [location, setLocation] = useState('');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const readFileAsDataUrl = (file: File) => new Promise<string>((res, rej) => {
    const reader = new FileReader();
    reader.onload = () => res(String(reader.result));
    reader.onerror = () => rej(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const dataUrl = await readFileAsDataUrl(f);
      setImageUrl(dataUrl);
    } catch (err) {
      console.error('Failed to read image file', err);
    }
  };

  const handleAdd = async () => {
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        ownerId: ownerId.trim(),
        description: description.trim(),
        price: price ? parseFloat(price) : null,
        category,
        location: location.trim(),
        active: true,
        imageUrl: imageUrl,
      };
      const created = await createAd(payload);
      if (!created) {
        throw new Error('Create returned no data');
      }
      // success: close modal and allow parent to refresh
      setSaving(false);
      onClose();
      return;
    } catch (err: any) {
      console.error('Failed to create ad', err);
      // surface error to user by simple alert (keeps modal open)
      try {
        alert('Failed to create ad: ' + (err?.message || String(err)));
      } catch (e) {}
      setSaving(false);
      return;
    }
  };

  const isValid = title.trim() && ownerId.trim();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-xl p-6 max-w-lg w-full mx-4 border border-[var(--makhi-border)] max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--makhi-cream)]">
              <svg className="w-5 h-5 text-[var(--makhi-brown)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
              </svg>
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-lg leading-tight">Add New Ad</h3>
              <p className="text-xs text-slate-400">Create a new marketplace listing</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/>
            </svg>
          </button>
        </div>

        <div className="space-y-4">
          {/* Title */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
              Title <span className="text-red-400">*</span>
            </label>
            <input
              className="w-full rounded-xl border border-[var(--makhi-border)] px-3 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[var(--makhi-brown-light)] transition"
              placeholder="e.g. iPhone 14 Pro — like new"
              value={title}
              onChange={e => setTitle(e.target.value)}
            />
          </div>

          {/* Owner ID */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
              Owner ID <span className="text-red-400">*</span>
            </label>
            <input
              className="w-full rounded-xl border border-[var(--makhi-border)] px-3 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[var(--makhi-brown-light)] transition"
              placeholder="e.g. user_abc123"
              value={ownerId}
              onChange={e => setOwnerId(e.target.value)}
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Description</label>
            <textarea
              rows={3}
              className="w-full rounded-xl border border-[var(--makhi-border)] px-3 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[var(--makhi-brown-light)] transition resize-none"
              placeholder="Describe the item, its condition, and any relevant details…"
              value={description}
              onChange={e => setDescription(e.target.value)}
            />
          </div>

          {/* Price + Category */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Price (R)</label>
              <input
                type="number"
                min="0"
                className="w-full rounded-xl border border-[var(--makhi-border)] px-3 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[var(--makhi-brown-light)] transition"
                placeholder="0.00"
                value={price}
                onChange={e => setPrice(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Category</label>
              <select
                className="w-full rounded-xl border border-[var(--makhi-border)] px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[var(--makhi-brown-light)] transition bg-white"
                value={category}
                onChange={e => setCategory(e.target.value)}
              >
                {['Tools', 'Vehicles', 'Electronics', 'Sports', 'Other'].map(c => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Location */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Location</label>
            <input
              className="w-full rounded-xl border border-[var(--makhi-border)] px-3 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[var(--makhi-brown-light)] transition"
              placeholder="e.g. Cape Town, Western Cape"
              value={location}
              onChange={e => setLocation(e.target.value)}
            />
          </div>

          {/* Image upload placeholder */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Image</label>
            <div className="w-full rounded-xl border-2 border-dashed border-[var(--makhi-border)] px-4 py-6 flex flex-col items-center gap-2 text-center hover:border-[var(--makhi-brown-light)] hover:bg-[var(--makhi-cream)]/30 transition-colors cursor-pointer"
                 onClick={() => fileInputRef.current?.click()}
                 onDragOver={(e) => e.preventDefault()}
                 onDrop={async (e) => {
                   e.preventDefault();
                   const f = e.dataTransfer?.files?.[0];
                   if (f) {
                     try { const dataUrl = await readFileAsDataUrl(f); setImageUrl(dataUrl); } catch (err) { console.error(err); }
                   }
                 }}
            >
              <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
              <svg className="w-8 h-8 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
              </svg>
              <p className="text-sm text-slate-400">Click to upload or drag & drop</p>
              <p className="text-xs text-slate-300">PNG, JPG, WEBP up to 5MB</p>
              {imageUrl && (
                <img src={imageUrl} alt="preview" className="w-full h-40 object-cover rounded-md mt-3" />
              )}
            </div>
          </div>
        </div>

        {/* Active toggle */}
        <div className="flex items-center justify-between mt-5 px-4 py-3 rounded-xl bg-[var(--makhi-cream)]/60 border border-[var(--makhi-border)]">
          <div>
            <p className="text-sm font-semibold text-slate-700">Publish immediately</p>
            <p className="text-xs text-slate-400">Set ad as active when created</p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input type="checkbox" defaultChecked className="sr-only peer" />
            <div className="w-10 h-6 bg-slate-200 peer-focus:ring-2 peer-focus:ring-[var(--makhi-brown-light)] rounded-full peer peer-checked:bg-[var(--makhi-brown)] after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-4"></div>
          </label>
        </div>

        <div className="flex gap-3 mt-5">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2.5 rounded-xl border border-[var(--makhi-border)] text-sm font-medium text-slate-600 hover:bg-[var(--makhi-cream)]/50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleAdd}
            disabled={saving || !isValid}
            className="flex-1 px-4 py-2.5 rounded-xl bg-[var(--makhi-brown)] text-sm font-medium text-white hover:bg-[var(--makhi-brown-dark)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
          >
            {saving ? (
              <>
                <div className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                Creating…
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                </svg>
                Create Ad
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

function EditModal({ ad, onSave, onClose }: { ad: AdminAd; onSave: (id: string, data: Partial<AdminAd>) => Promise<void>; onClose: () => void }) {
  const [title, setTitle] = useState(ad.title);
  const [description, setDescription] = useState(ad.description || '');
  const [price, setPrice] = useState(String(ad.price ?? ''));
  const [category, setCategory] = useState(ad.category || 'Other');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    await onSave(ad.id, { title, description, price: parseFloat(price) || 0, category });
    setSaving(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-xl p-6 max-w-md w-full mx-4 border border-[var(--makhi-border)]">
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-bold text-slate-900 text-lg">Edit Ad</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Title</label>
            <input
              className="w-full rounded-xl border border-[var(--makhi-border)] px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[var(--makhi-brown-light)] transition"
              value={title} onChange={e => setTitle(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Description</label>
            <textarea
              rows={3}
              className="w-full rounded-xl border border-[var(--makhi-border)] px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[var(--makhi-brown-light)] transition resize-none"
              value={description} onChange={e => setDescription(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Price (R)</label>
              <input
                type="number" min="0"
                className="w-full rounded-xl border border-[var(--makhi-border)] px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[var(--makhi-brown-light)] transition"
                value={price} onChange={e => setPrice(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Category</label>
              <select
                className="w-full rounded-xl border border-[var(--makhi-border)] px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[var(--makhi-brown-light)] transition bg-white"
                value={category} onChange={e => setCategory(e.target.value)}
              >
                {['Tools','Vehicles','Electronics','Sports','Other'].map(c => <option key={c}>{c}</option>)}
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

function ViewModal({ ad, onClose }: { ad: AdminAd; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-xl p-6 max-w-md w-full mx-4 border border-[var(--makhi-border)]">
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-bold text-slate-900 text-lg">Ad Details</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>

        <div className="w-full h-40 rounded-xl bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center mb-5">
          <svg className="w-12 h-12 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909M3 21h18M3.75 3h16.5M4.5 3v18m15-18v18"/></svg>
        </div>

        <div className="space-y-3">
          <div className="flex items-start justify-between">
            <div>
              <h4 className="font-bold text-slate-900 text-base">{ad.title}</h4>
              <p className="text-xs text-slate-400 mt-0.5">ID: {ad.id} · Owner: {ad.ownerId}</p>
            </div>
            <Badge label={ad.active ? 'Active' : 'Inactive'} colorClass={ad.active ? STATUS_COLORS.active : STATUS_COLORS.inactive} />
          </div>

          {ad.description && <p className="text-sm text-slate-600">{ad.description}</p>}

          <div className="grid grid-cols-3 gap-3 pt-2">
            <div className="rounded-xl bg-[var(--makhi-cream)]/60 p-3 text-center">
              <p className="text-xs text-slate-400 font-medium">Price</p>
              <p className="text-sm font-bold text-slate-900 mt-0.5">{ad.price != null ? `R${ad.price}` : '—'}</p>
            </div>
            <div className="rounded-xl bg-[var(--makhi-cream)]/60 p-3 text-center">
              <p className="text-xs text-slate-400 font-medium">Views</p>
              <p className="text-sm font-bold text-slate-900 mt-0.5">{ad.views ?? '—'}</p>
            </div>
            <div className="rounded-xl bg-[var(--makhi-cream)]/60 p-3 text-center">
              <p className="text-xs text-slate-400 font-medium">Category</p>
              <p className="text-sm font-bold text-slate-900 mt-0.5">{ad.category ?? '—'}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <svg className="w-3.5 h-3.5 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6l4 2m4-2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
            <span className="text-xs text-slate-400">Listed: {ad.createdAt ?? 'Unknown'}</span>
            {ad.location && (
              <>
                <span className="text-slate-200">·</span>
                <svg className="w-3.5 h-3.5 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z"/></svg>
                <span className="text-xs text-slate-400">{ad.location}</span>
              </>
            )}
          </div>
        </div>

        <button onClick={onClose} className="mt-5 w-full px-4 py-2.5 rounded-xl border border-[var(--makhi-border)] text-sm font-medium text-slate-600 hover:bg-[var(--makhi-cream)]/50 transition-colors">
          Close
        </button>
      </div>
    </div>
  );
}

export function AdminAds() {
  const [ads, setAds] = useState<AdminAd[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [sortField, setSortField] = useState<SortField>('createdAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [editingAd, setEditingAd] = useState<AdminAd | null>(null);
  const [viewingAd, setViewingAd] = useState<AdminAd | null>(null);
  const [deletingAd, setDeletingAd] = useState<AdminAd | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [addingAd, setAddingAd] = useState(false);

  const loadAds = async () => {
    setLoading(true);
    const data = await getAds();
    setAds(Array.isArray(data) ? data : []);
    setLoading(false);
  };

  useEffect(() => { loadAds(); }, []);

  const handleSaveEdit = async (id: string, data: Partial<AdminAd>) => {
    await updateAd(id, data);
    await loadAds();
  };

  const handleDelete = async () => {
    if (!deletingAd) return;
    await deleteAd(deletingAd.id);
    setDeletingAd(null);
    await loadAds();
  };

  const handleToggle = async (ad: AdminAd) => {
    setTogglingId(ad.id);
    await toggleAdActive(ad.id);
    await loadAds();
    setTogglingId(null);
  };

  const handleBulkDelete = async () => {
    if (!window.confirm(`Delete ${selectedIds.size} selected ad(s)?`)) return;
    await Promise.all([...selectedIds].map(id => deleteAd(id)));
    setSelectedIds(new Set());
    await loadAds();
  };

  const handleBulkToggle = async (activate: boolean) => {
    await Promise.all([...selectedIds].map(id => toggleAdActive(id)));
    setSelectedIds(new Set());
    await loadAds();
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filtered.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filtered.map(a => a.id)));
    }
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('asc'); }
  };

  const categories = ['all', ...Array.from(new Set(ads.map(a => a.category || 'Other')))];

  const filtered = ads
    .filter(a => {
      if (filterStatus === 'active' && !a.active) return false;
      if (filterStatus === 'inactive' && a.active) return false;
      if (filterCategory !== 'all' && (a.category || 'Other') !== filterCategory) return false;
      if (search && !a.title.toLowerCase().includes(search.toLowerCase()) &&
          !a.ownerId.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    })
    .sort((a, b) => {
      let av: any, bv: any;
      if (sortField === 'title') { av = a.title; bv = b.title; }
      else if (sortField === 'views') { av = a.views ?? 0; bv = b.views ?? 0; }
      else if (sortField === 'price') { av = a.price ?? 0; bv = b.price ?? 0; }
      else { av = a.createdAt ?? ''; bv = b.createdAt ?? ''; }
      if (av < bv) return sortDir === 'asc' ? -1 : 1;
      if (av > bv) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });

  const activeCount = ads.filter(a => a.active).length;
  const inactiveCount = ads.length - activeCount;
  const totalViews = ads.reduce((s, a) => s + (a.views ?? 0), 0);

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
        <p className="text-sm text-slate-400 font-medium">Loading ads…</p>
      </div>
    </div>
  );

  return (
    <>
      {deletingAd && (
        <ConfirmModal
          message={`Are you sure you want to permanently delete "${deletingAd.title}"? This action cannot be undone.`}
          onConfirm={handleDelete}
          onCancel={() => setDeletingAd(null)}
        />
      )}
      {editingAd && (
        <EditModal ad={editingAd} onSave={handleSaveEdit} onClose={() => setEditingAd(null)} />
      )}
      {viewingAd && (
        <ViewModal ad={viewingAd} onClose={() => setViewingAd(null)} />
      )}
      {addingAd && (
        <AddAdModal onClose={() => { setAddingAd(false); loadAds(); }} />
      )}

      <div className="space-y-5 makhi-admin-page">
        {/* ── Header ── */}
        <div className="rounded-2xl bg-white border border-[var(--makhi-border)] shadow-sm p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Ad Management</h1>
              <p className="mt-0.5 text-sm text-slate-400">Review, moderate, and manage all marketplace listings.</p>
            </div>
            <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
              <button
                onClick={loadAds}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--makhi-border)] bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-[var(--makhi-cream)]/50 transition-colors shadow-sm"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99"/></svg>
                Refresh
              </button>
              <button
                onClick={() => setAddingAd(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--makhi-brown)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--makhi-brown-dark)] transition-colors shadow-sm"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                </svg>
                Add Ad
              </button>
            </div>
          </div>
        </div>

        {/* ── Stats ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            icon={<svg className="w-5 h-5 text-[var(--makhi-brown)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/></svg>}
            label="Total Ads" value={ads.length} sub="across all categories" accent="bg-[var(--makhi-cream)]"
          />
          <StatCard
            icon={<svg className="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>}
            label="Active" value={activeCount} sub={`${ads.length ? Math.round(activeCount / ads.length * 100) : 0}% of total`} accent="bg-emerald-50"
          />
          <StatCard
            icon={<svg className="w-5 h-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"/></svg>}
            label="Inactive" value={inactiveCount} sub="pending or paused" accent="bg-slate-100"
          />
          <StatCard
            icon={<svg className="w-5 h-5 text-violet-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z M15 12a3 3 0 11-6 0 3 3 0 016 0z"/></svg>}
            label="Total Views" value={totalViews.toLocaleString()} sub="cumulative impressions" accent="bg-violet-50"
          />
        </div>

        {/* ── Filters & Search ── */}
        <div className="rounded-2xl bg-white border border-[var(--makhi-border)] shadow-sm p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"/></svg>
              <input
                className="w-full rounded-xl border border-[var(--makhi-border)] pl-9 pr-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[var(--makhi-brown-light)] transition"
                placeholder="Search by title or owner ID…"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            <div className="flex rounded-xl border border-[var(--makhi-border)] overflow-hidden divide-x divide-[var(--makhi-border)]">
              {(['all', 'active', 'inactive'] as FilterStatus[]).map(s => (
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
              value={filterCategory}
              onChange={e => setFilterCategory(e.target.value)}
            >
              {categories.map(c => <option key={c} value={c}>{c === 'all' ? 'All Categories' : c}</option>)}
            </select>
          </div>
        </div>

        {/* ── Bulk Actions ── */}
        {selectedIds.size > 0 && (
          <div className="rounded-2xl bg-[var(--makhi-cream)] border border-[var(--makhi-border)] px-4 py-3 flex flex-wrap items-center gap-3">
            <span className="text-sm font-semibold text-[var(--makhi-brown-dark)]">{selectedIds.size} selected</span>
            <div className="flex gap-2 ml-auto flex-wrap">
              <button onClick={() => handleBulkToggle(true)} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors">
                Activate All
              </button>
              <button onClick={() => handleBulkToggle(false)} className="px-3 py-1.5 rounded-lg bg-[var(--makhi-brown)] text-xs font-semibold text-white hover:bg-[var(--makhi-brown-dark)] transition-colors">
                Deactivate All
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
              Showing <span className="font-semibold text-slate-700">{filtered.length}</span> of <span className="font-semibold text-slate-700">{ads.length}</span> ads
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[var(--makhi-border)]">
              <thead className="bg-[var(--makhi-cream)]/60">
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
                    <button onClick={() => handleSort('title')} className="flex items-center text-xs font-semibold uppercase tracking-wider text-slate-400 hover:text-slate-600 transition-colors">
                      Title <SortIcon field="title" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-400">Owner</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-400">Category</th>
                  <th className="px-4 py-3 text-left">
                    <button onClick={() => handleSort('price')} className="flex items-center text-xs font-semibold uppercase tracking-wider text-slate-400 hover:text-slate-600 transition-colors">
                      Price <SortIcon field="price" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left">
                    <button onClick={() => handleSort('views')} className="flex items-center text-xs font-semibold uppercase tracking-wider text-slate-400 hover:text-slate-600 transition-colors">
                      Views <SortIcon field="views" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-400">Status</th>
                  <th className="px-4 py-3 text-left">
                    <button onClick={() => handleSort('createdAt')} className="flex items-center text-xs font-semibold uppercase tracking-wider text-slate-400 hover:text-slate-600 transition-colors">
                      Listed <SortIcon field="createdAt" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-400">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--makhi-border)]/50">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-5 py-16 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <svg className="w-10 h-10 text-slate-200" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z"/></svg>
                        <p className="text-sm text-slate-400 font-medium">No ads match your filters</p>
                        <button onClick={() => { setSearch(''); setFilterStatus('all'); setFilterCategory('all'); }} className="text-xs text-[var(--makhi-brown)] hover:text-[var(--makhi-brown-dark)] transition-colors">Clear filters</button>
                      </div>
                    </td>
                  </tr>
                ) : filtered.map(ad => (
                  <tr key={ad.id} className={`hover:bg-[var(--makhi-cream)]/50/60 transition-colors ${selectedIds.has(ad.id) ? 'bg-[var(--makhi-cream)]/40' : ''}`}>
                    <td className="pl-5 pr-3 py-3.5">
                      <input
                        type="checkbox"
                        className="rounded border-slate-300 text-[var(--makhi-brown)] focus:ring-[var(--makhi-brown-light)]"
                        checked={selectedIds.has(ad.id)}
                        onChange={() => toggleSelect(ad.id)}
                      />
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-slate-100 to-slate-200 flex-shrink-0 flex items-center justify-center">
                          <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909"/></svg>
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-slate-900 leading-tight">{ad.title}</p>
                          <p className="text-xs text-slate-400">#{ad.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-[var(--makhi-brown)] flex items-center justify-center flex-shrink-0">
                          <span className="text-[10px] font-bold text-white">{ad.ownerId.toString().slice(0,1).toUpperCase()}</span>
                        </div>
                        <span className="text-sm text-slate-700 font-medium">{ad.ownerId}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge
                        label={ad.category || 'Other'}
                        colorClass={`${CATEGORY_COLORS[ad.category || 'Other'] || CATEGORY_COLORS.Other} ring-1`}
                      />
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="text-sm font-semibold text-slate-800">
                        {ad.price != null ? `R${ad.price.toLocaleString()}` : <span className="text-slate-300 font-normal">—</span>}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="text-sm text-slate-600">{ad.views?.toLocaleString() ?? <span className="text-slate-300">—</span>}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge label={ad.active ? 'Active' : 'Inactive'} colorClass={ad.active ? STATUS_COLORS.active : STATUS_COLORS.inactive} />
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="text-xs text-slate-400">{ad.createdAt ?? '—'}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => setViewingAd(ad)}
                          title="View details"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z M15 12a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                        </button>
                        <button
                          onClick={() => setEditingAd(ad)}
                          title="Edit ad"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-[var(--makhi-brown)] hover:bg-[var(--makhi-cream)] transition-colors"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10"/></svg>
                        </button>
                        <button
                          onClick={() => handleToggle(ad)}
                          disabled={togglingId === ad.id}
                          title={ad.active ? 'Deactivate' : 'Activate'}
                          className={`p-1.5 rounded-lg transition-colors ${ad.active ? 'text-slate-400 hover:text-amber-600 hover:bg-amber-50' : 'text-slate-400 hover:text-emerald-600 hover:bg-emerald-50'}`}
                        >
                          {togglingId === ad.id
                            ? <div className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin"/>
                            : ad.active
                              ? <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"/></svg>
                              : <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                          }
                        </button>
                        <button
                          onClick={() => setDeletingAd(ad)}
                          title="Delete ad"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"/></svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filtered.length > 0 && (
            <div className="px-5 py-3 border-t border-[var(--makhi-border)] bg-[var(--makhi-cream)]/40 flex items-center justify-between">
              <p className="text-xs text-slate-400">{filtered.length} result{filtered.length !== 1 ? 's' : ''}</p>
              <p className="text-xs text-slate-400">
                {activeCount} active · {inactiveCount} inactive
              </p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}6