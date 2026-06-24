import React, { useState } from 'react';
import { Search, Filter, Package, Users, Sparkles, Star, MapPin, DollarSign, SlidersHorizontal, X, Crown, Zap, WifiOff } from 'lucide-react';
import { Item, UserRole, User } from '../App';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { APP_NAME } from './brand/makhi-ui';

interface HomeViewProps {
  items: Item[];
  currentRole: UserRole;
  subscriptionTier?: 'free' | 'premium';
  isOffline?: boolean;
  onItemClick: (itemId: string) => void;
  onVendorSearchClick?: () => void;
  user?: User;
}

export function HomeView({ items, currentRole, subscriptionTier = 'free', isOffline = false, onItemClick, onVendorSearchClick, user }: HomeViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 1000]);
  const [maxDistance, setMaxDistance] = useState<number>(50);
  const [minRating, setMinRating] = useState<number>(0);
  const [sortBy, setSortBy] = useState<'price' | 'distance' | 'rating' | 'relevance'>('relevance');

  const categories = Array.from(new Set(items.map((item) => item.category)));

  const filteredItems = items.filter((item) => {
    // Don't show own items
    const myId = (user?.id || '').replace(/^user:/, '');
    const ownerId = (item.ownerId || '').replace(/^user:/, '');
    if (myId === ownerId) return false;

    const matchesSearch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = !selectedCategory || item.category === selectedCategory;
    const matchesPrice = !item.price || (item.price >= priceRange[0] && item.price <= priceRange[1]);
    const matchesDistance = !item.location?.distance || item.location.distance <= maxDistance;
    const matchesRating = !item.rating || item.rating >= minRating;
    return matchesSearch && matchesCategory && matchesPrice && matchesDistance && matchesRating;
  }).sort((a, b) => {
    if (sortBy === 'price') {
      return (a.price || 0) - (b.price || 0);
    } else if (sortBy === 'distance') {
      return (a.location?.distance || 999) - (b.location?.distance || 999);
    } else if (sortBy === 'rating') {
      return (b.rating || 0) - (a.rating || 0);
    }
    return 0;
  });

  return (
    <div className="flex flex-col h-full makhi-screen">
      <div className="makhi-cream-panel px-6 py-5 border-b border-[var(--makhi-border)]">
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl bg-[var(--makhi-brown)] text-white font-bold flex items-center justify-center">M</div>
                <h1 className="text-[var(--makhi-brown-dark)] text-2xl font-bold">{APP_NAME}</h1>
              </div>
              <p className="text-[var(--makhi-muted)] text-sm">
                {currentRole === 'lender'
                  ? 'Share what you have, build community'
                  : 'Everything you need is already here'}
              </p>
            </div>
            <div className="bg-white rounded-2xl p-2 border border-[var(--makhi-border)]">
              <Sparkles className="w-6 h-6 text-[var(--makhi-brown)]" />
            </div>
          </div>

          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--makhi-muted)]" />
              <input
                type="text"
                placeholder="What are you looking for?"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="makhi-input pl-12 py-3.5"
              />
            </div>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`p-3.5 rounded-xl transition-all border ${
                showFilters
                  ? 'bg-[var(--makhi-brown)] text-white border-[var(--makhi-brown)]'
                  : 'bg-white text-[var(--makhi-brown)] border-[var(--makhi-border)] hover:bg-[var(--makhi-cream)]'
              }`}
            >
              <SlidersHorizontal className="w-6 h-6" />
            </button>
          </div>

          {/* Expanded Filter Panel */}
          {showFilters && (
            <div className="mt-6 space-y-6 animate-in slide-in-from-top-4 duration-300">
              {/* Sort By */}
              <div className="space-y-3">
                <p className="text-sm font-medium text-[var(--makhi-brown-dark)] flex items-center gap-2">
                  <Star className="w-4 h-4" /> Sort By
                </p>
                <div className="flex flex-wrap gap-2">
                  {(['relevance', 'price', 'distance', 'rating'] as const).map((option) => (
                    <button
                      key={option}
                      onClick={() => setSortBy(option)}
                      className={`px-4 py-2 rounded-xl text-sm transition-all ${
                        sortBy === option
                          ? 'bg-[var(--makhi-brown)] text-white font-semibold'
                          : 'bg-white text-[var(--makhi-muted)] hover:bg-[var(--makhi-cream)] border border-[var(--makhi-border)]'
                      }`}
                    >
                      {option.charAt(0).toUpperCase() + option.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Price Range */}
              <div className="space-y-3">
                <div className="flex justify-between items-center text-sm">
                  <p className="font-medium text-[var(--makhi-brown-dark)] flex items-center gap-2">
                    <DollarSign className="w-4 h-4" /> Price Range (Daily)
                  </p>
                  <span className="text-[var(--makhi-brown-dark)] bg-white border border-[var(--makhi-border)] px-3 py-1 rounded-full">
                    R{priceRange[0]} - R{priceRange[1]}
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1000"
                  step="50"
                  value={priceRange[1]}
                  onChange={(e) => setPriceRange([0, parseInt(e.target.value)])}
                  className="w-full accent-[var(--makhi-brown)]"
                />
              </div>

              {/* Min Rating */}
              <div className="space-y-3">
                <div className="flex justify-between items-center text-sm">
                  <p className="font-medium text-[var(--makhi-brown-dark)] flex items-center gap-2">
                    <Star className="w-4 h-4" /> Minimum Rating
                  </p>
                  <span className="text-[var(--makhi-brown-dark)] bg-white border border-[var(--makhi-border)] px-3 py-1 rounded-full">
                    {minRating} Stars & Up
                  </span>
                </div>
                <div className="flex gap-2">
                  {[0, 3, 3.5, 4, 4.5].map((stars) => (
                    <button
                      key={stars}
                      onClick={() => setMinRating(stars)}
                      className={`flex-1 py-2 rounded-xl text-sm transition-all ${
                        minRating === stars
                          ? 'bg-[var(--makhi-brown)] text-white font-semibold'
                          : 'bg-white text-[var(--makhi-muted)] hover:bg-[var(--makhi-cream)] border border-[var(--makhi-border)]'
                      }`}
                    >
                      {stars === 0 ? 'Any' : stars + '+'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Reset Button */}
              <Button
                variant="ghost"
                onClick={() => {
                  setPriceRange([0, 1000]);
                  setMinRating(0);
                  setSortBy('relevance');
                  setSelectedCategory(null);
                }}
                className="w-full text-[var(--makhi-brown)] hover:bg-white border border-[var(--makhi-border)] rounded-2xl"
              >
                Reset Filters
              </Button>
            </div>
          )}
      </div>

      <div className="px-4 py-4 bg-white border-b border-[var(--makhi-border)]">
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide">
          <button
            onClick={() => setSelectedCategory(null)}
            className={`px-5 py-2.5 rounded-full whitespace-nowrap transition-all duration-300 shadow-md transform hover:scale-105 ${
              !selectedCategory
                ? 'bg-[var(--makhi-brown)] text-white'
                : 'bg-white text-[var(--makhi-text)] border border-[var(--makhi-border)] hover:bg-[var(--makhi-cream)]'
            }`}
          >
            ✨ All Items
          </button>
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={`px-5 py-2.5 rounded-full whitespace-nowrap transition-all duration-300 shadow-md transform hover:scale-105 ${
                selectedCategory === category
                  ? 'bg-[var(--makhi-brown)] text-white'
                  : 'bg-white text-[var(--makhi-text)] border border-[var(--makhi-border)] hover:bg-[var(--makhi-cream)]'
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </div>
      

      {/* Items Grid with Unique Cards */}
      <div className="flex-1 overflow-y-auto px-4 pb-4 bg-[var(--makhi-white)]">
        {filteredItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center animate-in fade-in duration-700">
            {isOffline ? (
              <>
                <div className="bg-gradient-to-br from-amber-100 to-orange-100 rounded-full p-8 mb-6 shadow-inner">
                  <WifiOff className="w-16 h-16 text-amber-400" />
                </div>
                <h3 className="text-gray-900 font-bold text-lg mb-2">You're offline</h3>
                <p className="text-gray-500 max-w-xs mx-auto mb-6">
                  No cached items found for your current filters. Items will appear here once you've browsed online at least once.
                </p>
              </>
            ) : (
              <>
                <div className="bg-[var(--makhi-cream)] rounded-full p-8 mb-6">
                  <Package className="w-16 h-16 text-[var(--makhi-brown-light)]" />
                </div>
                <h3 className="text-gray-900 font-bold text-lg mb-2">No items found</h3>
                <p className="text-gray-500 max-w-xs mx-auto mb-6">
                  {subscriptionTier === 'free' 
                    ? "We couldn't find any items within 5 km of your location. Try adjusting your filters or upgrade to see items from the entire community."
                    : "No items match your current search or filters. Try broadening your search or clearing filters."}
                </p>
                {subscriptionTier === 'free' && (
                  <div className="space-y-3 w-full max-w-xs">
                    <Button className="w-full makhi-btn-primary rounded-2xl h-12">
                      <MapPin className="w-4 h-4 mr-2" /> Update My Location
                    </Button>
                    <Button variant="outline" className="w-full border-amber-500 text-amber-700 hover:bg-amber-50 rounded-2xl h-12">
                      <Crown className="w-4 h-4 mr-2" /> Upgrade to Premium
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {filteredItems.map((item, index) => (
              <div
                key={item.id}
                onClick={() => onItemClick(item.id)}
                className="group cursor-pointer"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <div className="makhi-card hover:shadow-md transition-all duration-300 overflow-hidden">
                  {/* Image with Overlay */}
                  <div className="relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent z-10"></div>
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-full h-56 object-cover transform group-hover:scale-110 transition-transform duration-500"
                    />
                    
                    {/* Availability Badge */}
                    <div className="absolute top-4 right-4 z-20">
                      {item.available ? (
                        <div className="bg-gradient-to-r from-green-400 to-emerald-500 text-white px-4 py-2 rounded-full text-sm shadow-lg backdrop-blur-sm flex items-center gap-1">
                          <span className="w-2 h-2 bg-white rounded-full animate-pulse"></span>
                          Available
                        </div>
                      ) : (
                        <div className="bg-gradient-to-r from-orange-400 to-red-500 text-white px-4 py-2 rounded-full text-sm shadow-lg backdrop-blur-sm">
                          In Use
                        </div>
                      )}
                    </div>

                    {/* Category Badge */}
                    <div className="absolute bottom-4 left-4 z-20">
                      <div className="bg-white/90 backdrop-blur-sm px-4 py-2 rounded-full text-sm text-gray-700 shadow-md">
                        {item.category}
                      </div>
                    </div>
                  </div>

                  {/* Content */}
                  <div className="p-5">
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="text-gray-900 flex-1">{item.name}</h3>
                      {item.price && (
                        <div className="ml-2">
                          <p className="text-[var(--makhi-green-dark)] font-semibold">R{item.price}</p>
                          <p className="text-xs text-gray-500">/day</p>
                        </div>
                      )}
                    </div>
                    
                    {/* Rating & Distance */}
                    <div className="flex items-center gap-3 mb-3">
                      {item.rating && (
                        <div className="flex items-center gap-1">
                          <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                          <span className="text-sm text-gray-700">{item.rating.toFixed(1)}</span>
                          {item.reviewCount && (
                            <span className="text-xs text-gray-500">({item.reviewCount})</span>
                          )}
                        </div>
                      )}
                      {item.location?.distance !== undefined && (
                        <div className="flex items-center gap-1 text-gray-600">
                          <MapPin className="w-4 h-4" />
                          <span className="text-sm">{item.location.distance}km away</span>
                        </div>
                      )}
                    </div>
                    
                    <p className="text-sm text-gray-600 line-clamp-2 mb-4 leading-relaxed">
                      {item.description}
                    </p>
                    
                    {/* Owner Info */}
                    <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-[var(--makhi-brown)] flex items-center justify-center text-white">
                          {item.ownerName?.charAt(0) ?? '?'}
                        </div>
                        <div>
                          <p className="text-sm text-gray-500">Lent by</p>
                          <p className="text-sm text-gray-800">{item.ownerName}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-gray-500">Quantity</p>
                        <p className="text-sm text-[var(--makhi-brown)]">{item.quantity}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Vendor Search Floating Button - Redesigned */}
      {onVendorSearchClick && (
        <button
          onClick={onVendorSearchClick}
          className="fixed bottom-24 right-6 bg-[var(--makhi-brown)] hover:bg-[var(--makhi-brown-dark)] text-white rounded-full p-4 shadow-lg transition-all hover:scale-110 z-20 group"
          title="Search for Vendors"
        >
          <Users className="w-6 h-6 group-hover:rotate-12 transition-transform" />
        </button>
      )}
    </div>
  );
}