import React, { useState } from 'react';
import { ArrowLeft, Search, User, MapPin, Star, MessageCircle, Package, Sparkles, TrendingUp } from 'lucide-react';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { User as UserType } from '../App';
import { Shield, Gem, AlertCircle } from 'lucide-react';

export interface Vendor {
  id: string;
  name: string;
  email: string;
  location: string;
  rating: number;
  totalTransactions: number;
  itemsAvailable: number;
  profileImage?: string;
  description: string;
  categories: string[];
  distance: number; // km
}

interface VendorSearchViewProps {
  user: UserType;
  onBack: () => void;
  onVendorSelect: (vendorId: string) => void;
}

export function VendorSearchView({ user, onBack, onVendorSelect }: VendorSearchViewProps) {
  const [searchQuery, setSearchQuery] = useState('');

  // Mock vendor data
  const vendors: Vendor[] = [
    {
      id: 'vendor1',
      name: 'PhotoPro_ZA',
      email: 'Contact via chat',
      location: 'Johannesburg Area',
      rating: 4.8,
      totalTransactions: 45,
      itemsAvailable: 12,
      description: 'Event equipment rental specialist. Party tents, sound systems, and photography gear.',
      categories: ['Events', 'Photography', 'Electronics'],
      distance: 3.5,
    },
    {
      id: 'vendor2',
      name: 'ToolMaster_JHB',
      email: 'Contact via chat',
      location: 'Johannesburg Area',
      rating: 4.9,
      totalTransactions: 67,
      itemsAvailable: 8,
      description: 'Professional tools and construction equipment for rent.',
      categories: ['Tools', 'Construction'],
      distance: 8.2,
    },
    {
      id: 'vendor3',
      name: 'GreenThumb_Community',
      email: 'Contact via chat',
      location: 'Johannesburg Area',
      rating: 5.0,
      totalTransactions: 34,
      itemsAvailable: 15,
      description: 'Community-based lending program. Garden tools and outdoor equipment.',
      categories: ['Garden', 'Outdoor', 'Tools'],
      distance: 1.2,
    },
    {
      id: 'vendor4',
      name: 'TechGuru_SA',
      email: 'Contact via chat',
      location: 'Pretoria Area',
      rating: 4.7,
      totalTransactions: 89,
      itemsAvailable: 22,
      description: 'Electronics, cameras, laptops, and tech equipment rental.',
      categories: ['Electronics', 'Photography', 'Tech'],
      distance: 25.5,
    },
    {
      id: 'vendor5',
      name: 'SportLife_ZA',
      email: 'Contact via chat',
      location: 'Johannesburg Area',
      rating: 4.6,
      totalTransactions: 28,
      itemsAvailable: 5,
      description: 'Sports and outdoor equipment. Camping gear, bicycles.',
      categories: ['Sports', 'Outdoor'],
      distance: 12.8,
    },
    {
      id: 'vendor6',
      name: 'EventRentals_Pretoria',
      email: 'Contact via chat',
      location: 'Pretoria East',
      rating: 4.5,
      totalTransactions: 12,
      itemsAvailable: 4,
      description: 'Catering and event supplies for small parties.',
      categories: ['Events', 'Catering'],
      distance: 45.0,
    }
  ];

  const maxDistance = user.subscriptionTier === 'sub3' ? 500 : user.subscriptionTier === 'sub2' ? 50 : user.subscriptionTier === 'sub1' ? 15 : 5;

  const filteredVendors = vendors.filter((vendor) => {
    const query = searchQuery.toLowerCase();
    const matchesSearch = (
      vendor.name.toLowerCase().includes(query) ||
      vendor.email.toLowerCase().includes(query) ||
      vendor.location.toLowerCase().includes(query) ||
      vendor.description.toLowerCase().includes(query) ||
      vendor.categories.some((cat) => cat.toLowerCase().includes(query))
    );
    return matchesSearch && vendor.distance <= maxDistance;
  });

  const hiddenCount = vendors.filter(v => v.distance > maxDistance).length;

  return (
    <div className="flex flex-col h-full makhi-screen">
      <div className="makhi-cream-panel px-6 py-5 border-b border-[var(--makhi-border)]">
          <div className="flex items-center gap-3 mb-4">
            <button
              onClick={onBack}
              className="hover:bg-white rounded-full p-2 transition-all border border-[var(--makhi-border)] text-[var(--makhi-brown)]"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <Sparkles className="w-5 h-5 text-[var(--makhi-brown)]" />
                <h1 className="text-[var(--makhi-brown-dark)] font-bold">Find community lenders</h1>
              </div>
              <p className="text-[var(--makhi-muted)] text-sm">Connect with trusted people near you</p>
            </div>
          </div>

          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--makhi-muted)]" />
            <input
              type="text"
              placeholder="Search by name, location, or specialty..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="makhi-input pl-12 py-3.5"
            />
          </div>
      </div>

      <div className="mx-4 mt-4 mb-4 space-y-3">
        <div className="makhi-card p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <MapPin className="w-5 h-5 text-[var(--makhi-green)]" />
            <div>
              <p className="text-xs font-bold text-[var(--makhi-muted)] uppercase">Search radius</p>
              <p className="text-sm font-bold text-[var(--makhi-brown-dark)]">{maxDistance} km ({user.subscriptionTier || 'Free'})</p>
            </div>
          </div>
          {hiddenCount > 0 && (
            <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-200 border-amber-200 flex items-center gap-1">
              <Gem className="w-3 h-3" />
              {hiddenCount} more hidden
            </Badge>
          )}
        </div>

        {hiddenCount > 0 && (
          <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-2xl p-4 shadow-md flex gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-xs text-amber-900 leading-relaxed">
                Upgrade your plan to see {hiddenCount} additional lenders beyond {maxDistance}km.
              </p>
            </div>
            <button className="text-xs font-bold text-amber-700 underline whitespace-nowrap">Upgrade</button>
          </div>
        )}
      </div>

      {/* Vendors List */}
      <div className="flex-1 overflow-y-auto px-4 pb-4 bg-[var(--makhi-white)]">
        {filteredVendors.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="bg-[var(--makhi-cream)] rounded-full p-8 mb-4">
              <User className="w-16 h-16 text-[var(--makhi-brown-light)]" />
            </div>
            <p className="text-[var(--makhi-text)] mb-2 font-medium">No lenders found</p>
            <p className="text-sm text-[var(--makhi-muted)]">
              Try searching by name, location, or category
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredVendors.map((vendor, index) => (
              <div
                key={vendor.id}
                className="group cursor-pointer"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <div className="makhi-card hover:shadow-md transition-all duration-300 overflow-hidden">
                  <div className="h-20 bg-[var(--makhi-cream)] border-b border-[var(--makhi-border)]" />

                  {/* Profile Content */}
                  <div className="px-5 pb-5">
                    {/* Avatar */}
                    <div className="flex items-start gap-4 -mt-12 mb-4">
                      <div className="relative">
                        <div className="w-24 h-24 rounded-3xl bg-[var(--makhi-brown)] flex items-center justify-center text-white shadow-md border-4 border-white">
                          <span className="text-3xl">{vendor.name.charAt(0)}</span>
                        </div>
                        {/* Trust Badge */}
                        <div className="absolute -bottom-2 -right-2 bg-gradient-to-r from-green-400 to-emerald-500 rounded-full p-1.5 shadow-lg">
                          <Star className="w-4 h-4 text-white fill-white" />
                        </div>
                      </div>

                      {/* Stats */}
                      <div className="flex-1 pt-14 grid grid-cols-2 gap-2">
                        <div className="bg-[var(--makhi-cream)] rounded-2xl p-3 text-center border border-[var(--makhi-border)]">
                          <p className="text-sm text-[var(--makhi-brown-dark)] font-semibold">{vendor.itemsAvailable}</p>
                          <p className="text-xs text-gray-500">Items</p>
                        </div>
                        <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl p-3 text-center border border-amber-100">
                          <p className="text-sm text-amber-600">{vendor.totalTransactions}</p>
                          <p className="text-xs text-gray-500">Deals</p>
                        </div>
                      </div>
                    </div>

                    {/* Name & Rating */}
                    <div className="mb-3">
                      <h3 className="text-gray-900 mb-2">{vendor.name}</h3>
                      <div className="flex items-center gap-3 mb-2">
                        <div className="flex items-center gap-1 bg-gradient-to-r from-amber-400 to-orange-400 text-white px-3 py-1 rounded-full shadow-md">
                          <Star className="w-3.5 h-3.5 fill-white" />
                          <span className="text-sm">{vendor.rating}</span>
                        </div>
                        <div className="flex items-center gap-1 text-gray-500 text-sm">
                          <MapPin className="w-4 h-4" />
                          <span>{vendor.distance}km away</span>
                        </div>
                      </div>
                    </div>

                    {/* Description */}
                    <p className="text-sm text-gray-600 mb-4 leading-relaxed line-clamp-2">
                      {vendor.description}
                    </p>

                    {/* Categories */}
                    <div className="flex flex-wrap gap-2 mb-4">
                      {vendor.categories.slice(0, 3).map((category) => (
                        <div
                          key={category}
                          className="bg-[var(--makhi-cream)] text-[var(--makhi-brown-dark)] px-3 py-1.5 rounded-full text-xs border border-[var(--makhi-border)]"
                        >
                          {category}
                        </div>
                      ))}
                      {vendor.categories.length > 3 && (
                        <div className="bg-gray-100 text-gray-600 px-3 py-1.5 rounded-full text-xs">
                          +{vendor.categories.length - 3}
                        </div>
                      )}
                    </div>

                    {/* Action Button */}
                    <button
                      onClick={() => onVendorSelect(vendor.id)}
                      className="w-full makhi-btn-green py-3.5 flex items-center justify-center gap-2 group active:scale-95"
                    >
                      <MessageCircle className="w-5 h-5 group-hover:rotate-12 transition-transform" />
                      <span>View Items & Connect</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}