import React, { useState, useRef, useEffect } from 'react';
import { ArrowLeft, Send, Camera, CheckCircle2, Package, Image, Paperclip, Phone, Video, MoreVertical, Smile, MapPin, Clock, Shield, CreditCard, Sparkles, WifiOff } from 'lucide-react';
import { Transaction, Item, Message, UserRole, User } from '../App';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { PaymentPopup } from './ui/payment-popup';

interface ChatViewProps {
  transaction: Transaction;
  item?: Item;
  currentRole: UserRole;
  currentUser: User;
  isOffline?: boolean;
  onBack: () => void;
  onSendMessage: (message: Message) => void;
  onCaptureEvidence: (type: 'handover' | 'return') => void;
  onUpdateStatus: (status: Transaction['status']) => void;
}

import { apiFetch } from '../../api/client';

export function ChatView({
  transaction,
  item,
  currentRole,
  currentUser,
  isOffline = false,
  onBack,
  onSendMessage,
  onCaptureEvidence,
  onUpdateStatus,
}: ChatViewProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageText, setMessageText] = useState('');
  const [showQuickActions, setShowQuickActions] = useState(true);
  const [showPaymentPopup, setShowPaymentPopup] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // Use the actual logged in user ID
  const currentUserId = currentUser.id;

  useEffect(() => {
    if (!isOffline) {
      fetchMessages();
      const interval = setInterval(fetchMessages, 3000);
      return () => clearInterval(interval);
    }
  }, [transaction.id, isOffline]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchMessages = async () => {
    try {
      const data = await apiFetch(`/api/chats/${transaction.id}/messages`);
      if (data.messages) {
        // Handle date conversion if needed, but for now just set
        setMessages(data.messages);
      }
    } catch (err) {
      console.error('Failed to fetch messages:', err);
    }
  };

  const handleSendMessage = () => {
    if (!messageText.trim()) return;
    
    onSendMessage({
      text: messageText,
      type: 'text',
      chatId: transaction.id
    } as any);
    
    setMessageText('');
    if (!isOffline) {
      setTimeout(fetchMessages, 500); // Immediate refresh only when online
    }
  };

  const sendQuickReply = (text: string) => {
    onSendMessage({
      text: text,
      type: 'text',
      chatId: transaction.id
    } as any);
    setTimeout(fetchMessages, 500);
  };

  const getStatusColor = (status: Transaction['status']) => {
    switch (status) {
      case 'negotiating':
        return 'bg-amber-500 text-white';
      case 'agreed':
        return 'bg-[var(--makhi-brown)] text-white';
      case 'handed_over':
      case 'active':
        return 'bg-[var(--makhi-green)] text-white';
      case 'returned':
        return 'bg-orange-500 text-white';
      case 'completed':
        return 'bg-[var(--makhi-muted)] text-white';
      case 'disputed':
        return 'bg-red-500 text-white';
      default:
        return 'bg-[var(--makhi-muted)] text-white';
    }
  };

  const getStatusText = (status: Transaction['status']) => {
    switch (status) {
      case 'negotiating':
        return '💬 Negotiating';
      case 'agreed':
        return '✅ Terms Agreed';
      case 'handed_over':
        return '🤝 Handed Over';
      case 'active':
        return '⚡ Active Rental';
      case 'returned':
        return '🔄 Returned';
      case 'completed':
        return '✨ Completed';
      case 'disputed':
        return '⚠️ Disputed';
      default:
        return status;
    }
  };

  // Handover is a lender action — they physically give the item
  const showHandoverButton =
    currentRole === 'lender' &&
    (transaction.status === 'agreed' || transaction.status === 'negotiating');
  // Return should be captured only by the borrower
  const showReturnButton =
    currentRole === 'borrower' &&
    (transaction.status === 'handed_over' || transaction.status === 'active');

  const quickReplies = [
    'Thanks! That works for me 👍',
    'When can we meet?',
    'What time is convenient?',
    'Is the item still available?',
    'Can I see more photos?',
    'How much is the rental fee?',
  ];

  // Determine who the partner is: the OTHER side of this transaction
  // Compare IDs case-insensitively to avoid whitespace/casing mismatches
  const currentUserIdNorm = String(currentUserId).trim().toLowerCase();
  const lenderIdNorm = String(transaction.lenderId || '').trim().toLowerCase();
  const isCurrentUserLender = currentUserIdNorm === lenderIdNorm;

  // For borrowers: item.ownerName is ALWAYS the lender's name (reliable)
  // For lenders: use transaction.borrowerName (enriched by server)
  const getInitialName = () => {
    if (!isCurrentUserLender) {
      // I'm the borrower – partner is the lender = item owner
      return transaction.lenderName || item?.ownerName || '';
    } else {
      // I'm the lender – partner is the borrower
      return transaction.borrowerName || '';
    }
  };

  const [partnerName, setPartnerName] = useState<string>(getInitialName());

  // Re-sync if transaction prop updates (e.g. after fetchAllData in parent)
  useEffect(() => {
    const name = getInitialName();
    if (name) setPartnerName(name);
  }, [transaction.lenderName, transaction.borrowerName, item?.ownerName, isCurrentUserLender]);

  // Fetch enriched transaction from server to get borrowerName/lenderName
  useEffect(() => {
    apiFetch(`/api/transactions/${transaction.id}`)
      .then((data) => {
        const tx = data.transaction;
        if (!tx) return;
        const enrichedName = isCurrentUserLender
          ? (tx.borrowerName || '')
          : (tx.lenderName || item?.ownerName || '');
        if (enrichedName) setPartnerName(enrichedName);
      })
      .catch((err) => {
        console.warn('[ChatView] Failed to fetch enriched transaction:', err);
      });
  }, [transaction.id, isCurrentUserLender]);

  // Last fallback: look at messages from the partner and fetch their profile
  useEffect(() => {
    if (partnerName || messages.length === 0) return;
    const otherMsg = messages.find(
      (m) => String(m.senderId).trim().toLowerCase() !== currentUserIdNorm
    );
    if (otherMsg?.senderId) {
      apiFetch(`/api/users/${otherMsg.senderId}`)
        .then((data) => {
          const name = data.user?.displayName || data.user?.email || '';
          if (name) setPartnerName(name);
        })
        .catch(() => {});
    }
  }, [messages, partnerName, currentUserIdNorm]);

  const displayPartnerName = partnerName || 'Chat Partner';

  const currentUserInitial =
    currentUser.displayName?.charAt(0).toUpperCase() || 'Me';
  const partnerInitial = displayPartnerName
    ? displayPartnerName.charAt(0).toUpperCase()
    : '?';

  return (
    <div className="flex flex-col h-full makhi-screen">
      {/* Header */}
      <div className="makhi-cream-panel border-b border-[var(--makhi-border)] shadow-sm">
        <div className="p-4">
          <div className="flex items-center gap-3 mb-3">
            <button
              onClick={onBack}
              className="rounded-full p-3 transition-all active:scale-95 bg-white border border-[var(--makhi-border)] text-[var(--makhi-brown)] hover:bg-[var(--makhi-cream-dark)]"
              aria-label="Back to conversations"
            >
              <ArrowLeft className="w-6 h-6" strokeWidth={2.5} />
            </button>

            {/* Item Info */}
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-white border border-[var(--makhi-border)] overflow-hidden flex-shrink-0">
                <img src={item?.image} alt={item?.name} className="w-full h-full object-cover" />
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="text-[var(--makhi-brown-dark)] font-bold truncate">{item?.name || 'Item'}</h2>
                <p className="text-sm text-[var(--makhi-muted)] truncate">
                  {displayPartnerName}
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowPaymentPopup(true)}
                className="bg-white hover:bg-[var(--makhi-cream-dark)] p-2 rounded-xl border border-[var(--makhi-border)] transition-all active:scale-95 flex items-center gap-2"
              >
                <CreditCard className="w-4 h-4 text-[var(--makhi-brown)]" />
                <span className="text-xs font-semibold text-[var(--makhi-brown-dark)]">Payments</span>
              </button>
              <Badge variant="outline" className="text-[var(--makhi-brown)] border-[var(--makhi-border)] bg-white font-normal hidden sm:flex">
                Secure Chat
              </Badge>
            </div>
          </div>

          {/* Status Badge */}
          <div className="flex items-center gap-2">
            <div className={`${getStatusColor(transaction.status)} px-4 py-2 rounded-full text-sm shadow-sm flex items-center gap-2`}>
              <span className="w-2 h-2 bg-white rounded-full animate-pulse"></span>
              {getStatusText(transaction.status)}
            </div>
          </div>
        </div>

        {/* Transaction Info Card */}
        {transaction.agreedTerms && (
          <div className="mx-4 mb-4 makhi-card p-4">
            <div className="flex items-start gap-3">
              <div className="bg-[var(--makhi-cream)] rounded-xl p-2">
                <CheckCircle2 className="w-5 h-5 text-[var(--makhi-brown)]" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-[var(--makhi-brown-dark)] mb-1">Agreed Terms</p>
                <p className="text-sm text-[var(--makhi-muted)] leading-relaxed">{transaction.agreedTerms}</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Transaction Start Indicator */}
        <div className="flex justify-center">
          <div className="bg-white/80 backdrop-blur-sm rounded-full px-4 py-2 text-sm text-gray-600 shadow-md">
            {new Date(transaction.createdAt).toLocaleDateString('en-US', { 
              month: 'long', 
              day: 'numeric',
              year: 'numeric'
            })}
          </div>
        </div>

        {messages.map((message, index) => {
          const msgSenderStr = String(message.senderId).trim().toLowerCase();

          // Use transaction IDs as the primary source of truth for sender identification.
          // This is more reliable than currentUser.id alone, which may differ between
          // re-renders when the transaction prop is refreshed by fetchAllData in the parent.
          const myIdFromTx = isCurrentUserLender
            ? lenderIdNorm
            : String(transaction.borrowerId || '').trim().toLowerCase();

          // Fallback to currentUser.id if the transaction-based ID is empty
          const isCurrentUser =
            msgSenderStr === myIdFromTx ||
            (myIdFromTx.length === 0 && msgSenderStr === String(currentUserId).trim().toLowerCase());

          const showAvatar =
            index === 0 || String(messages[index - 1].senderId).trim().toLowerCase() !== msgSenderStr;
          const timestamp = new Date(message.timestamp);

          return (
            <div
              key={message.id}
              className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'} items-end gap-2`}
            >
              {/* left-side spacer/avatar */}
              {!isCurrentUser ? (
                showAvatar ? (
                  <div className="w-8 h-8 rounded-full bg-[var(--makhi-muted)] flex items-center justify-center text-white text-sm shadow-md flex-shrink-0">
                    {partnerInitial}
                  </div>
                ) : (
                  <div className="w-8" />
                )
              ) : (
                <div className="w-8" />
              )}

              <div className="max-w-[75%]">
                <div
                  className={`rounded-3xl px-5 py-3 shadow-md ${
                    isCurrentUser
                      ? 'bg-[var(--makhi-brown)] text-white'
                      : 'bg-white text-[var(--makhi-text)] border border-[var(--makhi-border)]'
                  }`}
                >
                  {message.imageUrl ? (
                    <img
                      src={message.imageUrl}
                      alt="evidence"
                      className="max-w-full rounded-lg mb-2"
                    />
                  ) : null}
                  <p className="break-words leading-relaxed">{message.text}</p>
                </div>
                <div
                  className={`flex items-center gap-1 mt-1 px-2 ${
                    isCurrentUser ? 'justify-end' : 'justify-start'
                  }`}
                >
                  {/* Show 'queued' badge for offline messages */}
                  {isCurrentUser && String(message.id).startsWith('offline_') && (
                    <span className="text-[10px] text-amber-500 font-semibold mr-1 flex items-center gap-0.5">
                      <WifiOff className="w-2.5 h-2.5" /> queued
                    </span>
                  )}
                  <Clock
                    className={`w-3 h-3 ${
                      isCurrentUser ? 'text-[var(--makhi-brown-light)]' : 'text-gray-400'
                    }`}
                  />
                  <p
                    className={`text-xs ${
                      isCurrentUser ? 'text-[var(--makhi-brown)]' : 'text-gray-500'
                    }`}
                  >
                    {timestamp.toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
              </div>

              {/* right-side spacer/avatar */}
              {isCurrentUser ? (
                showAvatar ? (
                  <div className="w-8 h-8 rounded-full bg-[var(--makhi-brown)] flex items-center justify-center text-white text-sm shadow-md flex-shrink-0">
                    <span className="text-xs">{currentUserInitial}</span>
                  </div>
                ) : (
                  <div className="w-8" />
                )
              ) : (
                <div className="w-8" />
              )}
            </div>
          );
        })}

        {/* Evidence Messages */}
        {(transaction.evidence ?? []).map((evidence) => (
          <div key={evidence.id} className="flex justify-center">
            <div className="bg-white rounded-3xl shadow-lg p-5 max-w-[90%] border-2 border-green-200">
              <div className="flex items-center gap-3 mb-4">
                <div className="bg-gradient-to-br from-green-400 to-emerald-500 rounded-2xl p-3">
                  <CheckCircle2 className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-green-900">
                    {evidence.type === 'handover'
                      ? '✅ Item Handed Over'
                      : '🔄 Item Returned'}
                  </p>
                  <p className="text-sm text-green-600">Transaction verified</p>
                </div>
              </div>
              
              <img
                src={evidence.imageUrl}
                alt={evidence.type}
                className="w-full rounded-2xl mb-4 shadow-md"
              />
              
              <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-1.5 px-2 py-0.5 bg-green-200/50 rounded-full">
                    <Sparkles className="w-3 h-3 text-green-700" />
                    <span className="text-[10px] font-bold text-green-800 uppercase tracking-wider">Automatic Metadata</span>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                  <p className="text-sm text-green-800 leading-relaxed font-medium">
                    {evidence.location.address}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-green-600 flex-shrink-0" />
                  <p className="text-sm text-green-800 font-medium">
                    {new Date(evidence.timestamp).toLocaleString([], {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
                <div className="flex items-center gap-2 pt-1 border-t border-green-200/50">
                  <Shield className="w-4 h-4 text-green-600 flex-shrink-0" />
                  <p className="text-xs text-green-700 font-bold italic">
                    GPS Verified & Legally Secured
                  </p>
                </div>
              </div>

              {/* Condition & Notes Section */}
              <div className="mt-4 p-4 bg-gray-50 rounded-2xl border border-gray-100 space-y-3">
                <div className="flex items-center gap-2">
                  <div className={`p-1 rounded-full ${evidence.conditionChecked ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <p className="text-xs font-bold text-gray-700 uppercase tracking-wider">Condition Verified</p>
                </div>
                
                {evidence.notes ? (
                  <div className="bg-white p-3 rounded-xl border border-gray-100 shadow-sm">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Handover Notes</p>
                    <p className="text-sm text-gray-800 leading-relaxed italic">
                      "{evidence.notes}"
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-gray-400 italic px-1">No additional condition notes provided.</p>
                )}
              </div>
            </div>
          </div>
        ))}

        {/* Quick Replies - Compact Layout */}
        {showQuickActions && messages.length > 0 && messages.length < 8 && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 px-2">
              <div className="h-px bg-gray-200 flex-1"></div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Quick Replies</p>
              <div className="h-px bg-gray-200 flex-1"></div>
            </div>
            <div className="flex overflow-x-auto pb-2 no-scrollbar gap-2 px-2">
              {quickReplies.map((reply, index) => (
                <button
                  key={index}
                  onClick={() => sendQuickReply(reply)}
                  className="bg-white text-[var(--makhi-text)] px-4 py-2 rounded-2xl text-xs shadow-sm hover:shadow-md transition-all border border-[var(--makhi-border)] hover:border-[var(--makhi-brown-light)] whitespace-nowrap active:scale-95"
                >
                  {reply}
                </button>
              ))}
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Action Buttons */}
      {(showHandoverButton || showReturnButton) && (
        <div className="bg-white/90 backdrop-blur-sm border-t border-gray-200 p-4 space-y-2">
          {showHandoverButton && (
            <button
              onClick={() => {
                if (transaction.status === 'negotiating') {
                  onUpdateStatus('agreed');
                  const agreementMessage: Message = {
                    id: `m${Date.now()}`,
                    senderId: currentUserId,
                    text: '✅ I agree to these terms. Ready for handover!',
                    timestamp: new Date().toISOString(),
                    type: 'text',
                    chatId: transaction.id
                  };
                  onSendMessage(agreementMessage);
                } else {
                  onCaptureEvidence('handover');
                }
              }}
              className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white py-4 rounded-2xl transition-all shadow-lg active:scale-95 flex items-center justify-center gap-2"
            >
              <Camera className="w-5 h-5" />
              <span>
                {transaction.status === 'negotiating'
                  ? 'Agree & Prepare for Handover'
                  : '📸 Capture Handover Evidence'}
              </span>
            </button>
          )}
          {showReturnButton && (
            <button
              onClick={() => onCaptureEvidence('return')}
              className="w-full bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-600 hover:to-amber-700 text-white py-4 rounded-2xl transition-all shadow-lg active:scale-95 flex items-center justify-center gap-2"
            >
              <Camera className="w-5 h-5" />
              <span>🔄 Capture Return Evidence</span>
            </button>
          )}
        </div>
      )}

      {/* Message Input */}
      <div className="bg-white border-t border-[var(--makhi-border)] p-4">
        {isOffline && (
          <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 mb-3">
            <WifiOff className="w-4 h-4 text-amber-500 flex-shrink-0" />
            <p className="text-xs text-amber-700">
              You're offline — messages will be sent when you reconnect.
            </p>
          </div>
        )}
        <div className="flex items-center gap-2">
          <div className="p-2 text-gray-400">
            <Shield className="w-5 h-5" />
          </div>
          
          <div className="flex-1 relative">
            <input
              type="text"
              placeholder="Type a message..."
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
              className="w-full px-4 py-3 bg-[var(--makhi-cream)]/60 rounded-full focus:outline-none focus:ring-2 focus:ring-[var(--makhi-brown-light)] transition-all"
            />
          </div>

          <button
            onClick={handleSendMessage}
            disabled={!messageText.trim()}
            className={`rounded-full p-3 transition-all shadow-lg active:scale-95 ${
              messageText.trim()
                ? 'bg-[var(--makhi-brown)] hover:bg-[var(--makhi-brown-dark)] text-white'
                : 'bg-gray-200 text-gray-400 cursor-not-allowed'
            }`}
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Relational Vetting Disclaimer */}
      <div className="bg-[var(--makhi-cream)]/60 px-4 py-2 border-t border-[var(--makhi-border)] flex items-center justify-center gap-2" style={{ paddingBottom: 'calc(0.5rem + env(safe-area-inset-bottom))' }}>
        <Shield className="w-3 h-3 text-[var(--makhi-brown)]" />
        <p className="text-[10px] text-[var(--makhi-muted)] text-center font-medium">
          Makhi does not vet users. Use your community connections for trust.
        </p>
      </div>

      {showPaymentPopup && (
        <PaymentPopup 
          lenderName={displayPartnerName}
          onClose={() => setShowPaymentPopup(false)}
          onSelect={(method) => {
            onSendMessage({
              id: Date.now().toString(),
              senderId: currentUser.id,
              text: `💳 Selected Payment Method: ${method}`,
              timestamp: new Date().toISOString(),
              type: 'text',
            });
            setShowPaymentPopup(false);
          }}
        />
      )}
    </div>
  );
}