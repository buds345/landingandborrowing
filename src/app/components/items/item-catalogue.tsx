import React, { useState, useEffect } from 'react';
import { Search, Filter, Plus } from 'lucide-react';
import { ItemCard } from './item-card';
import { apiFetch } from '../../../api/client';

interface Item {
  id: string;
  name: string;
  description: string;
  category: string;
  images: string[];
  dailyRate: number;
  depositAmount: number;
  availability: string;
  ownerId: string;
  ownerDisplayName: string;
  ownerRating: number;
  createdAt: string;
  updatedAt: string;
}

interface ItemCatalogueProps {
  accessToken: string;
  currentUserId: string;
  onItemClick: (itemId: string) => void;
  onCreateItem: () => void;
  showMyItems?: boolean;
}

const categories = [
  'All',
  'Tools',
  'Electronics',
  'Sports',
  'Camping',
  'Garden',
  'Party',
  'Kids',
  'Other',
];

export function ItemCatalogue({
  accessToken,
  currentUserId,
  onItemClick,
  onCreateItem,
  showMyItems = false,
}: ItemCatalogueProps) {
  const [items, setItems] = useState<Item[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchItems();
  }, [showMyItems]);

  const fetchItems = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const path = showMyItems ? `api/items?ownerId=${currentUserId}` : 'api/items';
      const data = await apiFetch(`/${path}`, {
        method: 'GET',
      });

      setItems(data?.items || []);
    } catch (err: any) {
      console.error('Error fetching items:', err);
      setError(err.message || 'Failed to load items');
    } finally {
      setIsLoading(false);
    }
  };

  const filteredItems = items.filter((item) => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading items...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={fetchItems}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-4 py-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900">
            {showMyItems ? 'My Items' : 'Browse Items'}
          </h2>
          {showMyItems && (
            <button
              onClick={onCreateItem}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Add Item</span>
            </button>
          )}
        </div>

        {/* Search Bar */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search items..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Category Filter */}
        <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-hide">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={`px-4 py-2 rounded-full whitespace-nowrap transition-colors ${selectedCategory === category
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      {/* Items Grid */}
      <div className="flex-1 overflow-y-auto p-4">
        {filteredItems.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Filter className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No items found</h3>
            <p className="text-gray-600 mb-4">
              {showMyItems
                ? 'You haven\'t added any items yet'
                : 'Try adjusting your search or filters'}
            </p>
            {showMyItems && (
              <button
                onClick={onCreateItem}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Add Your First Item
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredItems.map((item) => (
              <ItemCard
                key={item.id}
                {...item}
                onClick={() => onItemClick(item.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
