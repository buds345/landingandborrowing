import React from 'react';
import { ArrowLeft, MapPin, Package, MessageCircle, Trash } from 'lucide-react';
import { Item, UserRole } from '../App';
import { Button } from './ui/button';
import { Badge } from './ui/badge';

interface ItemDetailViewProps {
  item: Item;
  onBack: () => void;
  onStartChat: (itemId: string) => void;
  currentUserId: string;
  currentRole: UserRole;
  onDeleteItem?: (itemId: string) => void;
}

export function ItemDetailView({ item, onBack, onStartChat, currentUserId, currentRole, onDeleteItem }: ItemDetailViewProps) {
  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header */}
      <div className="relative">
        <img
          src={item.image}
          alt={item.name}
          className="w-full h-64 object-cover"
        />
        <button
          onClick={onBack}
          className="absolute top-4 left-4 bg-white rounded-full p-2 shadow-lg hover:bg-gray-100"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        {!item.available && (
          <div className="absolute top-4 right-4">
            <Badge variant="destructive" className="text-sm">
              Currently In Use
            </Badge>
          </div>
        )}
        {item.available && (
          <div className="absolute top-4 right-4">
            <Badge className="bg-green-500 text-sm">Available Now</Badge>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-6">
          {/* Title and Category */}
          <div className="mb-4">
            <h1 className="text-gray-900 mb-2">{item.name}</h1>
            <Badge variant="outline" className="mb-4">
              {item.category}
            </Badge>
          </div>

          {/* Owner Info */}
          <div className="bg-gray-50 rounded-lg p-4 mb-6">
            <div className="flex items-center gap-3">
              <div className="bg-blue-600 text-white w-12 h-12 rounded-full flex items-center justify-center">
                <span className="font-semibold">
                  {item.ownerName.charAt(0)}
                </span>
              </div>
              <div>
                <p className="text-sm text-gray-500">Owner</p>
                <p className="text-gray-900">{item.ownerName}</p>
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="mb-6">
            <h3 className="text-gray-900 mb-2">Description</h3>
            <p className="text-gray-600 leading-relaxed">{item.description}</p>
          </div>

          {/* Details */}
          <div className="mb-6">
            <h3 className="text-gray-900 mb-3">Details</h3>
            <div className="space-y-3">
              <div className="flex items-center gap-3 text-gray-600">
                <Package className="w-5 h-5 text-gray-400" />
                <span>Quantity: {item.quantity}</span>
              </div>
              <div className="flex items-center gap-3 text-gray-600">
                <MapPin className="w-5 h-5 text-gray-400" />
                <span>Available for pickup</span>
              </div>
            </div>
          </div>

          {/* Requirements */}
          <div className="bg-blue-50 rounded-lg p-4 mb-6 border border-blue-200">
            <h3 className="text-blue-900 mb-2">Lending Requirements</h3>
            <ul className="space-y-2 text-sm text-blue-800">
              <li className="flex items-start gap-2">
                <span className="text-blue-600 mt-0.5">•</span>
                <span>Photo evidence required at handover and return</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-600 mt-0.5">•</span>
                <span>GPS location will be recorded automatically</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-600 mt-0.5">•</span>
                <span>Return in same condition as received</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Action */}
      <div className="border-t bg-white p-4" style={{ paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))' }}>
          {item.ownerId !== currentUserId ? (
          <Button
            onClick={() => onStartChat(item.id)}
            className="w-full bg-blue-600 hover:bg-blue-700"
            disabled={!item.available}
          >
            <MessageCircle className="w-5 h-5 mr-2" />
            {item.available ? 'Start Chat to Borrow' : 'Currently Unavailable'}
          </Button>
        ) : (
          <Button
            onClick={() => {
              if (window.confirm('Are you sure you want to delete this item?')) {
                onDeleteItem?.(item.id);
              }
            }}
            variant="destructive"
            className="w-full"
          >
            <Trash className="w-5 h-5 mr-2" />
            Delete Item
          </Button>
        )}
      </div>
    </div>
  );
}
