import React from 'react';
import { RouterProvider } from 'react-router-dom';
import router from './routes';

export type UserRole = 'lender' | 'borrower';

export type TransactionStatus = 'negotiating' | 'agreed' | 'handed_over' | 'active' | 'returned' | 'completed' | 'disputed';

export interface Review {
  id: string;
  transactionId: string;
  reviewerId: string;
  reviewerName: string;
  reviewerAvatar?: string;
  rating: number; // 1-5
  comment: string;
  images?: string[];
  timestamp: Date;
  itemRating?: number; // Rating for the item condition
  communicationRating?: number; // Rating for communication
}

export interface Notification {
  id: string;
  type: 'reminder' | 'message' | 'late_return' | 'nearby_item' | 'booking' | 'review';
  title: string;
  message: string;
  timestamp: Date;
  read: boolean;
  actionUrl?: string;
  relatedTransactionId?: string;
}

export interface ConditionCheckItem {
  id: string;
  label: string;
  checked: boolean;
  notes?: string;
  photos?: string[];
}

export interface DeliveryOption {
  id: string;
  type: 'pickup' | 'delivery' | 'meetup';
  address?: string;
  fee?: number;
  estimatedTime?: string;
  location?: {
    lat: number;
    lng: number;
  };
}

export interface User {
  id: string;
  displayName: string; // Username they choose
  realName?: string; // Optional real name (private)
  email?: string; // Optional email (private)
  phone?: string; // Optional phone (private)
  avatar?: string; // Profile picture or emoji
  bio?: string;
  verificationLevel: 'none' | 'email' | 'phone' | 'government'; // Trust level
  rating?: number; // Average rating
  reviewCount?: number;
  appRating?: number;
  appRatedAt?: string;
  privacySettings: {
    showRealName: boolean;
    showContactInfo: boolean;
    showLocation: boolean;
    showTransactionHistory: boolean;
  };
  role: 'admin' | 'user';
  subscriptionTier: 'free' | 'premium';
  subscriptionExpiry?: string;
  location?: { lat: number; lng: number; address?: string };
}

export interface Item {
  id: string;
  name: string;
  category: string;
  description: string;
  image: string;
  ownerId: string;
  ownerName: string; // Display name, not real name
  available: boolean;
  quantity: number;
  price?: number; // Daily rental price
  rating?: number; // Average item rating
  reviewCount?: number;
  location?: {
    lat: number;
    lng: number;
    address: string;
    distance?: number; // Distance from user in km
  };
}

export interface Message {
  id: string;
  senderId: string;
  text: string;
  timestamp: string;
  type: 'text' | 'image' | 'action';
  imageUrl?: string;
  chatId?: string;
}

export interface Evidence {
  id: string;
  type: 'handover' | 'return';
  imageUrl: string;
  timestamp: string;
  location: {
    lat: number;
    lng: number;
    address: string;
  };
  conditionChecked: boolean;
  notes?: string;
  isFromCamera: boolean;
}

export interface Transaction {
  id: string;
  itemId: string;
  lenderId: string;
  borrowerId: string;
  lenderName?: string;      // added for convenience
  borrowerName?: string;    // added for convenience
  status: TransactionStatus;
  messages: Message[];
  evidence: Evidence[];
  createdAt: string;
  agreedTerms?: string;
}

export type View = 'home' | 'chat' | 'item-detail' | 'history' | 'profile' | 'evidence-capture' | 'vendor-search' | 'vendor-profile' | 'add-item' | 'edit-item' | 'notifications' | 'analytics' | 'map-view' | 'browse';

export interface AppState {
  currentView: View;
  currentRole: UserRole;
  selectedItemId: string | null;
  selectedTransactionId: string | null;
  selectedVendorId: string | null;
  evidenceCaptureType: 'handover' | 'return' | null;
  isOffline: boolean;
}

import { AuthProvider } from './context/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </ErrorBoundary>
  );
}
