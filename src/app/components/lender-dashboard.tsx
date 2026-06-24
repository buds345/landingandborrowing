import React from 'react';
import { Plus, Package, TrendingUp, MessageSquare, Clock, CheckCircle, DollarSign, Eye, Edit, Trash } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { Item, Transaction, User } from '../App';
import { MakhiAppHeader } from './brand/makhi-ui';

interface LenderDashboardProps {
  user: User;
  items: Item[];
  transactions: Transaction[];
  onAddItem: () => void;
  onViewItem: (itemId: string) => void;
  onViewTransaction: (transactionId: string) => void;
  onEditItem: (itemId: string) => void;
  onDeleteItem: (itemId: string) => void;
}

export function LenderDashboard({
  user,
  items,
  transactions,
  onAddItem,
  onViewItem,
  onViewTransaction,
  onEditItem,
  onDeleteItem,
}: LenderDashboardProps) {
  // Filter items owned by this user
  const normalizeId = (id?: string) => (id || '').toString().replace(/^user:/, '');
  const myItems = items.filter((item) => normalizeId(user?.id) === normalizeId(item.ownerId));
  const activeItems = myItems.filter((item) => item.available);
  const rentedOutItems = myItems.filter((item) => !item.available);

  // Filter transactions where user is the lender
  const myTransactions = transactions.filter((tx) => normalizeId(tx.lenderId) === normalizeId(user?.id));
  const activeRentals = myTransactions.filter(
    (tx) => tx.status === 'active' || tx.status === 'handed_over'
  );
  const pendingRequests = myTransactions.filter((tx) => tx.status === 'negotiating');
  const completedRentals = myTransactions.filter((tx) => tx.status === 'completed');

  // Calculate real earnings
  const totalEarnings = completedRentals.reduce((total, tx) => {
    const item = items.find((i) => i.id === tx.itemId);
    return total + (item?.price || 0);
  }, 0);

  return (
    <div className="flex flex-col h-full makhi-screen">
      <MakhiAppHeader displayName={user.displayName} />

      <div className="makhi-cream-panel px-6 py-4 border-b border-[var(--makhi-border)]">
        <div>
          <h2 className="text-xl font-bold text-[var(--makhi-brown-dark)]">Lender dashboard</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="rounded-full bg-white border border-[var(--makhi-border)] px-3 py-1 text-xs font-semibold text-[var(--makhi-brown)]">
              items ({myItems.length})
            </span>
            <span className="rounded-full bg-white border border-[var(--makhi-border)] px-3 py-1 text-xs font-semibold text-[var(--makhi-brown)]">
              active rentals ({activeRentals.length})
            </span>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-6 pb-24 space-y-6 bg-white">
        <Card className="makhi-card p-5">
          <h2 className="text-lg font-bold text-[var(--makhi-brown-dark)] mb-2">List a new item</h2>
          <p className="text-sm text-[var(--makhi-muted)] mb-4">
            Share your tools, equipment, or services with the community.
          </p>
          <button type="button" onClick={onAddItem} className="makhi-btn-green px-4 py-3 inline-flex items-center">
            <Plus className="w-4 h-4 mr-2" />
            add item
          </button>
        </Card>

        <Card className="makhi-card p-4">
          <h3 className="font-bold text-[var(--makhi-brown-dark)] mb-3">Rental summary</h3>
          <div className="grid grid-cols-3 gap-3 text-sm">
            <div>
              <p className="text-[var(--makhi-muted)]">days active</p>
              <p className="font-bold">({activeRentals.length})</p>
            </div>
            <div>
              <p className="text-[var(--makhi-muted)]">completed</p>
              <p className="font-bold">({completedRentals.length})</p>
            </div>
            <div>
              <p className="text-[var(--makhi-muted)]">earnings</p>
              <p className="font-bold">R{totalEarnings.toLocaleString()}</p>
            </div>
          </div>
        </Card>

        {/* Pending Requests */}
        {pendingRequests.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-bold text-gray-800 flex items-center">
                <MessageSquare className="w-5 h-5 mr-2 text-blue-600" />
                Pending Requests ({pendingRequests.length})
              </h2>
            </div>
            <div className="space-y-3">
              {pendingRequests.map((tx) => {
                const item = items.find((i) => i.id === tx.itemId);
                return (
                  <Card
                    key={tx.id}
                    className="p-4 cursor-pointer hover:shadow-md transition-shadow"
                    onClick={() => onViewTransaction(tx.id)}
                  >
                    <div className="flex items-start gap-3">
                      {item && (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-16 h-16 rounded-lg object-cover"
                        />
                      )}
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-gray-800 truncate">
                          {item?.name || 'Direct Message'}
                        </h3>
                        <p className="text-sm text-gray-600 mt-1">
                          {(tx.messages?.length ?? 0)} message{(tx.messages?.length ?? 0) !== 1 ? 's' : ''}
                        </p>
                        <div className="flex items-center gap-2 mt-2">
                          <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">
                            <Clock className="w-3 h-3 mr-1" />
                            Awaiting Response
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        {/* Active Rentals */}
        {activeRentals.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-bold text-gray-800 flex items-center">
                <TrendingUp className="w-5 h-5 mr-2 text-green-600" />
                Active Rentals ({activeRentals.length})
              </h2>
            </div>
            <div className="space-y-3">
              {activeRentals.map((tx) => {
                const item = items.find((i) => i.id === tx.itemId);
                return (
                  <Card
                    key={tx.id}
                    className="p-4 cursor-pointer hover:shadow-md transition-shadow"
                    onClick={() => onViewTransaction(tx.id)}
                  >
                    <div className="flex items-start gap-3">
                      {item && (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-16 h-16 rounded-lg object-cover"
                        />
                      )}
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-gray-800 truncate">{item?.name}</h3>
                        <p className="text-sm text-gray-600 mt-1">
                          Rented to: Anonymous User
                        </p>
                        <div className="flex items-center gap-2 mt-2">
                          <Badge variant="secondary" className="bg-green-100 text-green-800">
                            <CheckCircle className="w-3 h-3 mr-1" />
                            {tx.status === 'active' ? 'In Use' : 'Handed Over'}
                          </Badge>
                          {item?.price && (
                            <Badge variant="outline" className="text-xs">
                              R{item.price}/day
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        {/* My Items */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-gray-800 flex items-center">
              <Package className="w-5 h-5 mr-2 text-blue-600" />
              My Items ({myItems.length})
            </h2>
          </div>

          {myItems.length === 0 ? (
            <Card className="p-8 text-center">
              <Package className="w-12 h-12 mx-auto text-gray-400 mb-3" />
              <h3 className="font-semibold text-gray-800 mb-2">No Items Listed Yet</h3>
              <p className="text-sm text-gray-600 mb-4">
                Start by adding items you'd like to lend to the community
              </p>
              <Button onClick={onAddItem} className="bg-blue-600 hover:bg-blue-700">
                <Plus className="w-4 h-4 mr-2" />
                Add Your First Item
              </Button>
            </Card>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {myItems.map((item) => (
                <Card
                  key={item.id}
                  className="overflow-hidden cursor-pointer hover:shadow-md transition-shadow"
                  onClick={() => onViewItem(item.id)}
                >
                  <div className="relative">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-full h-32 object-cover"
                    />
                    {!item.available && (
                      <div className="absolute top-2 right-2 bg-red-500 text-white text-xs px-2 py-1 rounded-full">
                        Rented Out
                      </div>
                    )}
                    {item.available && (
                      <div className="absolute top-2 right-2 bg-green-500 text-white text-xs px-2 py-1 rounded-full">
                        Available
                      </div>
                    )}
                  </div>
                  <div className="p-3">
                    <h3 className="font-semibold text-sm text-gray-800 truncate">
                      {item.name}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2 mt-3">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 flex-1 text-xs"
                        onClick={(e) => {
                          e.stopPropagation();
                          onViewItem(item.id);
                        }}
                      >
                        <Eye className="w-3 h-3 mr-1" />
                        View
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 flex-1 text-xs"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditItem(item.id);
                        }}
                      >
                        <Edit className="w-3 h-3 mr-1" />
                        Edit
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        className="h-8 flex-1 text-xs"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteItem(item.id);
                        }}
                      >
                        <Trash className="w-3 h-3 mr-1" />
                        Delete
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Earnings Summary */}
        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-gray-800 flex items-center">
              <DollarSign className="w-5 h-5 mr-2 text-green-600" />
              Earnings Summary
            </h2>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Total Earnings</span>
              <span className="font-bold text-green-600">R{totalEarnings.toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Completed Rentals</span>
              <span className="font-semibold text-gray-800">{completedRentals.length}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Average Rating</span>
              <span className="font-semibold text-gray-800">
                {user.rating ? `${user.rating.toFixed(1)} ⭐` : 'No ratings yet'}
              </span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
