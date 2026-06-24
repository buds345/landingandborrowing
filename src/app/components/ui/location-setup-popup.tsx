import React from 'react';
import { MapPin, X, ArrowRight, Info } from 'lucide-react';
import { Button } from './button';

interface LocationSetupPopupProps {
  onClose: () => void;
  onGoToProfile: () => void;
}

export function LocationSetupPopup({ onClose, onGoToProfile }: LocationSetupPopupProps) {
  return (
    <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl animate-in slide-in-from-bottom duration-300">
        {/* Header with Background Pattern/Gradient */}
        <div className="p-8 bg-gradient-to-br from-blue-600 to-indigo-700 text-white relative overflow-hidden">
          {/* Decorative circles */}
          <div className="absolute -top-10 -right-10 w-32 h-32 bg-white/10 rounded-full blur-2xl" />
          <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-blue-400/20 rounded-full blur-2xl" />
          
          <button 
            onClick={onClose}
            className="absolute top-4 right-4 p-2 hover:bg-white/20 rounded-full transition-colors z-10"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex flex-col items-center text-center space-y-4 relative z-10">
            <div className="p-4 bg-white/20 backdrop-blur-md rounded-2xl ring-1 ring-white/30 shadow-xl">
              <MapPin className="w-10 h-10 text-white animate-bounce" />
            </div>
            <div className="space-y-1">
              <h2 className="text-2xl font-extrabold tracking-tight">Set Your Location</h2>
              <p className="text-blue-100 text-sm font-medium">Unlock items near you</p>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-6 bg-white">
          {/* Message Body */}
          <div className="space-y-4">
            <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 flex gap-4 items-start">
              <div className="mt-1 p-2 bg-blue-100 rounded-lg">
                <Info className="w-5 h-5 text-blue-600" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold text-blue-900">Why set your location?</p>
                <p className="text-xs text-blue-800 leading-relaxed">
                  Since you're on the <strong>Free Plan</strong>, you can discover items within a <strong>5 km radius</strong>. Without a location, we can't show you what's available nearby!
                </p>
              </div>
            </div>

            <p className="text-sm text-gray-600 text-center px-2">
              Don't miss out on amazing items shared by your neighbors. It only takes a second to set up.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="space-y-3">
            <Button 
              onClick={onGoToProfile}
              className="w-full h-14 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-bold text-base shadow-lg shadow-blue-200 flex items-center justify-center gap-2 group transition-all"
            >
              Set Location on Profile
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Button>
            
            <button 
              onClick={onClose}
              className="w-full py-3 text-sm font-medium text-gray-500 hover:text-gray-800 transition-colors"
            >
              Maybe Later
            </button>
          </div>

          <p className="text-[10px] text-center text-gray-400 px-8 leading-tight">
            Your location is used only to find items near you. You can change or remove it anytime in your settings.
          </p>
        </div>
      </div>
    </div>
  );
}
