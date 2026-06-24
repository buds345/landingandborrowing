import React, { useState, useEffect, useRef } from 'react';
// Global offline/online mode detection
const getAppMode = () => (typeof window !== 'undefined' ? (localStorage.getItem('app_mode') as 'online' | 'offline') || 'online' : 'online');
import { apiFetch } from '../../api/client';
import { haversineDistanceKm } from '../../utils/distance';
import { enqueueMessage, flushQueue, queueLength } from '../../utils/offlineQueue';
import { HomeView } from './home-view';
import { ChatView } from './chat-view';
import { ItemDetailView } from './item-detail-view';
import { TransactionHistoryView } from './transaction-history-view';
import { ProfileView } from './profile-view';
import { EvidenceCaptureView } from './evidence-capture-view';
import { BottomNavigation } from './bottom-navigation';
import { VendorSearchView, Vendor } from './vendor-search-view';
import { VendorProfileView } from './vendor-profile-view';
import { AddItemView } from './add-item-view';
import { DemoNavigation } from './demo-navigation';
import { LenderDashboard } from './lender-dashboard';
import { BorrowerDashboard } from './borrower-dashboard';
import { LocationSetupPopup } from './ui/location-setup-popup';
import {
  User,
  UserRole,
  Item,
  Transaction,
  Message,
  Evidence,
  TransactionStatus,
  View,
  AppState,
} from '../App';

interface MainAppProps {
  user: User;
  accessToken: string;
  onUpdateProfile?: (updates: Partial<User>) => Promise<void>;
  onLogout: () => void;
}

export function MainApp({ user, accessToken, onUpdateProfile, onLogout }: MainAppProps) {
  const [appState, setAppState] = useState<AppState>({
    currentView: 'home',
    currentRole: 'borrower',
    selectedItemId: null,
    selectedTransactionId: null,
    selectedVendorId: null,
    evidenceCaptureType: null,
    isOffline: getAppMode() === 'offline',
  });

  // Listen for changes to app_mode in localStorage (e.g., from auth pages)
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'app_mode') {
        const newMode = (e.newValue as 'online' | 'offline') || 'online';
        setAppState(prev => ({ ...prev, isOffline: newMode === 'offline' }));
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Flush queued messages whenever the app comes back online
  useEffect(() => {
    const isNowOffline = appState.isOffline;
    const wasOffline = wasOfflineRef.current;
    wasOfflineRef.current = isNowOffline;

    if (wasOffline && !isNowOffline) {
      // Transitioned from offline → online: flush any queued messages
      flushQueue(async (chatId, payload) => {
        await apiFetch(`/api/chats/${chatId}/messages`, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }).then((count) => {
        setPendingMessageCount(queueLength());
        if (count > 0) {
          fetchAllData();
        }
      }).catch((err) => {
        console.warn(err);
        setPendingMessageCount(queueLength());
      });
    }
  }, [appState.isOffline]);

  const [isDemoMode] = useState(false);

  const [items, setItems] = useState<Item[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showLocationPopup, setShowLocationPopup] = useState(false);
  const [showDebugToken, setShowDebugToken] = useState(false);
  const [debugTokenValue, setDebugTokenValue] = useState('');
  const [hasDismissedLocationPopup, setHasDismissedLocationPopup] = useState(false);
  const [pendingMessageCount, setPendingMessageCount] = useState(() => queueLength());
  // Track previous offline state so we can detect online-→-online transitions
  const wasOfflineRef = useRef(getAppMode() === 'offline');

  useEffect(() => {
    fetchAllData();
  }, [appState.currentRole]);

  // when the user navigates to a chat, ensure the selected transaction is loaded
  useEffect(() => {
    if (
      appState.currentView === 'chat' &&
      appState.selectedTransactionId &&
      !transactions.some((t) => t.id === appState.selectedTransactionId)
    ) {
      // try fetching just that transaction; fall back to full refresh on failure
      apiFetch(`/api/transactions/${appState.selectedTransactionId}`)
        .then((data) => {
          if (data.transaction) {
            setTransactions((prev) => [...prev, data.transaction]);
          } else {
            fetchAllData();
          }
        })
        .catch(() => {
          fetchAllData();
        });
    }
  }, [appState.currentView, appState.selectedTransactionId, transactions]);

  /** Helper: load items+transactions from localStorage cache silently. */
  const loadFromCache = (role: string) => {
    // Try apiFetch cache keys first, then our own backup keys
    const itemsRaw =
      localStorage.getItem('cache:/api/items') ||
      localStorage.getItem('offline_items');
    const txRaw =
      localStorage.getItem(`cache:/api/transactions?role=${role}`) ||
      localStorage.getItem(`offline_transactions_${role}`) ||
      localStorage.getItem('offline_transactions');

    if (itemsRaw) {
      try {
        const parsed = JSON.parse(itemsRaw);
        setItems(parsed.items ?? parsed ?? []);
      } catch (e) {
        console.warn('[offline] Failed to parse cached items', e);
        setItems([]);
      }
    } else {
      setItems([]);
    }

    if (txRaw) {
      try {
        const parsed = JSON.parse(txRaw);
        setTransactions(parsed.transactions ?? parsed ?? []);
      } catch (e) {
        console.warn('[offline] Failed to parse cached transactions', e);
        setTransactions([]);
      }
    } else {
      setTransactions([]);
    }
  };

  const fetchAllData = async () => {
    setIsLoading(true);

    if (appState.isOffline) {
      // Serve from local-storage cache — no alerts, just silent fallback
      loadFromCache(appState.currentRole);
      setIsLoading(false);
      return;
    }

    try {
      // Fetch both roles in one shot so offline cache is pre-warmed for role switching
      const [itemsData, txBorrower, txLender] = await Promise.all([
        apiFetch('/api/items'),
        apiFetch('/api/transactions?role=borrower'),
        apiFetch('/api/transactions?role=lender'),
      ]);

      setItems(itemsData.items || []);

      // Persist items under multiple keys so offline lookup always finds something
      try {
        localStorage.setItem('offline_items', JSON.stringify(itemsData.items || []));
      } catch (e) { console.warn('Failed to cache items', e); }

      // Use the current-role transactions for the UI
      const currentTxData = appState.currentRole === 'lender' ? txLender : txBorrower;
      setTransactions(currentTxData.transactions || []);

      // Persist transactions under per-role keys
      try {
        localStorage.setItem('offline_transactions_borrower', JSON.stringify(txBorrower.transactions || []));
        localStorage.setItem('offline_transactions_lender', JSON.stringify(txLender.transactions || []));
        // Also write the legacy key for backward compat
        localStorage.setItem('offline_transactions', JSON.stringify(currentTxData.transactions || []));
      } catch (e) { console.warn('Failed to cache transactions', e); }

    } catch (err: any) {
      console.error('Failed to fetch data:', err);
      // Network error while supposed to be online — fall back to cache silently
      loadFromCache(appState.currentRole);
    } finally {
      setIsLoading(false);
    }
  };

  // Logic to show location popup for free users without location
  useEffect(() => {
    const isFree = user.subscriptionTier === 'free';
    const hasNoLocation = !user.location;
    const isBorrowerHome = appState.currentRole === 'borrower' && (appState.currentView === 'home' || appState.currentView === 'browse');

    if (isFree && hasNoLocation && isBorrowerHome && !hasDismissedLocationPopup) {
      // Small delay for better UX
      const timer = setTimeout(() => setShowLocationPopup(true), 1500);
      return () => clearTimeout(timer);
    } else {
      setShowLocationPopup(false);
    }
  }, [user.subscriptionTier, user.location, appState.currentRole, appState.currentView, hasDismissedLocationPopup]);

  const onStartChat = async (itemId: string) => {
    if (appState.isOffline) {
      window.alert('Cannot start chat while offline. Please switch to online mode.');
      return;
    }
    try {
      const data = await apiFetch('/api/transactions', {
        method: 'POST',
        body: JSON.stringify({ itemId })
      });
      if (data.transaction) {
        setTransactions(prev => [...prev, data.transaction]);
        navigateTo('chat', { selectedTransactionId: data.transaction.id });
        fetchAllData();
      }
    } catch (err) {
      console.error('Failed to start chat:', err);
    }
  };

  const onSendMessage = async (message: Message) => {
    const transactionId = appState.selectedTransactionId;
    if (!transactionId) return;

    if (appState.isOffline) {
      // Queue message for later delivery — show it locally immediately
      const payload = { ...message, chatId: transactionId };
      enqueueMessage(transactionId, payload as Record<string, unknown>);
      setPendingMessageCount(queueLength());
      // Optimistically append to local transaction so the user sees it
      const tempMsg: Message = {
        ...message,
        id: message.id || `offline_${Date.now()}`,
        timestamp: message.timestamp || new Date().toISOString(),
      };
      addMessage(transactionId, tempMsg);
      return;
    }

    try {
      await apiFetch(`/api/chats/${transactionId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ ...message, chatId: transactionId })
      });
      fetchAllData();
    } catch (err) {
      console.error('Failed to send message:', err);
    }
  };

  const onUpdateStatus = async (status: TransactionStatus) => {
    if (appState.isOffline) {
      window.alert('Cannot update status while offline. Please switch to online mode.');
      return;
    }
    const transactionId = appState.selectedTransactionId;
    if (!transactionId) return;
    try {
      await apiFetch(`/api/transactions/${transactionId}`, {
        method: 'PUT',
        body: JSON.stringify({ status })
      });
      fetchAllData();
    } catch (err) {
      console.error('Failed to update status:', err);
    }
  };

  const onSaveEvidence = async (evidence: Evidence) => {
    if (appState.isOffline) {
      window.alert('Cannot save evidence while offline. Please switch to online mode.');
      return;
    }
    const transactionId = appState.selectedTransactionId;
    if (!transactionId) return;
    try {
      await apiFetch(`/api/transactions/${transactionId}/evidence`, {
        method: 'POST',
        body: JSON.stringify(evidence)
      });
      fetchAllData();
    } catch (err) {
      console.error('Failed to save evidence:', err);
    }
  };

  const navigateTo = (view: View, options?: Partial<AppState>) => {
    setAppState((prev) => ({
      ...prev,
      currentView: view,
      ...options,
    }));
  };

  const updateTransaction = (transactionId: string, updates: Partial<Transaction>) => {
    setTransactions((prev) =>
      prev.map((tx) => (tx.id === transactionId ? { ...tx, ...updates } : tx))
    );
  };

  const addMessage = (transactionId: string, message: Message) => {
    setTransactions((prev) =>
      prev.map((tx) =>
        tx.id === transactionId
          ? { ...tx, messages: [...tx.messages, message] }
          : tx
      )
    );
  };

  const addEvidence = (transactionId: string, evidence: Evidence) => {
    setTransactions((prev) =>
      prev.map((tx) =>
        tx.id === transactionId
          ? { ...tx, evidence: [...tx.evidence, evidence] }
          : tx
      )
    );
  };

  const toggleRole = () => {
    setAppState((prev) => {
      const newRole = prev.currentRole === 'lender' ? 'borrower' : 'lender';
      return {
        ...prev,
        currentRole: newRole,
        currentView: 'home', // Reset to home when switching roles
      };
    });
  };

  const addItem = async (newItem: Partial<Item>) => {
    if (appState.isOffline) {
      window.alert('Cannot add items while offline. Please switch to online mode.');
      return;
    }
    try {
      await apiFetch('/api/items', {
        method: 'POST',
        body: JSON.stringify({
          ...newItem,
          ownerName: user.displayName, // Ensure ownerName is saved with the item
          location: user.location, // Associate item with lender's location for distance filtering
        })
      });
      await fetchAllData();
    } catch (err) {
      console.error('Failed to add item:', err);
      try {
        const msg = (err as Error).message || 'Failed to add item';
        // Surface server-side subscription limit errors to the user
        if (msg.toLowerCase().includes('limit')) {
          window.alert(msg);
        } else {
          window.alert('Failed to add item: ' + msg);
        }
      } catch (e) {
        // ignore
      }
    }
  };

  const updateItem = async (updated: Item) => {
    if (appState.isOffline) {
      window.alert('Cannot update items while offline. Please switch to online mode.');
      return;
    }
    try {
      console.debug('api call update item', updated.id);
      await apiFetch(`/api/items/${updated.id}`, {
        method: 'PUT',
        body: JSON.stringify(updated),
      });
      await fetchAllData();
    } catch (err) {
      console.error('Failed to update item:', err);
    }
  };

  const deleteItem = async (itemId: string) => {
    if (appState.isOffline) {
      window.alert('Cannot delete items while offline. Please switch to online mode.');
      return;
    }
    try {
      console.debug('api call delete item', itemId);
      await apiFetch(`/api/items/${itemId}`, {
        method: 'DELETE',
      });
      await fetchAllData();
    } catch (err) {
      console.error('Failed to delete item:', err);
    }
  };

  const handleSwitchChat = (chatId: 'tx1' | 'tx2') => {
    const transaction = transactions.find((tx) => tx.id === chatId);
    if (transaction) {
      setAppState((prev) => ({
        ...prev,
        currentView: 'chat',
        selectedTransactionId: chatId,
        selectedItemId: transaction.itemId,
      }));
    }
  };

  const renderView = () => {
    switch (appState.currentView) {
      case 'home':
        // Show dashboard based on current role
        if (appState.currentRole === 'lender') {
          return (
            <LenderDashboard
              user={user}
              items={items}
              transactions={transactions}
              onAddItem={() => navigateTo('add-item')}
              onViewItem={(itemId: string) => navigateTo('item-detail', { selectedItemId: itemId })}
              onViewTransaction={(transactionId: string) =>
                navigateTo('chat', { selectedTransactionId: transactionId })
              }
              onEditItem={(itemId: string) => {
                console.debug('navigating to edit', itemId);
                navigateTo('edit-item', { selectedItemId: itemId });
              }}
              onDeleteItem={async (itemId: string) => {
                console.debug('delete requested for', itemId);
                const confirmed = window.confirm('Are you sure you want to delete this item?');
                if (confirmed) {
                  await deleteItem(itemId);
                }
              }}
            />
          );
        } else {
          const tier = (user as any).subscriptionTier || 'free';
          const isFree = tier === 'free';
          const userLoc = (user as any).location as { lat: number; lng: number } | null | undefined;
          // Borrowers must NOT see their own items — they can't borrow from themselves
          const borrowableItems = items
            .filter((i) => {
              // Ensure users don't see their own items in borrower mode
              const myId = (user?.id || '').replace(/^user:/, '');
              const ownerId = (i.ownerId || '').replace(/^user:/, '');
              return myId !== ownerId;
            })
            .filter((i) => {
              if (!isFree) return true; // Premium: all items
              // Free: only items within 5 km of the user's saved location
              // If user has no location, they can't see proximity-restricted items
              if (!userLoc) return false; 
              
              // If item has no location, hide it from Free users (enforce proximity)
              if (i.location?.lat === undefined || i.location?.lng === undefined) return false;
              
              const distKm = haversineDistanceKm(userLoc.lat, userLoc.lng, i.location.lat, i.location.lng);
              return distKm <= 5;
            })
            .map((i) => {
              // Attach computed distance so item cards can display it
              if (userLoc && i.location?.lat && i.location?.lng) {
                const distKm = haversineDistanceKm(userLoc.lat, userLoc.lng, i.location.lat, i.location.lng);
                return { ...i, location: { ...i.location, distance: Math.round(distKm * 10) / 10 } };
              }
              return i;
            });
          return (
            <BorrowerDashboard
              user={user}
              items={borrowableItems}
              transactions={transactions}
              onBrowseItems={() => navigateTo('browse')}
              onSearchVendors={() => navigateTo('vendor-search')}
              onViewItem={(itemId: string) => navigateTo('item-detail', { selectedItemId: itemId })}
              onViewTransaction={(transactionId: string) =>
                navigateTo('chat', { selectedTransactionId: transactionId })
              }
            />
          );
        }
      case 'browse': {
        const tier = (user as any).subscriptionTier || 'free';
        const isFree = tier === 'free';
        const userLoc = (user as any).location as { lat: number; lng: number } | null | undefined;
        const browseItems = items
          .filter((i) => {
            const myId = (user?.id || '').replace(/^user:/, '');
            const ownerId = (i.ownerId || '').replace(/^user:/, '');
            return myId !== ownerId;
          })
          .filter((i) => {
            if (!isFree) return true; // Premium: all items
            if (!userLoc) return false;
            if (i.location?.lat === undefined || i.location?.lng === undefined) return false;
            
            const distKm = haversineDistanceKm(userLoc.lat, userLoc.lng, i.location.lat, i.location.lng);
            return distKm <= 5;
          })
          .map((i) => {
            // Attach computed distance so item cards can display it
            if (userLoc && i.location?.lat && i.location?.lng) {
              const distKm = haversineDistanceKm(userLoc.lat, userLoc.lng, i.location.lat, i.location.lng);
              return { ...i, location: { ...i.location, distance: Math.round(distKm * 10) / 10 } };
            }
            return i;
          });
        return (
          <HomeView
            items={browseItems}
            currentRole={appState.currentRole}
            subscriptionTier={(user as any).subscriptionTier === 'premium' ? 'premium' : 'free'}
            isOffline={appState.isOffline}
            onItemClick={(itemId: string) => navigateTo('item-detail', { selectedItemId: itemId })}
            onVendorSearchClick={() => navigateTo('vendor-search')}
            user={user}
          />
        );
      }
      case 'item-detail':
        return (
          <ItemDetailView
            item={items.find((i) => i.id === appState.selectedItemId)!}
            onBack={() => navigateTo('home')}
            onStartChat={onStartChat}
            currentUserId={user.id}
            currentRole={appState.currentRole}
            onDeleteItem={async (itemId) => {
              await deleteItem(itemId);
              navigateTo('home');
            }}
          />
        );
      case 'chat': {
        let selectedTransaction = transactions.find((t) => t.id === appState.selectedTransactionId);
        const chatItem = items.find((i) => i.id === selectedTransaction?.itemId);

        if (!selectedTransaction) {
          // the effect above will kick off a fetch when needed; just render a spinner
          return (
            <div className="flex flex-col items-center justify-center h-full bg-gray-50 gap-3">
              <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-gray-500 text-sm">Loading chat...</p>
              <button
                onClick={() => navigateTo('home')}
                className="text-blue-600 underline text-sm mt-2"
              >
                ← Go back
              </button>
            </div>
          );
        }

        return (
          <ChatView
            transaction={selectedTransaction}
            item={chatItem}
            currentRole={appState.currentRole}
            currentUser={user}
            isOffline={appState.isOffline}
            onBack={() => navigateTo('home')}
            onSendMessage={onSendMessage}
            onCaptureEvidence={(type: 'handover' | 'return') =>
              navigateTo('evidence-capture', { evidenceCaptureType: type })
            }
            onUpdateStatus={onUpdateStatus}
          />
        );
      }
      case 'evidence-capture':
        return (
          <EvidenceCaptureView
            type={appState.evidenceCaptureType!}
            onBack={() => navigateTo('chat')}
            onCapture={(evidence: any) => {
              const newStatus: TransactionStatus =
                evidence.type === 'handover' ? 'handed_over' : 'completed';
              onUpdateStatus(newStatus);

              // send a chat message with the evidence image
              const transactionId = appState.selectedTransactionId;
              if (transactionId) {
                const details = [];
                if (evidence.timestamp) {
                  details.push(`Time: ${new Date(evidence.timestamp).toLocaleString()}`);
                }
                if (evidence.location) {
                  details.push(`Location: ${evidence.location.address}`);
                }
                
                // NEW: Include Condition & Notes in the automated message text
                details.push(`Condition Verified: ${evidence.conditionChecked ? '✅ Yes' : '❌ No'}`);
                if (evidence.notes) {
                  details.push(`Notes: ${evidence.notes}`);
                }
                
                const caption = details.length ? `\n${details.join('\n')}` : '';

                const message: Message = {
                  id: `m${Date.now()}`,
                  senderId: user.id,
                  text:
                    (evidence.type === 'handover'
                      ? '📸 Handover evidence attached'
                      : '📸 Return evidence attached') + caption,
                  type: 'image',
                  imageUrl: evidence.imageUrl,
                  timestamp: new Date().toISOString(),
                  chatId: transactionId,
                } as any;
                onSendMessage(message);
                
                // NEW: Record evidence to backend
                onSaveEvidence(evidence);
              }

              navigateTo('chat');
            }}
          />
        );
      case 'history':
        return (
          <TransactionHistoryView
            transactions={transactions}
            items={items}
            currentRole={appState.currentRole}
            displayName={user.displayName}
            onTransactionClick={(transactionId: string) =>
              navigateTo('chat', { selectedTransactionId: transactionId })
            }
          />
        );
      case 'profile':
        return (
          <ProfileView
            currentRole={appState.currentRole}
            onToggleRole={toggleRole}
            user={user}
            onUpdateProfile={onUpdateProfile}
            onLogout={onLogout}
          />
        );
      case 'vendor-search':
        return (
          <VendorSearchView
            user={user}
            onBack={() => navigateTo('home')}
            onVendorSelect={(vendorId: string) =>
              navigateTo('vendor-profile', { selectedVendorId: vendorId })
            }
          />
        );
      case 'vendor-profile':
        const selectedVendor = appState.selectedVendorId;
        return (
          <VendorProfileView
            vendor={{
              id: selectedVendor || '',
              name:
                selectedVendor === 'vendor1'
                  ? 'Sarah Johnson'
                  : selectedVendor === 'vendor2'
                  ? 'Mike Wilson'
                  : 'Community Garden NGO',
              email:
                selectedVendor === 'vendor1'
                  ? 'sarah.j@email.com'
                  : selectedVendor === 'vendor2'
                  ? 'mike.w@email.com'
                  : 'info@communitygarden.org',
              location: 'Johannesburg, Sandton',
              rating: 4.8,
              totalTransactions: 45,
              itemsAvailable: items.filter((i) => i.ownerId === selectedVendor)
                .length,
              description: 'Trusted local vendor',
              categories: ['Events', 'Photography'],
            }}
            items={items}
            onBack={() => navigateTo('vendor-search')}
            onItemClick={(itemId) =>
              navigateTo('item-detail', { selectedItemId: itemId })
            }
            onStartDirectChat={(vendorId) => {
              const newTransaction: Transaction = {
                id: `tx${Date.now()}`,
                itemId: '',
                lenderId: vendorId,
                borrowerId: user.id,
                status: 'negotiating',
                messages: [
                  {
                    id: 'm1',
                    senderId: user.id,
                    text: 'Hi! I saw your profile and wanted to connect.',
                    timestamp: new Date().toISOString(),
                    type: 'text',
                  },
                ],
                evidence: [],
                createdAt: new Date().toISOString(),
              };
              setTransactions((prev) => [...prev, newTransaction]);
              navigateTo('chat', {
                selectedTransactionId: newTransaction.id,
                selectedItemId:
                  items.find((i) => i.ownerId === vendorId)?.id || null,
              });
            }}
          />
        );
      case 'add-item':
        return (
          <AddItemView
            user={user}
            itemsCount={items.filter(i => (i.ownerId || '').replace(/^user:/, '') === (user.id || '').replace(/^user:/, '')).length}
            onBack={() => navigateTo('home')}
            onSave={async (newItem) => {
              await addItem(newItem);
              navigateTo('home');
            }}
          />
        );
      case 'edit-item': {
        const editingItem = items.find((i) => i.id === appState.selectedItemId);
        if (!editingItem) {
          return <div className="p-6">Item not found.</div>;
        }
        return (
          <AddItemView
            user={user}
            itemsCount={items.filter(i => (i.ownerId || '').replace(/^user:/, '') === (user.id || '').replace(/^user:/, '')).length}
            existingItem={editingItem}
            onBack={() => navigateTo('home')}
            onSave={async (updated) => {
              await updateItem(updated as Item);
              navigateTo('home');
            }}
          />
        );
      }
      default:
        return null;
    }
  };

  return (
    <div className="h-screen h-[100dvh] flex flex-col bg-gray-50 max-w-md mx-auto">
      {appState.isOffline && (
        <div className="bg-amber-500 text-white px-4 py-2 text-center text-sm flex items-center justify-center gap-2">
          <span>📶</span>
          <span>Offline Mode — browsing cached data</span>
          {pendingMessageCount > 0 && (
            <span className="bg-white text-amber-600 font-bold rounded-full px-2 py-0.5 text-xs ml-1">
              {pendingMessageCount} msg{pendingMessageCount !== 1 ? 's' : ''} queued
            </span>
          )}
        </div>
      )}
      {!appState.isOffline && pendingMessageCount > 0 && (
        <div className="bg-green-500 text-white px-4 py-2 text-center text-sm animate-pulse">
          ✅ Back online — sending {pendingMessageCount} queued message{pendingMessageCount !== 1 ? 's' : ''}…
        </div>
      )}
      <div className="flex-1 overflow-hidden">{renderView()}</div>
      {appState.currentView !== 'item-detail' &&
        appState.currentView !== 'evidence-capture' &&
        appState.currentView !== 'vendor-search' &&
        appState.currentView !== 'vendor-profile' &&
        appState.currentView !== 'add-item' &&
        appState.currentView !== 'edit-item' && (
          <BottomNavigation
            currentView={appState.currentView}
            currentRole={appState.currentRole}
            onNavigate={navigateTo}
          />
        )}

      {isDemoMode &&
        appState.currentView === 'chat' &&
        appState.selectedTransactionId && (
          <DemoNavigation
            currentChatId={appState.selectedTransactionId}
            onSwitchChat={handleSwitchChat}
          />
        )}

      {showLocationPopup && (
        <LocationSetupPopup
          onClose={() => {
            setShowLocationPopup(false);
            setHasDismissedLocationPopup(true);
          }}
          onGoToProfile={() => {
            setShowLocationPopup(false);
            navigateTo('profile');
          }}
        />
      )}
    </div>
  );
}
