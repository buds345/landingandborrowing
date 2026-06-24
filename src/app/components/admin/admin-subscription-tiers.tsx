import React, { useEffect, useState } from 'react';
import { X, Edit2, RotateCcw } from 'lucide-react';
import { getSubscriptionTiers, updateSubscriptionTier, resetSubscriptionTiers } from '../../api/subscriptions';
import { SubscriptionTierConfig, SubscriptionTier } from '../../../types/subscription';

const TIER_CARD_STYLES: Record<string, {
  card: string; title: string; desc: string; editBtn: string;
}> = {
  free: {
    card: 'border-[var(--makhi-border)] bg-[var(--makhi-cream)]/50',
    title: 'text-[var(--makhi-text)]',
    desc: 'text-[var(--makhi-muted)]',
    editBtn: 'bg-[var(--makhi-cream)] text-[var(--makhi-brown)] hover:bg-[var(--makhi-cream-dark)]',
  },
  basic: {
    card: 'border-[var(--makhi-brown-light)]/40 bg-[var(--makhi-cream)]',
    title: 'text-[var(--makhi-brown-dark)]',
    desc: 'text-[var(--makhi-brown-light)]',
    editBtn: 'bg-[var(--makhi-cream-dark)] text-[var(--makhi-brown)] hover:bg-[var(--makhi-border)]',
  },
  pro: {
    card: 'border-[var(--makhi-green)]/30 bg-emerald-50/50',
    title: 'text-[var(--makhi-green-dark)]',
    desc: 'text-[var(--makhi-green)]',
    editBtn: 'bg-emerald-100 text-[var(--makhi-green-dark)] hover:bg-emerald-200',
  },
  premium: {
    card: 'border-amber-200 bg-amber-50/60',
    title: 'text-amber-900',
    desc: 'text-amber-700',
    editBtn: 'bg-amber-100 text-amber-800 hover:bg-amber-200',
  },
};

function getTierStyle(tier: SubscriptionTierConfig) {
  const key = (tier.id || tier.name || '').toLowerCase();
  return TIER_CARD_STYLES[key] || TIER_CARD_STYLES.free;
}

export function AdminSubscriptionTiers() {
  const [tiers, setTiers] = useState<SubscriptionTierConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingTier, setEditingTier] = useState<SubscriptionTierConfig | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const loadTiers = async () => {
    setLoading(true);
    try {
      const data = await getSubscriptionTiers();
      setTiers(data);
    } catch (e) {
      console.error('Failed to load subscription tiers', e);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadTiers();
  }, []);

  const handleEdit = (tier: SubscriptionTierConfig) => {
    setEditingTier({ ...tier });
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    if (!editingTier) return;
    try {
      await updateSubscriptionTier(editingTier.id as SubscriptionTier, editingTier);
      await loadTiers();
      setIsModalOpen(false);
    } catch (e) {
      console.error('Failed to save tier', e);
    }
  };

  const handleReset = async () => {
    if (window.confirm('Reset all subscription tiers to defaults?')) {
      try {
        await resetSubscriptionTiers();
        await loadTiers();
      } catch (e) {
        console.error('Failed to reset tiers', e);
      }
    }
  };

  if (loading) return <div className="text-center py-8 makhi-admin-muted">Loading tiers…</div>;

  return (
    <div className="space-y-6 makhi-admin-page">
      <div className="makhi-admin-panel p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold makhi-admin-heading">Subscription Tiers</h1>
            <p className="mt-1 text-sm makhi-admin-muted">Manage subscription plans and their features.</p>
          </div>
          <button
            onClick={handleReset}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-[var(--makhi-cream)] text-[var(--makhi-brown)] hover:bg-[var(--makhi-cream-dark)] transition font-medium text-sm"
          >
            <RotateCcw className="w-4 h-4" />
            Reset to Defaults
          </button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {(() => {
          const visibleNames = ['free', 'basic', 'pro', 'premium'];
          const filtered = tiers.filter(t => visibleNames.includes((t.name || '').toLowerCase()));
          const ordered = visibleNames.map(n => filtered.find(t => (t.name || '').toLowerCase() === n)).filter(Boolean) as SubscriptionTierConfig[];
          return ordered.map((tier) => {
          const style = getTierStyle(tier);
          return (
          <div
            key={tier.id}
            className={`rounded-[2rem] border-2 p-6 shadow-sm hover:shadow-md transition ${style.card}`}
          >
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className={`text-2xl font-bold ${style.title}`}>{tier.name}</h3>
                <p className={`text-sm mt-1 ${style.desc}`}>{tier.description}</p>
              </div>
              <button
                onClick={() => handleEdit(tier)}
                className={`p-2 rounded-xl transition ${style.editBtn}`}
              >
                <Edit2 className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 mb-6">
              <div className="flex justify-between items-center text-sm">
                <span className="makhi-admin-muted">Price</span>
                <span className="font-semibold makhi-admin-heading">
                  {tier.price === 0
                    ? 'Free'
                    : typeof tier.price === 'number'
                    ? `R${tier.price.toFixed(0)}/${tier.billingCycle === 'monthly' ? 'mo' : 'yr'}`
                    : '—'}
                </span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="makhi-admin-muted">Max Items</span>
                <span className="font-semibold makhi-admin-heading">{typeof tier.maxItems === 'number' ? tier.maxItems : '—'}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="makhi-admin-muted">Loan Duration</span>
                <span className="font-semibold makhi-admin-heading">{typeof tier.loanDurationDays === 'number' ? `${tier.loanDurationDays} days` : '—'}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="makhi-admin-muted">Ads</span>
                <span className="font-semibold makhi-admin-heading">{tier.hasAds ? 'Yes' : 'No'}</span>
              </div>
            </div>

            <div className="border-t border-[var(--makhi-border)] pt-4">
              <p className="text-xs font-semibold makhi-admin-muted mb-2">FEATURES</p>
              <ul className="space-y-2">
                {(tier.features || []).map((feature, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-sm text-[var(--makhi-text)]">
                    <span className="text-[var(--makhi-brown)] mt-1">✓</span>
                    {feature}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          );
          });
        })()}
      </div>

      {/* Edit Modal */}
      {isModalOpen && editingTier && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-[var(--makhi-border)] p-6 flex items-center justify-between">
              <h2 className="text-2xl font-bold makhi-admin-heading">Edit {editingTier.name}</h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-2 hover:bg-[var(--makhi-cream)] rounded-xl transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium makhi-admin-muted mb-2">Name</label>
                <input
                  type="text"
                  value={editingTier.name}
                  onChange={(e) =>
                    setEditingTier({ ...editingTier, name: e.target.value })
                  }
                  className="w-full px-4 py-2 makhi-admin-input focus:outline-none focus:ring-2 focus:ring-[var(--makhi-brown-light)]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium makhi-admin-muted mb-2">Description</label>
                <input
                  type="text"
                  value={editingTier.description}
                  onChange={(e) =>
                    setEditingTier({ ...editingTier, description: e.target.value })
                  }
                  className="w-full px-4 py-2 makhi-admin-input focus:outline-none focus:ring-2 focus:ring-[var(--makhi-brown-light)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium makhi-admin-muted mb-2">Price (R)</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={editingTier.price}
                    onChange={(e) =>
                      setEditingTier({ ...editingTier, price: parseFloat(e.target.value) })
                    }
                    className="w-full px-4 py-2 makhi-admin-input focus:outline-none focus:ring-2 focus:ring-[var(--makhi-brown-light)]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium makhi-admin-muted mb-2">Max Items</label>
                  <input
                    type="number"
                    min="1"
                    value={editingTier.maxItems}
                    onChange={(e) =>
                      setEditingTier({ ...editingTier, maxItems: parseInt(e.target.value) })
                    }
                    className="w-full px-4 py-2 makhi-admin-input focus:outline-none focus:ring-2 focus:ring-[var(--makhi-brown-light)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium makhi-admin-muted mb-2">Loan Duration (days)</label>
                  <input
                    type="number"
                    min="1"
                    value={editingTier.loanDurationDays}
                    onChange={(e) =>
                      setEditingTier({ ...editingTier, loanDurationDays: parseInt(e.target.value) })
                    }
                    className="w-full px-4 py-2 makhi-admin-input focus:outline-none focus:ring-2 focus:ring-[var(--makhi-brown-light)]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium makhi-admin-muted mb-2">1st Notification (days before)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={editingTier.firstNotificationDaysBefore}
                    onChange={(e) =>
                      setEditingTier({ ...editingTier, firstNotificationDaysBefore: parseFloat(e.target.value) })
                    }
                    className="w-full px-4 py-2 makhi-admin-input focus:outline-none focus:ring-2 focus:ring-[var(--makhi-brown-light)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium makhi-admin-muted mb-2">2nd Notification (days before)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={editingTier.secondNotificationDaysBefore}
                    onChange={(e) =>
                      setEditingTier({ ...editingTier, secondNotificationDaysBefore: parseFloat(e.target.value) })
                    }
                    className="w-full px-4 py-2 makhi-admin-input focus:outline-none focus:ring-2 focus:ring-[var(--makhi-brown-light)]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium makhi-admin-muted mb-2">Has Ads</label>
                  <select
                    value={editingTier.hasAds ? 'yes' : 'no'}
                    onChange={(e) =>
                      setEditingTier({ ...editingTier, hasAds: e.target.value === 'yes' })
                    }
                    className="w-full px-4 py-2 makhi-admin-input focus:outline-none focus:ring-2 focus:ring-[var(--makhi-brown-light)]"
                  >
                    <option value="yes">Yes</option>
                    <option value="no">No</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium makhi-admin-muted mb-2">Features (one per line)</label>
                <textarea
                  value={editingTier.features.join('\n')}
                  onChange={(e) =>
                    setEditingTier({
                      ...editingTier,
                      features: e.target.value.split('\n').filter(f => f.trim()),
                    })
                  }
                  className="w-full px-4 py-2 makhi-admin-input focus:outline-none focus:ring-2 focus:ring-[var(--makhi-brown-light)]"
                  rows={4}
                />
              </div>
            </div>

            <div className="sticky bottom-0 bg-[var(--makhi-cream)]/60 border-t border-[var(--makhi-border)] p-6 flex gap-3 justify-end">
              <button
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-[var(--makhi-border)] text-[var(--makhi-brown)] hover:bg-[var(--makhi-cream)] transition font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                className="px-4 py-2 rounded-xl bg-[var(--makhi-brown)] text-white hover:bg-[var(--makhi-brown-dark)] transition font-medium"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
