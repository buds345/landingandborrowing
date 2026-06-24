import React from 'react';
import { Search, ShoppingBag, Clock, CheckCircle, MapPin, Star, MessageSquare, Package } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { Item, Transaction, User } from '../App';
import { MakhiAppHeader } from './brand/makhi-ui';

interface BorrowerDashboardProps {
  user: User;
  items: Item[];
  transactions: Transaction[];
  onBrowseItems: () => void;
  onSearchVendors: () => void;
  onViewItem: (itemId: string) => void;
  onViewTransaction: (transactionId: string) => void;
}

export function BorrowerDashboard({
  user,
  items,
  transactions,
  onBrowseItems,
  onSearchVendors,
  onViewItem,
  onViewTransaction,
}: BorrowerDashboardProps) {
  // Filter transactions where user is the borrower
  const myTransactions = transactions.filter((tx) => tx.borrowerId === user.id);
  const activeRentals = myTransactions.filter(
    (tx) => tx.status === 'active' || tx.status === 'handed_over'
  );
  const pendingRequests = myTransactions.filter((tx) => tx.status === 'negotiating');
  const completedRentals = myTransactions.filter((tx) => tx.status === 'completed');

  // Get available items from other users – show them all, not just the first few
  const availableItems = items.filter((item) => item.available);

  return (
    <div className="flex flex-col h-full makhi-screen">
      <MakhiAppHeader displayName={user.displayName} />

      <div className="makhi-cream-panel px-6 py-4 border-b border-[var(--makhi-border)]">
        <h2 className="text-xl font-bold text-[var(--makhi-brown-dark)]">Borrower dashboard</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <span className="rounded-full bg-white border border-[var(--makhi-border)] px-3 py-1 text-xs font-semibold text-[var(--makhi-brown)]">
            items
          </span>
          <span className="rounded-full bg-white border border-[var(--makhi-border)] px-3 py-1 text-xs font-semibold text-[var(--makhi-brown)]">
            active rentals ({activeRentals.length})
          </span>
          <span className="rounded-full bg-white border border-[var(--makhi-border)] px-3 py-1 text-xs font-semibold text-[var(--makhi-brown)]">
            pending ({pendingRequests.length})
          </span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-6 pb-24 space-y-6 bg-white">
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            className="makhi-btn-browse p-5 text-left min-h-[110px]"
            onClick={onBrowseItems}
          >
            <Search className="w-7 h-7 mb-2 text-[var(--makhi-brown-dark)]" />
            <h3 className="font-bold text-sm">browse items</h3>
          </button>

          <button
            type="button"
            className="makhi-btn-lenders p-5 text-left min-h-[110px]"
            onClick={onSearchVendors}
          >
            <ShoppingBag className="w-7 h-7 mb-2 text-[var(--makhi-brown-dark)]" />
            <h3 className="font-bold text-sm">find lenders</h3>
          </button>
        </div>

        <Card className="makhi-card p-4">
          <h3 className="font-bold text-[var(--makhi-brown-dark)] mb-3">Rental summary</h3>
          <div className="grid grid-cols-3 gap-3 text-sm">
            <div>
              <p className="text-[var(--makhi-muted)]">days active</p>
              <p className="font-bold text-[var(--makhi-text)]">({activeRentals.length})</p>
            </div>
            <div>
              <p className="text-[var(--makhi-muted)]">completed</p>
              <p className="font-bold text-[var(--makhi-text)]">({completedRentals.length})</p>
            </div>
            <div>
              <p className="text-[var(--makhi-muted)]">returned</p>
              <p className="font-bold text-[var(--makhi-text)]">({completedRentals.length})</p>
            </div>
          </div>
        </Card>

        {/* Active Rentals */}
        {activeRentals.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-bold text-gray-800 flex items-center">
                <Package className="w-5 h-5 mr-2 text-green-600" />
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
                          From: {item?.ownerName || 'Anonymous Lender'}
                        </p>
                        <div className="flex items-center gap-2 mt-2">
                          <Badge variant="secondary" className="bg-green-100 text-green-800">
                            <CheckCircle className="w-3 h-3 mr-1" />
                            {tx.status === 'active' ? 'In Use' : 'Picked Up'}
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

        {/* Pending Requests */}
        {pendingRequests.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-bold text-[var(--makhi-brown-dark)] flex items-center">
                <MessageSquare className="w-5 h-5 mr-2 text-[var(--makhi-green)]" />
                Pending requests ({pendingRequests.length})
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
                            Negotiating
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

        {/* Empty State for Active Rentals */}
        {activeRentals.length === 0 && pendingRequests.length === 0 && (
          <Card className="p-8 text-center">
            <Package className="w-12 h-12 mx-auto text-gray-400 mb-3" />
            <h3 className="font-semibold text-gray-800 mb-2">No Active Rentals</h3>
            <p className="text-sm text-gray-600 mb-4">
              Browse available items to start your first rental
            </p>
            <Button onClick={onBrowseItems} className="bg-blue-600 hover:bg-blue-700">
              <Search className="w-4 h-4 mr-2" />
              Browse Items
            </Button>
          </Card>
        )}

        {/* Nearby Items */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-[var(--makhi-brown-dark)] flex items-center">
              <MapPin className="w-5 h-5 mr-2 text-[var(--makhi-green)]" />
              Available items
            </h2>
            <button type="button" onClick={onBrowseItems} className="text-sm makhi-link">
              view all
            </button>
          </div>

          {availableItems.length === 0 ? (
            <Card className="p-6 text-center">
              <p className="text-sm text-gray-600">No items available</p>
            </Card>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {availableItems.map((item) => (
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
                    {item.location?.distance && (
                      <div className="absolute top-2 left-2 bg-black/70 text-white text-xs px-2 py-1 rounded-full flex items-center">
                        <MapPin className="w-3 h-3 mr-1" />
                        {item.location.distance}km
                      </div>
                    )}
                  </div>
                  <div className="p-3">
                    <h3 className="font-semibold text-sm text-gray-800 truncate mb-1">
                      {item.name}
                    </h3>
                    <div className="flex items-center justify-between">
                      {item.price && (
                        <p className="text-sm font-bold text-blue-600">R{item.price}/day</p>
                      )}
                      {item.rating && (
                        <div className="flex items-center text-xs text-gray-600">
                          <Star className="w-3 h-3 text-yellow-500 mr-1 fill-yellow-500" />
                          {item.rating.toFixed(1)}
                        </div>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Recent Activity */}
        {completedRentals.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-bold text-gray-800 flex items-center">
                <CheckCircle className="w-5 h-5 mr-2 text-gray-600" />
                Recent Activity
              </h2>
            </div>
            <Card className="p-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Completed Rentals</span>
                  <span className="font-semibold text-gray-800">{completedRentals.length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Your Rating</span>
                  <span className="font-semibold text-gray-800">
                    {user.rating ? `${user.rating.toFixed(1)} ⭐` : 'No ratings yet'}
                  </span>
                </div>
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
