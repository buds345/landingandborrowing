import React, { useEffect, useState } from 'react';
import {
  ContactInquiry,
  deleteContactInquiry,
  getContactInquiries,
  updateContactInquiry,
} from '../../api/admin';

type FilterStatus = 'all' | 'new' | 'read';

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

function InquiryModal({
  inquiry,
  onClose,
  onMarkRead,
  onDelete,
}: {
  inquiry: ContactInquiry;
  onClose: () => void;
  onMarkRead: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);

  const handleMarkRead = async () => {
    setBusy(true);
    await onMarkRead(inquiry.id);
    setBusy(false);
    onClose();
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this inquiry permanently?')) return;
    setBusy(true);
    await onDelete(inquiry.id);
    setBusy(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full border border-[var(--makhi-border)] max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-[var(--makhi-border)] flex items-start justify-between gap-4">
          <div>
            <h3 className="font-bold text-slate-900 text-lg">{inquiry.subject}</h3>
            <p className="text-sm text-slate-500 mt-1">
              From {inquiry.name} · {inquiry.email}
            </p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              label={inquiry.status === 'read' ? 'Read' : 'New'}
              colorClass={inquiry.status === 'read'
                ? 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'
                : 'bg-[var(--makhi-cream)] text-[var(--makhi-brown-dark)] ring-1 ring-[var(--makhi-border)]'}
            />
            {inquiry.createdAt && (
              <span className="text-xs text-slate-400">
                {new Date(inquiry.createdAt).toLocaleString()}
              </span>
            )}
          </div>

          <div className="rounded-xl bg-[var(--makhi-cream)]/60 border border-[var(--makhi-border)] p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Message</p>
            <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">{inquiry.message}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl bg-[var(--makhi-cream)]/60 p-3">
              <p className="text-xs text-slate-400 font-medium">Full Name</p>
              <p className="text-sm font-semibold text-slate-900 mt-0.5">{inquiry.name}</p>
            </div>
            <div className="rounded-xl bg-[var(--makhi-cream)]/60 p-3">
              <p className="text-xs text-slate-400 font-medium">Email</p>
              <a href={`mailto:${inquiry.email}`} className="text-sm font-semibold text-[var(--makhi-brown)] mt-0.5 block hover:underline">
                {inquiry.email}
              </a>
            </div>
          </div>
        </div>

        <div className="p-6 border-t border-[var(--makhi-border)] flex flex-wrap gap-3">
          {inquiry.status !== 'read' && (
            <button
              onClick={handleMarkRead}
              disabled={busy}
              className="px-4 py-2.5 rounded-xl bg-[var(--makhi-brown)] text-sm font-medium text-white hover:bg-[var(--makhi-brown-dark)] disabled:opacity-60 transition-colors"
            >
              Mark as Read
            </button>
          )}
          <a
            href={`mailto:${inquiry.email}?subject=Re: ${encodeURIComponent(inquiry.subject)}`}
            className="px-4 py-2.5 rounded-xl border border-[var(--makhi-border)] text-sm font-medium text-slate-600 hover:bg-[var(--makhi-cream)]/50 transition-colors"
          >
            Reply by Email
          </a>
          <button
            onClick={handleDelete}
            disabled={busy}
            className="px-4 py-2.5 rounded-xl bg-red-600 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60 transition-colors ml-auto"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

export function AdminContacts() {
  const [inquiries, setInquiries] = useState<ContactInquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
  const [selectedInquiry, setSelectedInquiry] = useState<ContactInquiry | null>(null);

  const loadInquiries = async () => {
    setLoading(true);
    try {
      const data = await getContactInquiries();
      setInquiries(data);
    } catch (e) {
      console.error('Failed to load contact inquiries', e);
      setInquiries([]);
    }
    setLoading(false);
  };

  useEffect(() => { loadInquiries(); }, []);

  const handleMarkRead = async (id: string) => {
    await updateContactInquiry(id, { status: 'read' });
    await loadInquiries();
  };

  const handleDelete = async (id: string) => {
    await deleteContactInquiry(id);
    await loadInquiries();
  };

  const filtered = inquiries.filter((item) => {
    if (filterStatus === 'new' && item.status === 'read') return false;
    if (filterStatus === 'read' && item.status !== 'read') return false;
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      item.name.toLowerCase().includes(q) ||
      item.email.toLowerCase().includes(q) ||
      item.subject.toLowerCase().includes(q) ||
      item.message.toLowerCase().includes(q)
    );
  });

  const newCount = inquiries.filter((i) => i.status !== 'read').length;
  const readCount = inquiries.length - newCount;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-full border-2 border-[var(--makhi-border)] border-t-[var(--makhi-brown)] animate-spin" />
          <p className="text-sm text-slate-400 font-medium">Loading inquiries…</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {selectedInquiry && (
        <InquiryModal
          inquiry={selectedInquiry}
          onClose={() => setSelectedInquiry(null)}
          onMarkRead={handleMarkRead}
          onDelete={handleDelete}
        />
      )}

      <div className="space-y-5 makhi-admin-page">
        <div className="rounded-2xl bg-white border border-[var(--makhi-border)] shadow-sm p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Contact Inquiries</h1>
              <p className="mt-0.5 text-sm text-slate-400">
                Messages submitted through the Contact Us page.
              </p>
            </div>
            <button
              onClick={loadInquiries}
              className="inline-flex items-center gap-2 self-start sm:self-auto rounded-xl border border-[var(--makhi-border)] bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-[var(--makhi-cream)]/50 transition-colors shadow-sm"
            >
              Refresh
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            icon={<svg className="w-5 h-5 text-[var(--makhi-brown)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25H4.5a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" /></svg>}
            label="Total Inquiries"
            value={inquiries.length}
            sub="all submissions"
            accent="bg-[var(--makhi-cream)]"
          />
          <StatCard
            icon={<svg className="w-5 h-5 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" /></svg>}
            label="New"
            value={newCount}
            sub="awaiting review"
            accent="bg-amber-50"
          />
          <StatCard
            icon={<svg className="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
            label="Read"
            value={readCount}
            sub="already reviewed"
            accent="bg-emerald-50"
          />
        </div>

        <div className="rounded-2xl bg-white border border-[var(--makhi-border)] shadow-sm p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <input
                className="w-full rounded-xl border border-[var(--makhi-border)] px-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[var(--makhi-brown-light)] transition"
                placeholder="Search by name, email, subject, or message…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="flex rounded-xl border border-[var(--makhi-border)] overflow-hidden divide-x divide-[var(--makhi-border)]">
              {(['all', 'new', 'read'] as FilterStatus[]).map((status) => (
                <button
                  key={status}
                  onClick={() => setFilterStatus(status)}
                  className={`px-3.5 py-2 text-xs font-semibold capitalize transition-colors ${filterStatus === status ? 'bg-[var(--makhi-brown)] text-white' : 'bg-white text-slate-500 hover:bg-[var(--makhi-cream)]/50'}`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--makhi-border)] bg-white shadow-sm overflow-hidden">
          {filtered.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <p className="text-sm text-slate-400 font-medium">No contact inquiries found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-[var(--makhi-border)]">
                <thead className="bg-[var(--makhi-cream)]/60">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-400">From</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-400">Subject</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-400">Message</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-400">Status</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-400">Received</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-400">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--makhi-border)]/50">
                  {filtered.map((inquiry) => (
                    <tr key={inquiry.id} className="hover:bg-[var(--makhi-cream)]/50/60 transition-colors">
                      <td className="px-4 py-3.5">
                        <p className="text-sm font-semibold text-slate-900">{inquiry.name}</p>
                        <p className="text-xs text-slate-400">{inquiry.email}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="text-sm text-slate-700 max-w-[180px] truncate">{inquiry.subject}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="text-sm text-slate-500 max-w-[260px] truncate">{inquiry.message}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge
                          label={inquiry.status === 'read' ? 'Read' : 'New'}
                          colorClass={inquiry.status === 'read'
                            ? 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'
                            : 'bg-[var(--makhi-cream)] text-[var(--makhi-brown-dark)] ring-1 ring-[var(--makhi-border)]'}
                        />
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="text-xs text-slate-400">
                          {inquiry.createdAt ? new Date(inquiry.createdAt).toLocaleString() : '—'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setSelectedInquiry(inquiry)}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[var(--makhi-brown)] hover:bg-[var(--makhi-cream)] transition-colors"
                          >
                            View
                          </button>
                          {inquiry.status !== 'read' && (
                            <button
                              onClick={() => handleMarkRead(inquiry.id)}
                              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
                            >
                              Mark Read
                            </button>
                          )}
                          <button
                            onClick={() => handleDelete(inquiry.id)}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
