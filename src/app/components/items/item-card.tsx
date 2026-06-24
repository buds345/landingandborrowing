import React from 'react';
import { Star } from 'lucide-react';

interface ItemCardProps {
  id: string;
  name: string;
  category: string;
  images: string[];
  dailyRate: number;
  ownerDisplayName: string;
  ownerRating: number;
  availability: string;
  onClick: () => void;
}

export function ItemCard({
  name,
  category,
  images,
  dailyRate,
  ownerDisplayName,
  ownerRating,
  availability,
  onClick,
}: ItemCardProps) {
  const mainImage = images.length > 0 ? images[0] : null;

  return (
    <div
      onClick={onClick}
      className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden cursor-pointer hover:shadow-md transition-shadow"
    >
      {/* Item Image */}
      <div className="h-48 bg-gradient-to-br from-blue-50 to-navy-50 relative">
        {mainImage ? (
          <img
            src={mainImage}
            alt={name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-400">
            <svg
              className="w-16 h-16"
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
        {availability === 'available' ? (
          <span className="absolute top-2 right-2 bg-green-500 text-white text-xs px-2 py-1 rounded-full">
            Available
          </span>
        ) : (
          <span className="absolute top-2 right-2 bg-gray-500 text-white text-xs px-2 py-1 rounded-full">
            Unavailable
          </span>
        )}
      </div>

      {/* Item Info */}
      <div className="p-4">
        <div className="flex items-start justify-between mb-2">
          <h3 className="font-semibold text-gray-900 text-lg line-clamp-1">
            {name}
          </h3>
          {dailyRate > 0 && (
            <span className="text-blue-600 font-bold text-sm whitespace-nowrap ml-2">
              ${dailyRate}/day
            </span>
          )}
        </div>

        <p className="text-sm text-gray-600 mb-3 capitalize">{category}</p>

        {/* Owner Info */}
        <div className="flex items-center justify-between pt-3 border-t border-gray-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-400 to-navy-500 rounded-full flex items-center justify-center text-white text-xs font-semibold">
              {ownerDisplayName.charAt(0).toUpperCase()}
            </div>
            <span className="text-sm text-gray-700">{ownerDisplayName}</span>
          </div>
          
          {ownerRating > 0 && (
            <div className="flex items-center gap-1">
              <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
              <span className="text-sm text-gray-700">{ownerRating.toFixed(1)}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
