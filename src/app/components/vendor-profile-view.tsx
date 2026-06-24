import React, { useState, useEffect } from 'react';
import { ArrowLeft, MapPin, Star, Package, MessageCircle, Phone, Mail, Award, Heart, TrendingUp, Sparkles } from 'lucide-react';
import { Item } from '../App';
import { Vendor } from './vendor-search-view';
import { Button } from './ui/button';
import { Badge } from './ui/badge';

interface VendorProfileViewProps {
  vendor: Vendor;
  items: Item[];
  onBack: () => void;
  onItemClick: (itemId: string) => void;
  onStartDirectChat: (vendorId: string) => void;
}

export function VendorProfileView({
  vendor,
  items,
  onBack,
  onItemClick,
  onStartDirectChat,
}: VendorProfileViewProps) {
  const [activeTab, setActiveTab] = useState<'items' | 'about'>('items');
  const [isSaved, setIsSaved] = useState(false);

  // Filter items by this vendor
  const vendorItems = items.filter((item) => item.ownerId === vendor.id);

  useEffect(() => {
    const savedVendors = JSON.parse(localStorage.getItem('savedVendors') || '[]');
    setIsSaved(savedVendors.includes(vendor.id));
  }, [vendor.id]);

  const toggleSave = () => {
    const savedVendors = JSON.parse(localStorage.getItem('savedVendors') || '[]');
    let newSaved;
    if (isSaved) {
      newSaved = savedVendors.filter((id: string) => id !== vendor.id);
    } else {
      newSaved = [...savedVendors, vendor.id];
    }
    localStorage.setItem('savedVendors', JSON.stringify(newSaved));
    setIsSaved(!isSaved);
  };

  return (
    <div className="flex flex-col h-full bg-gradient-to-br from-violet-50 via-purple-50 to-fuchsia-50">
      {/* Header with Cover */}
      <div className="relative overflow-hidden">
        {/* Cover Design */}
        <div className="h-32 bg-gradient-to-br from-violet-500 via-purple-500 to-fuchsia-500 relative overflow-hidden">
          <div className="absolute inset-0 opacity-30">
            <div className="absolute top-0 right-0 w-48 h-48 bg-white rounded-full blur-3xl -translate-y-24 translate-x-24"></div>
            <div className="absolute bottom-0 left-0 w-32 h-32 bg-white rounded-full blur-2xl translate-y-16 -translate-x-16"></div>
            <div className="absolute top-1/2 left-1/2 w-40 h-40 bg-yellow-300 rounded-full blur-3xl opacity-50"></div>
          </div>

          {/* Back Button */}
          <div className="relative p-4">
            <button
              onClick={onBack}
              className="hover:bg-white/20 rounded-full p-2 transition-all active:scale-95 backdrop-blur-sm"
            >
              <ArrowLeft className="w-6 h-6 text-white" />
            </button>
          </div>
        </div>

        {/* Profile Section */}
        <div className="relative bg-white rounded-t-[2.5rem] -mt-8 pt-6 px-6 pb-6">
          {/* Avatar */}
          <div className="flex items-start gap-4 mb-5 -mt-16">
            <div className="relative">
              <div className="w-28 h-28 rounded-3xl bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center text-white shadow-2xl border-4 border-white">
                <span className="text-4xl">{vendor.name.charAt(0)}</span>
              </div>
              {/* Verified Badge */}
              <div className="absolute -bottom-2 -right-2 bg-gradient-to-r from-green-400 to-emerald-500 rounded-full p-2 shadow-lg border-2 border-white">
                <Award className="w-5 h-5 text-white" />
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex-1 pt-12 grid grid-cols-2 gap-2">
              <button
                onClick={() => onStartDirectChat(vendor.id)}
                className="bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-700 hover:to-fuchsia-700 text-white py-2.5 rounded-2xl transition-all shadow-lg flex items-center justify-center gap-1.5 text-sm active:scale-95"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Chat</span>
              </button>
              <button 
                onClick={toggleSave}
                className={`flex items-center justify-center gap-1.5 text-sm py-2.5 rounded-2xl transition-all active:scale-95 border-2 ${
                  isSaved 
                    ? 'bg-fuchsia-50 border-fuchsia-200 text-fuchsia-600' 
                    : 'bg-white border-purple-200 text-purple-700 hover:border-purple-300'
                }`}
              >
                <Heart className={`w-4 h-4 ${isSaved ? 'fill-fuchsia-600' : ''}`} />
                <span>{isSaved ? 'Saved' : 'Save'}</span>
              </button>
            </div>
          </div>

          {/* Name & Location */}
          <div className="mb-4">
            <div className="flex items-center gap-2 mb-2">
              <h2 className="text-gray-900">{vendor.name}</h2>
              <Sparkles className="w-5 h-5 text-yellow-500" />
            </div>
            <div className="flex items-center gap-1 text-gray-500 mb-3">
              <MapPin className="w-4 h-4" />
              <span className="text-sm">{vendor.location}</span>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-3 gap-3 mb-5">
            <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl p-3 text-center border border-amber-100">
              <div className="flex items-center justify-center gap-1 mb-1">
                <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                <p className="text-amber-700">{vendor.rating}</p>
              </div>
              <p className="text-xs text-gray-500">Rating</p>
            </div>
            <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-2xl p-3 text-center border border-purple-100">
              <div className="flex items-center justify-center gap-1 mb-1">
                <Package className="w-4 h-4 text-purple-500" />
                <p className="text-purple-700">{vendor.itemsAvailable}</p>
              </div>
              <p className="text-xs text-gray-500">Items</p>
            </div>
            <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl p-3 text-center border border-green-100">
              <div className="flex items-center justify-center gap-1 mb-1">
                <TrendingUp className="w-4 h-4 text-green-500" />
                <p className="text-green-700">{vendor.totalTransactions}</p>
              </div>
              <p className="text-xs text-gray-500">Deals</p>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab('items')}
              className={`flex-1 py-3 rounded-2xl transition-all text-sm ${
                activeTab === 'items'
                  ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-lg'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Available Items ({vendorItems.length})
            </button>
            <button
              onClick={() => setActiveTab('about')}
              className={`flex-1 py-3 rounded-2xl transition-all text-sm ${
                activeTab === 'about'
                  ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-lg'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              About
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {activeTab === 'items' ? (
          <div className="px-4 pb-4">
            {vendorItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="bg-gradient-to-br from-purple-100 to-pink-100 rounded-full p-8 mb-4">
                  <Package className="w-16 h-16 text-purple-400" />
                </div>
                <p className="text-gray-600 mb-2">No items available yet</p>
                <p className="text-sm text-gray-400">
                  This lender is building their catalog
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {vendorItems.map((item, index) => (
                  <div
                    key={item.id}
                    onClick={() => onItemClick(item.id)}
                    className="group cursor-pointer"
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    <div className="bg-white rounded-3xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden transform hover:-translate-y-1">
                      <div className="relative overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent z-10"></div>
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-full h-48 object-cover transform group-hover:scale-110 transition-transform duration-500"
                        />
                        
                        {/* Availability */}
                        <div className="absolute top-3 right-3 z-20">
                          {item.available ? (
                            <div className="bg-gradient-to-r from-green-400 to-emerald-500 text-white px-3 py-1.5 rounded-full text-xs shadow-lg backdrop-blur-sm flex items-center gap-1">
                              <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse"></span>
                              Available
                            </div>
                          ) : (
                            <div className="bg-gradient-to-r from-orange-400 to-red-500 text-white px-3 py-1.5 rounded-full text-xs shadow-lg backdrop-blur-sm">
                              In Use
                            </div>
                          )}
                        </div>

                        {/* Category */}
                        <div className="absolute bottom-3 left-3 z-20">
                          <div className="bg-white/90 backdrop-blur-sm px-3 py-1.5 rounded-full text-xs text-gray-700 shadow-md">
                            {item.category}
                          </div>
                        </div>
                      </div>

                      <div className="p-4">
                        <h3 className="text-gray-900 mb-2">{item.name}</h3>
                        <p className="text-sm text-gray-600 line-clamp-2 mb-3 leading-relaxed">
                          {item.description}
                        </p>
                        <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                          <span className="text-sm text-purple-600">Qty: {item.quantity}</span>
                          <div className="bg-gradient-to-r from-violet-100 to-fuchsia-100 text-violet-700 px-3 py-1 rounded-full text-xs">
                            View Details
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="px-4 pb-4 space-y-4">
            {/* About */}
            <div className="bg-white rounded-3xl p-5 shadow-lg">
              <div className="flex items-center gap-2 mb-3">
                <div className="bg-gradient-to-br from-purple-100 to-pink-100 rounded-xl p-2">
                  <Sparkles className="w-5 h-5 text-purple-600" />
                </div>
                <h3 className="text-gray-900">About</h3>
              </div>
              <p className="text-gray-600 leading-relaxed">
                {vendor.description}
              </p>
            </div>

            {/* Categories */}
            <div className="bg-white rounded-3xl p-5 shadow-lg">
              <h3 className="text-gray-900 mb-3">Specialties</h3>
              <div className="flex flex-wrap gap-2">
                {vendor.categories.map((category) => (
                  <div
                    key={category}
                    className="bg-gradient-to-r from-purple-100 to-pink-100 text-purple-700 px-4 py-2 rounded-full text-sm border border-purple-200"
                  >
                    {category}
                  </div>
                ))}
              </div>
            </div>

            {/* Contact Info */}
            <div className="bg-white rounded-3xl p-5 shadow-lg">
              <div className="flex items-center gap-2 mb-4">
                <div className="bg-gradient-to-br from-blue-100 to-indigo-100 rounded-xl p-2">
                  <Mail className="w-5 h-5 text-blue-600" />
                </div>
                <h3 className="text-gray-900">Contact Information</h3>
              </div>
              <div className="space-y-3">
                <div className="flex items-center gap-3 bg-gradient-to-r from-gray-50 to-gray-100 rounded-2xl p-3">
                  <div className="bg-white rounded-xl p-2">
                    <Mail className="w-4 h-4 text-gray-500" />
                  </div>
                  <span className="text-sm text-gray-700">{vendor.email}</span>
                </div>
                <div className="flex items-center gap-3 bg-gradient-to-r from-gray-50 to-gray-100 rounded-2xl p-3">
                  <div className="bg-white rounded-xl p-2">
                    <MapPin className="w-4 h-4 text-gray-500" />
                  </div>
                  <span className="text-sm text-gray-700">{vendor.location}</span>
                </div>
              </div>
            </div>

            {/* Trust Indicators */}
            <div className="bg-gradient-to-br from-green-50 to-emerald-50 border-2 border-green-200 rounded-3xl p-5 shadow-lg">
              <div className="flex items-center gap-2 mb-4">
                <div className="bg-gradient-to-br from-green-400 to-emerald-500 rounded-xl p-2">
                  <Award className="w-5 h-5 text-white" />
                </div>
                <h3 className="text-green-900">Trust Indicators</h3>
              </div>
              <ul className="space-y-3">
                <li className="flex items-start gap-3">
                  <div className="bg-green-500 rounded-full p-1 mt-0.5">
                    <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <span className="text-sm text-green-800 leading-relaxed">Verified email address</span>
                </li>
                <li className="flex items-start gap-3">
                  <div className="bg-green-500 rounded-full p-1 mt-0.5">
                    <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <span className="text-sm text-green-800 leading-relaxed">High transaction completion rate</span>
                </li>
                <li className="flex items-start gap-3">
                  <div className="bg-green-500 rounded-full p-1 mt-0.5">
                    <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <span className="text-sm text-green-800 leading-relaxed">Positive community feedback</span>
                </li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
