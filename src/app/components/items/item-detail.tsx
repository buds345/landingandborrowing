import React, { useState, useEffect } from 'react';
import { ArrowLeft, Star, MessageCircle, MapPin, Calendar } from 'lucide-react';
import { apiFetch } from '../../../api/client';

interface ItemDetailProps {
  itemId: string;
  accessToken: string;
  currentUserId: string;
  onBack: () => void;
  onStartChat?: (itemId: string, ownerId: string) => void;
}

interface ItemData {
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
  ownerReviewCount: number;
  createdAt: string;
  updatedAt: string;
}

export function ItemDetail({
  itemId,
  accessToken,
  currentUserId,
  onBack,
  onStartChat,
}: ItemDetailProps) {
  const [item, setItem] = useState<ItemData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  useEffect(() => {
    fetchItem();
  }, [itemId]);

  const fetchItem = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await apiFetch(`/api/items/${itemId}`, {
        method: 'GET',
      });

      setItem(data?.item);
    } catch (err: any) {
      console.error('Error fetching item:', err);
      setError(err.message || 'Failed to load item');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading item...</p>
        </div>
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error || 'Item not found'}</p>
          <button
            onClick={onBack}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const isOwner = item.ownerId === currentUserId;
  const mainImage = item.images.length > 0 ? item.images[selectedImageIndex] : null;

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header */}
      <div className="border-b border-gray-200 px-4 py-4 flex items-center gap-3">
        <button
          onClick={onBack}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h2 className="text-xl font-bold text-gray-900">Item Details</h2>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {/* Image Gallery */}
        <div className="bg-gradient-to-br from-blue-50 to-navy-50">
          {mainImage ? (
            <div className="aspect-video w-full">
              <img
                src={mainImage}
                alt={item.name}
                className="w-full h-full object-contain"
              />
            </div>
          ) : (
            <div className="aspect-video w-full flex items-center justify-center text-gray-400">
              <svg
                className="w-24 h-24"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
            </div>
          )}

          {/* Image Thumbnails */}
          {item.images.length > 1 && (
            <div className="flex gap-2 p-4 overflow-x-auto">
              {item.images.map((img, index) => (
                <button
                  key={index}
                  onClick={() => setSelectedImageIndex(index)}
                  className={`flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 ${index === selectedImageIndex
                    ? 'border-blue-600'
                    : 'border-gray-200'
                    }`}
                >
                  <img
                    src={img}
                    alt={`Thumbnail ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Item Info */}
        <div className="p-4">
          {/* Title and Status */}
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1">
              <h1 className="text-2xl font-bold text-gray-900 mb-2">{item.name}</h1>
              <span className="inline-block px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm capitalize">
                {item.category}
              </span>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-sm font-semibold ${item.availability === 'available'
                ? 'bg-green-100 text-green-700'
                : 'bg-gray-100 text-gray-700'
                }`}
            >
              {item.availability === 'available' ? 'Available' : 'Unavailable'}
            </span>
          </div>

          {/* Pricing */}
          {(item.dailyRate > 0 || item.depositAmount > 0) && (
            <div className="bg-blue-50 rounded-lg p-4 mb-4">
              <div className="grid grid-cols-2 gap-4">
                {item.dailyRate > 0 && (
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Daily Rate</p>
                    <p className="text-2xl font-bold text-blue-600">${item.dailyRate}</p>
                  </div>
                )}
                {item.depositAmount > 0 && (
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Deposit</p>
                    <p className="text-xl font-semibold text-gray-900">${item.depositAmount}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Description */}
          {item.description && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Description</h3>
              <p className="text-gray-700 leading-relaxed">{item.description}</p>
            </div>
          )}

          {/* Owner Info */}
          <div className="border-t border-gray-200 pt-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Owner</h3>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-navy-500 rounded-full flex items-center justify-center text-white text-lg font-semibold">
                {item.ownerDisplayName.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1">
                <p className="font-semibold text-gray-900">{item.ownerDisplayName}</p>
                {item.ownerRating > 0 && (
                  <div className="flex items-center gap-1 text-sm text-gray-600">
                    <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                    <span>{item.ownerRating.toFixed(1)}</span>
                    <span>({item.ownerReviewCount} reviews)</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Action Button */}
      {!isOwner && item.availability === 'available' && onStartChat && (
        <div className="border-t border-gray-200 p-4">
          <button
            onClick={() => onStartChat(item.id, item.ownerId)}
            className="w-full py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold flex items-center justify-center gap-2"
          >
            <MessageCircle className="w-5 h-5" />
            <span>Start Chat</span>
          </button>
        </div>
      )}

      {isOwner && (
        <div className="border-t border-gray-200 p-4 bg-gray-50">
          <p className="text-center text-gray-600 text-sm">This is your item</p>
        </div>
      )}
    </div>
  );
}
