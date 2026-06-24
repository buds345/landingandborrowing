import React, { useState } from 'react';
import { Clock, Package, CheckCircle2 } from 'lucide-react';
import { Transaction, Item, UserRole } from '../App';
import { MakhiAppHeader } from './brand/makhi-ui';

interface TransactionHistoryViewProps {
  transactions: Transaction[];
  items: Item[];
  currentRole: UserRole;
  displayName?: string;
  onTransactionClick: (transactionId: string) => void;
}

export function TransactionHistoryView({
  transactions,
  items,
  currentRole,
  displayName,
  onTransactionClick,
}: TransactionHistoryViewProps) {
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');

  const filteredTransactions = transactions.filter((tx) => {
    if (filter === 'all') return true;
    if (filter === 'active')
      return ['negotiating', 'agreed', 'handed_over', 'active'].includes(tx.status);
    if (filter === 'completed') return ['returned', 'completed', 'disputed'].includes(tx.status);
    return true;
  });

  const getStatusColor = (status: Transaction['status']) => {
    switch (status) {
      case 'negotiating':
        return 'bg-amber-50 text-amber-800 ring-1 ring-amber-200';
      case 'agreed':
        return 'bg-[var(--makhi-cream)] text-[var(--makhi-brown-dark)] ring-1 ring-[var(--makhi-border)]';
      case 'handed_over':
        return 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200';
      case 'active':
        return 'bg-green-50 text-[var(--makhi-green-dark)] ring-1 ring-green-200';
      case 'returned':
        return 'bg-orange-50 text-orange-800 ring-1 ring-orange-200';
      case 'completed':
        return 'bg-slate-100 text-slate-600 ring-1 ring-slate-200';
      case 'disputed':
        return 'bg-red-50 text-red-700 ring-1 ring-red-200';
      default:
        return 'bg-slate-100 text-slate-600 ring-1 ring-slate-200';
    }
  };

  const getStatusText = (status: Transaction['status']) => {
    switch (status) {
      case 'negotiating':
        return 'Negotiating';
      case 'agreed':
        return 'Terms Agreed';
      case 'handed_over':
        return 'Handed Over';
      case 'active':
        return 'Active';
      case 'returned':
        return 'Returned';
      case 'completed':
        return 'Completed';
      case 'disputed':
        return 'Disputed';
      default:
        return status;
    }
  };

  return (
    <div className="flex flex-col h-full makhi-screen">
      <MakhiAppHeader displayName={displayName} />

      <div className="makhi-cream-panel px-6 py-4 border-b border-[var(--makhi-border)]">
        <h2 className="text-xl font-bold text-[var(--makhi-brown-dark)]">My conversations</h2>
        <p className="text-sm text-[var(--makhi-muted)] mt-1">
          {currentRole === 'lender' ? "Items you've lent" : "Items you've borrowed"}
        </p>
      </div>

      <div className="bg-white border-b border-[var(--makhi-border)]">
        <div className="flex">
          {(['all', 'active', 'completed'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`flex-1 py-3 text-sm font-medium capitalize transition-all ${
                filter === tab
                  ? 'text-[var(--makhi-brown-dark)] border-b-2 border-[var(--makhi-brown)] bg-[var(--makhi-cream)]/50'
                  : 'text-[var(--makhi-muted)] hover:text-[var(--makhi-brown)] hover:bg-[var(--makhi-cream)]/30'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 pb-24 bg-[var(--makhi-white)]">
        {filteredTransactions.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
            <div className="bg-[var(--makhi-cream)] rounded-full p-8 mb-4">
              <Package className="w-16 h-16 text-[var(--makhi-brown-light)]" />
            </div>
            <p className="text-[var(--makhi-text)] mb-2 font-medium">No conversations found</p>
            <p className="text-sm text-[var(--makhi-muted)]">
              {filter === 'active'
                ? 'You don\'t have any active transactions'
                : 'Start browsing items to create your first transaction'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredTransactions.map((transaction) => {
              const item = items.find((i) => i.id === transaction.itemId);
              if (!item) return null;

              const hasHandoverEvidence = (transaction.evidence ?? []).some(
                (e) => e.type === 'handover'
              );
              const hasReturnEvidence = (transaction.evidence ?? []).some(
                (e) => e.type === 'return'
              );
              
              const msgs = transaction.messages ?? [];
              const lastMessage = msgs[msgs.length - 1];

              return (
                <div
                  key={transaction.id}
                  onClick={() => onTransactionClick(transaction.id)}
                  className="makhi-card cursor-pointer transition-all hover:shadow-md overflow-hidden"
                >
                  <div className="flex gap-3 p-4">
                    <div className="relative flex-shrink-0">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-20 h-20 object-cover rounded-2xl"
                      />
                      {/* Unread indicator - could be dynamic */}
                      {transaction.status === 'negotiating' && (
                        <div className="absolute -top-1 -right-1 w-5 h-5 bg-[var(--makhi-brown)] rounded-full flex items-center justify-center text-white text-xs">
                          2
                        </div>
                      )}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between mb-1">
                        <h3 className="text-[var(--makhi-text)] font-semibold truncate">{item.name}</h3>
                      </div>

                      <p className="text-sm text-[var(--makhi-muted)] mb-2">
                        {currentRole === 'lender' ? 'Chat with borrower' : item.ownerName}
                      </p>

                      {/* Last message preview */}
                      {lastMessage && (
                        <p className="text-sm text-[var(--makhi-muted)] truncate mb-2">
                          {lastMessage.senderId === 'user1' ? 'You: ' : ''}
                          {lastMessage.text}
                        </p>
                      )}

                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-xs text-[var(--makhi-muted)]">
                          <Clock className="w-3 h-3" />
                          <span>
                            {new Date(transaction.createdAt).toLocaleDateString([], {
                              month: 'short',
                              day: 'numeric',
                            })}
                          </span>
                          {hasHandoverEvidence && (
                            <div className="flex items-center gap-1 text-[var(--makhi-green)]">
                              <CheckCircle2 className="w-3 h-3" />
                            </div>
                          )}
                          {hasReturnEvidence && (
                            <div className="flex items-center gap-1 text-[var(--makhi-green)]">
                              <CheckCircle2 className="w-3 h-3" />
                            </div>
                          )}
                        </div>
                        
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusColor(transaction.status)}`}>
                          {getStatusText(transaction.status)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}