import React from 'react';
import { X, CreditCard, Landmark, Phone, AlertCircle, ShieldAlert } from 'lucide-react';
import { Button } from './button';

interface PaymentPopupProps {
  onClose: () => void;
  onSelect: (method: string) => void;
  lenderName: string;
}

export function PaymentPopup({ onClose, onSelect, lenderName }: PaymentPopupProps) {
  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl animate-in slide-in-from-bottom duration-300">
        {/* Header */}
        <div className="p-6 bg-gradient-to-r from-blue-600 to-indigo-700 text-white relative">
          <button 
            onClick={onClose}
            className="absolute top-4 right-4 p-2 hover:bg-white/20 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-white/20 rounded-xl">
              <CreditCard className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-bold">Payment Options</h2>
          </div>
          <p className="text-blue-100 text-sm">Coordinate payment with {lenderName} outside the app.</p>
        </div>

        <div className="p-6 space-y-6">
          {/* Disclaimer */}
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex gap-3">
            <ShieldAlert className="w-6 h-6 text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-amber-900 mb-1">Important Disclaimer</p>
              <p className="text-xs text-amber-800 leading-relaxed">
                App creators do not take payments for any deposits or rental agreements. All financial transactions occur directly between the borrower and lender. 
              </p>
            </div>
          </div>

          {/* Payment Methods */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-1">Common Methods</h3>
            
            <div className="space-y-2">
              <button 
                onClick={() => onSelect('Bank Transfer (EFT)')}
                className="w-full flex items-center gap-3 p-4 bg-gray-50 rounded-2xl border border-gray-100 hover:border-blue-300 hover:bg-blue-50 transition-all text-left group active:scale-95"
              >
                <Landmark className="w-5 h-5 text-gray-600 group-hover:text-blue-600" />
                <div className="flex-1">
                  <p className="text-sm font-semibold text-gray-900">Bank Transfer (EFT)</p>
                  <p className="text-xs text-gray-500">Share account details in secure chat</p>
                </div>
              </button>
?
              <button 
                onClick={() => onSelect('Capitec Pay / Mobile Pay')}
                className="w-full flex items-center gap-3 p-4 bg-gray-50 rounded-2xl border border-gray-100 hover:border-blue-300 hover:bg-blue-50 transition-all text-left group active:scale-95"
              >
                <Phone className="w-5 h-5 text-gray-600 group-hover:text-blue-600" />
                <div className="flex-1">
                  <p className="text-sm font-semibold text-gray-900">Capitec Pay / Mobile Pay</p>
                  <p className="text-xs text-gray-500">Fast and secure mobile payment</p>
                </div>
              </button>

              <button 
                onClick={() => onSelect('Cash on Collection')}
                className="w-full flex items-center gap-3 p-4 bg-gray-50 rounded-2xl border border-gray-100 hover:border-blue-300 hover:bg-blue-50 transition-all text-left group active:scale-95"
              >
                <AlertCircle className="w-5 h-5 text-gray-600 group-hover:text-blue-600" />
                <div className="flex-1">
                  <p className="text-sm font-semibold text-gray-900">Cash on Collection</p>
                  <p className="text-xs text-gray-500">Pay when you physically receive the item</p>
                </div>
              </button>
            </div>
          </div>

          {/* Action */}
          <div className="space-y-3 pt-2">
            <Button 
              onClick={onClose}
              className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-lg shadow-blue-200"
            >
              Back to Chat
            </Button>
            <p className="text-[10px] text-center text-gray-400 px-4">
              By proceeding, you acknowledge that the app is not responsible for any payment disputes or losses.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
